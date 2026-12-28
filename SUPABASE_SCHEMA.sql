-- LA OCAPP 0.6 — Supabase
-- Ejecutar una sola vez en Supabase > SQL Editor > New query.
-- Modelo deliberadamente sencillo: cada grupo conserva un documento JSONB revisionado.
-- La app ya calcula estadísticas y palmarés en JavaScript; esto evita una migración frágil
-- de todos los registros locales a tablas normalizadas mientras el proyecto siga siendo hobby.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 70),
  invite_code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id,user_id)
);

create table if not exists public.group_state (
  group_id uuid primary key references public.groups(id) on delete cascade,
  payload jsonb not null default '{"games":[],"players":[],"teams":[],"sessions":[],"nicknameAchievements":{},"nicknameBoard":{"holders":{},"history":[]}}'::jsonb
    check (jsonb_typeof(payload) = 'object'),
  revision bigint not null default 1,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Cache privado de importaciones de BGG. Solo lo utiliza la Edge Function con service role.
create table if not exists public.bgg_import_cache (
  bgg_id bigint primary key check (bgg_id > 0),
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id and gm.user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin(p_group_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id and gm.user_id = auth.uid() and gm.role in ('owner','admin')
  );
$$;

create or replace function public.create_group(
  p_name text,
  p_invite_code text,
  p_initial_payload jsonb default '{}'::jsonb
)
returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_user uuid := auth.uid();
  v_group uuid;
  v_code text := upper(regexp_replace(coalesce(p_invite_code,''),'[^A-Z0-9]','','g'));
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if char_length(trim(coalesce(p_name,''))) < 1 or char_length(p_name) > 70 then raise exception 'INVALID_GROUP_NAME'; end if;
  if char_length(v_code) < 8 or char_length(v_code) > 16 then raise exception 'INVALID_INVITE_CODE'; end if;
  insert into public.groups(name,invite_code_hash,created_by)
  values (trim(p_name), encode(digest(v_code,'sha256'),'hex'), v_user)
  returning id into v_group;
  insert into public.group_members(group_id,user_id,role) values (v_group,v_user,'owner');
  insert into public.group_state(group_id,payload,revision,updated_by)
  values (v_group,coalesce(p_initial_payload,'{}'::jsonb),1,v_user);
  return v_group;
end;
$$;

create or replace function public.join_group_by_code(p_invite_code text)
returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  v_user uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_invite_code,''),'[^A-Z0-9]','','g'));
  v_group uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if char_length(v_code) < 8 or char_length(v_code) > 16 then raise exception 'INVALID_INVITE_CODE'; end if;
  select id into v_group from public.groups
  where invite_code_hash = encode(digest(v_code,'sha256'),'hex')
  limit 1;
  if v_group is null then raise exception 'INVITE_CODE_NOT_FOUND'; end if;
  insert into public.group_members(group_id,user_id,role)
  values (v_group,v_user,'member') on conflict (group_id,user_id) do nothing;
  return v_group;
end;
$$;

create or replace function public.save_group_state(
  p_group_id uuid,
  p_payload jsonb,
  p_expected_revision bigint
)
returns bigint
language plpgsql security definer
set search_path = public
as $$
declare
  v_new_revision bigint;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public.is_group_member(p_group_id) then raise exception 'NOT_A_GROUP_MEMBER'; end if;
  if jsonb_typeof(p_payload) <> 'object' then raise exception 'INVALID_PAYLOAD'; end if;
  update public.group_state
     set payload = p_payload,
         revision = revision + 1,
         updated_by = auth.uid(),
         updated_at = now()
   where group_id = p_group_id and revision = p_expected_revision
   returning revision into v_new_revision;
  if v_new_revision is null then raise exception 'REVISION_CONFLICT'; end if;
  return v_new_revision;
end;
$$;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_state enable row level security;
alter table public.bgg_import_cache enable row level security;

-- Lectura limitada a integrantes del grupo.
drop policy if exists "group members can read their groups" on public.groups;
create policy "group members can read their groups" on public.groups
  for select to authenticated using (public.is_group_member(id));

drop policy if exists "members can see their group roster" on public.group_members;
create policy "members can see their group roster" on public.group_members
  for select to authenticated using (user_id = auth.uid() or public.is_group_member(group_id));

drop policy if exists "members can read shared state" on public.group_state;
create policy "members can read shared state" on public.group_state
  for select to authenticated using (public.is_group_member(group_id));

-- No hay políticas directas de INSERT/UPDATE/DELETE: las mutaciones se realizan por RPC,
-- que valida pertenencia y controla la revisión para evitar sobrescrituras silenciosas.
revoke all on public.groups, public.group_members, public.group_state, public.bgg_import_cache from anon;
revoke all on public.bgg_import_cache from authenticated;
grant select on public.groups, public.group_members, public.group_state to authenticated;
revoke all on function public.is_group_member(uuid) from public, anon;
revoke all on function public.is_group_admin(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_admin(uuid) to authenticated;
revoke all on function public.create_group(text,text,jsonb) from public, anon;
revoke all on function public.join_group_by_code(text) from public, anon;
revoke all on function public.save_group_state(uuid,jsonb,bigint) from public, anon;
grant execute on function public.create_group(text,text,jsonb) to authenticated;
grant execute on function public.join_group_by_code(text) to authenticated;
grant execute on function public.save_group_state(uuid,jsonb,bigint) to authenticated;

-- Activar realtime para que los demás celulares reciban las actualizaciones del documento compartido.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='group_state'
  ) then
    alter publication supabase_realtime add table public.group_state;
  end if;
end $$;

comment on table public.group_state is 'Documento JSONB de La Ocapp por grupo, con revisión optimista y RLS.';
comment on table public.bgg_import_cache is 'Caché privada de BoardGameGeek, solo Edge Function/service_role.';
