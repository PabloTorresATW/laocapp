# LA OCAPP — Guía de puesta en marcha de Supabase

Esta guía configura una ludoteca compartida entre amigos. Cada persona utiliza su propia cuenta de email y contraseña; todas se incorporan al mismo grupo mediante un código de invitación.

## A. Crear el proyecto

1. Abrí [Supabase Dashboard](https://supabase.com/dashboard) y creá un proyecto nuevo.
2. Elegí un nombre, una contraseña robusta para la base de datos y una región cercana al grupo (si está disponible, São Paulo suele ser la opción regional más lógica para Argentina).
3. Esperá a que el proyecto termine de aprovisionarse.

## B. Crear tablas, políticas y funciones SQL

1. En el panel del proyecto, abrí **SQL Editor → New query**.
2. Abrí `SUPABASE_SCHEMA.sql` de este paquete.
3. Copiá el archivo completo, pegalo en la consulta y ejecutala una sola vez.
4. La consulta crea las tablas `groups`, `group_members`, `group_state` y `bgg_import_cache`, habilita RLS y crea las funciones RPC utilizadas por La Ocapp.

No cambies ni elimines las políticas RLS. Son las que limitan los datos a los miembros de cada grupo.

## C. Configurar autenticación

1. Abrí **Authentication → Providers → Email** y habilitá Email.
2. Para un grupo pequeño, podés mantener habilitada la confirmación por correo. Cada amigo deberá confirmar el email antes de iniciar sesión. Si preferís reducir pasos, podés desactivar la confirmación, entendiendo que la cuenta quedará habilitada sin verificar la dirección.
3. En **Authentication → URL Configuration**, configurá:
   - **Site URL:** la URL real de GitHub Pages, por ejemplo `https://TU-USUARIO.github.io/la-ocapp/`.
   - **Redirect URLs:** agregá exactamente esa misma URL.
4. Guardá los cambios.

## D. Conectar La Ocapp

1. Abrí el diálogo **Connect** del proyecto, o **Project Settings → API Keys**.
2. Copiá el **Project URL**.
3. Copiá la **Publishable key**, cuyo formato actual comienza con `sb_publishable_`.
4. Publicá La Ocapp en GitHub Pages y abrila desde el navegador.
5. Entrá en **Datos y ajustes → La ludoteca compartida**.
6. Pegá el Project URL y la Publishable key y guardá.
7. Creá una cuenta personal con email y contraseña e iniciá sesión.
8. Elegí **Crear ludoteca y subir mis datos**. El grupo se crea usando los juegos, jugadores, equipos e historial que estén en ese navegador.
9. Copiá el código de invitación que muestra la aplicación.
10. Cada amigo configura el mismo Project URL y Publishable key en su dispositivo, crea su propia cuenta y usa **Unirme con código**.

**Nunca compartas ni pegues en GitHub la Secret key (`sb_secret_…`) o la antigua `service_role`.** La Publishable key sí está diseñada para el navegador; RLS y Supabase Auth limitan lo que cada usuario puede consultar o modificar.

## E. Importación por enlace de BoardGameGeek

La aplicación no necesita hacer scraping del HTML de cada ficha. El flujo recomendado es pegar la URL BGG, extraer el ID estable del juego y consultar la XML API oficial desde una Edge Function del servidor. Esto evita depender de cambios del diseño web, problemas de CORS o peticiones directas de cada celular. BGG recomienda que las peticiones se hagan desde servidores y que se utilice caché.

1. Registrá La Ocapp como aplicación **no comercial** en [BoardGameGeek Applications](https://boardgamegeek.com/applications).
2. Esperá la aprobación. BGG indica que la respuesta puede tardar una semana o más.
3. Una vez aprobada, entrá en **Tokens** para generar un Application Token.
4. En Supabase, abrí **Edge Functions → Deploy a new function → Via Editor**.
5. Creá una función llamada `bgg-import`.
6. Copiá todo el contenido de `supabase/functions/bgg-import/index.ts` y pegalo en el editor del Dashboard, sustituyendo el ejemplo.
7. En **Edge Function Secrets**, agregá `BGG_API_TOKEN` con el Application Token de BGG.
8. Desplegá la función. Mantené activa la verificación JWT.
9. Volvé a La Ocapp, iniciá sesión y pegá una URL de juego BGG en el formulario de alta/edición.

La importación devuelve título, año, cantidad mínima/máxima de jugadores, edad, duración, portada, descripción, categorías, mecánicas, diseñadores, editoriales y estadísticas comunitarias disponibles. La modalidad cooperativa/competitiva, propiedad de la copia, equipos y demás características de vuestra colección se completan en La Ocapp porque no siempre se pueden inferir de BGG.

BGG exige registro y autorización para casi todo uso de su XML API. También recomienda peticiones servidor-a-servidor con caché y establece requisitos de atribución; en usos públicos solicita el logotipo oficial “Powered by BGG” enlazado a BGG. Revisá las condiciones vigentes al solicitar la aprobación.

## F. Poner La Ocapp en la pantalla de inicio

Una vez publicada mediante HTTPS, abrila en Chrome Android y utilizá **INSTALAR** en la cabecera. Si Chrome no ofrece el diálogo automático, abrí el menú `⋮` y elegí **Instalar aplicación** o **Añadir a pantalla de inicio**. El navegador decide qué opción muestra según su compatibilidad y los criterios de instalación de la PWA.

## Qué datos conviene conservar

- Guardá el código de invitación en un lugar accesible para el grupo.
- Conservá una exportación JSON de respaldo.
- No subas credenciales secretas a GitHub.
- La app mantiene además una copia local por navegador; el documento compartido de Supabase pasa a ser la fuente común una vez que el grupo está conectado.
