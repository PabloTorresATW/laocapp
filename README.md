# LA OCAPP 0.6.2 — ART DÉCO · SUPABASE · BGG · PWA

Aplicación web móvil de HTML, CSS y JavaScript. No necesita Python, Node, npm ni compilación para la versión estática.

## Novedades 0.6.2

- Preparada la sincronización entre teléfonos con Supabase Auth, invitaciones de grupo, una copia JSONB compartida por grupo y control de revisiones para evitar sobrescrituras silenciosas.
- Pantalla de configuración en **Datos y ajustes** para ingresar Project URL y Publishable key.
- Cada amigo crea su cuenta con email y contraseña y se une mediante un código de invitación.
- El primer creador puede subir la ludoteca que ya tenga guardada en el navegador; quienes se unen cargan la versión compartida.
- Importación por enlace de BoardGameGeek. El usuario pega una URL `/boardgame/ID/slug`; una Supabase Edge Function consulta XML API2 en el servidor y conserva una caché de 30 días.
- PWA con iconos PNG de 192 y 512 px, manifest actualizado, service worker con actualización de HTML y exclusión de APIs/CDN externos de la caché, botón de instalación y guía manual para Safari/iOS y Chrome/Android.
- Treinta lemas ceremoniales rotativos; cada lema se compone de dos o tres líneas y usa una escala tipográfica adaptada a pantallas pequeñas.
- Biblioteca de 151 frases atribuidas, con referencias para anime, artistas pop mujeres, The Sims y cine argentino; algunas traducciones/adaptaciones están señaladas como tales.

## Arquitectura

- **GitHub Pages:** publica HTML/CSS/JS y el manifiesto PWA.
- **Supabase Auth:** gestiona la identidad de cada amigo.
- **Supabase Postgres:** conserva grupos, miembros y un documento compartido JSONB por grupo.
- **Supabase Edge Functions:** importa los metadatos de BGG sin realizar scraping directo desde cada navegador.
- **BoardGameGeek XML API2:** fuente de metadatos de juegos, previa autorización/token de aplicación.

### ¿Por qué un documento JSONB compartido?

La app actual mantiene su lógica de juegos, jugadores, equipos, partidas, apodos y rankings en un único objeto JavaScript. Para una ludoteca recreativa de un grupo pequeño, sincronizar ese documento completo reduce considerablemente la complejidad y evita una migración de datos propensa a errores. Cada guardado usa una revisión esperada; si otro dispositivo guardó antes, la app no sobrescribe sus datos en silencio y permite descargar la copia local en conflicto. Si el proyecto crece, los registros pueden normalizarse en tablas relacionales.

## Configurar Supabase

Para una explicación paso a paso, seguí también [`GUIA_SUPABASE.md`](GUIA_SUPABASE.md).

1. Creá un proyecto en [Supabase](https://supabase.com/dashboard).
2. En **SQL Editor → New query**, pegá el contenido completo de `SUPABASE_SCHEMA.sql` y ejecutalo.
3. En **Authentication → Providers**, habilitá Email. Para el primer test podés dejar confirmación por email habilitada; si lo hacés, cada amigo deberá confirmar el mensaje antes de iniciar sesión.
4. En **Authentication → URL Configuration**, configurá **Site URL** con la URL real de GitHub Pages (por ejemplo `https://TU-USUARIO.github.io/la-ocapp/`) y agregá esa misma URL a **Redirect URLs**. Así los enlaces de confirmación volverán a La Ocapp y no a una dirección de ejemplo.
5. En el diálogo **Connect** copiá el **Project URL**; en **Project Settings → API Keys**, copiá la **Publishable key** (`sb_publishable_…`).
6. Publicá la app en GitHub Pages. Abrí **Datos y ajustes → La ludoteca compartida**, pegá URL y Publishable key y guardá.
7. Creá una cuenta con tu correo y contraseña. Iniciá sesión.
8. Elegí **Crear ludoteca y subir mis datos**. Se generará un código de invitación de 10 caracteres; compartilo con los amigos.
9. Cada amigo abre la misma URL, configura Project URL + Publishable key (solo una vez por dispositivo), crea una cuenta e ingresa el código para unirse.

**Seguridad:** la Publishable key está diseñada para estar en el navegador y no es un secreto. No pegues una `sb_secret_…`, `service_role` ni ninguna clave privilegiada en GitHub o en La Ocapp. El acceso queda limitado por RLS y Supabase Auth.

## Importar desde BoardGameGeek mediante enlace

La app no descarga ni raspa HTML de la página de BGG directamente. En su lugar extrae el ID de una URL del tipo `https://boardgamegeek.com/boardgame/13/catan` y llama a una Edge Function que consulta el XML API2 desde el servidor. Es un enfoque más estable y coherente con las recomendaciones oficiales de BGG de realizar las consultas desde servidores, reducir peticiones y usar caché.

### Activar la importación BGG (sin instalar herramientas)

1. Registrá la aplicación no comercial de La Ocapp en [BoardGameGeek Applications](https://boardgamegeek.com/applications). BGG indica que la aprobación puede tardar una semana o más; una vez aprobada, generá un Application Token desde la sección **Tokens** de esa aplicación. La API requiere registro/autorización para casi todos los usos.
2. En tu proyecto Supabase abrí **Edge Functions** en el menú lateral.
3. Pulsá **Deploy a new function → Via Editor**. Creá una función llamada exactamente `bgg-import`. Supabase permite editar y desplegar Edge Functions desde el navegador, sin configurar un entorno local.
4. Abrí el archivo `supabase/functions/bgg-import/index.ts` de este paquete, copiá todo su contenido y reemplazá el código de ejemplo del editor.
5. Antes o después de desplegar, abrí **Edge Function Secrets** (o **Edge Functions → Secrets**) y agregá: nombre `BGG_API_TOKEN`; valor: el Application Token emitido por BoardGameGeek. Guardá el secreto. No lo pegues en GitHub ni en La Ocapp.
6. Desplegá la función con **Deploy function**. Mantené la verificación JWT activada: La Ocapp invoca la función después de que un miembro haya iniciado sesión.
7. En La Ocapp, iniciá sesión. Al añadir/editar un juego pegá el enlace de BGG y pulsá **IMPORTAR**. Revisá los datos recuperados antes de guardar.

**Alternativa técnica:** si preferís mantener el despliegue bajo control de versiones, podés utilizar la [Supabase CLI](https://supabase.com/docs/guides/cli), vincular el proyecto y desplegar con `supabase functions deploy bgg-import`. No es necesaria para el procedimiento por Dashboard.

La función toma automáticamente `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS` y `SUPABASE_SECRET_KEYS` del entorno de Edge Functions. También conserva compatibilidad con las variables heredadas `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. No cargues manualmente una clave secreta de Supabase: permanece en el entorno del servidor y nunca en el frontend.

La importación recupera título, año, jugadores, edad, duración aproximada, imagen, descripción, categorías, mecánicas, diseñadores, editoriales y, cuando BGG lo proporciona, valoración media, valoración bayesiana, complejidad y cantidad de valoraciones. BGG no determina de forma fiable la modalidad cooperativa/competitiva ni la compatibilidad con equipos: esos campos se completan en La Ocapp. La política de BGG exige atribuir la fuente y usar su distintivo oficial “Powered by BGG” en aplicaciones de cara al público; la interfaz ya incorpora un enlace de atribución y, si el uso queda aprobado como aplicación pública, conviene reemplazarlo por el logo oficial descargable desde la página de tu aplicación.

Si BGG devuelve un límite temporal (429/500/503), esperá un momento y volvé a intentar. Las importaciones correctas quedan cacheadas durante 30 días.

## PWA / instalar en Android

- Publicá la aplicación en HTTPS mediante GitHub Pages.
- En navegadores compatibles, el botón **INSTALAR** de la cabecera llama primero a la Web Install API (`navigator.install()`) y utiliza `beforeinstallprompt` como alternativa compatible.
- Si ninguna de esas APIs está disponible, en Android el botón muestra la ruta manual desde Chrome: menú `⋮` → **Instalar aplicación** o **Añadir a pantalla de inicio**.
- En iPhone/Safari: menú **Compartir → Agregar a pantalla de inicio**.
- La Web Install API y `beforeinstallprompt` dependen del soporte del navegador; la aplicación mantiene una alternativa de instrucciones manuales en Android y Safari.

El manifiesto incluye iconos PNG de 192 y 512 px, `start_url`, `scope`, `display: standalone` y tema oscuro. El service worker debe registrarse desde HTTPS o localhost.

## Publicar / actualizar en GitHub Pages

1. Descomprimí el ZIP.
2. Abrí la carpeta del proyecto `la-ocapp` (la carpeta que contiene `index.html`).
3. Subí su contenido a la raíz del repositorio existente y reemplazá los archivos anteriores.
4. Confirmá el commit en la rama `main`.
5. GitHub Pages desplegará la nueva versión.

No elimines `assets/` ni la carpeta `supabase/`. Para desplegar la función BGG podés usar directamente el editor de Edge Functions de Supabase; no necesitás Python, Node ni la CLI.

## Datos, respaldo y sincronización

- La app conserva siempre un respaldo local del estado actual en el navegador.
- Con una cuenta y grupo activos, los cambios se guardan también en Supabase.
- Si dos dispositivos cambian el estado a la vez, el control de revisión impide que un guardado antiguo borre al más nuevo. La app conserva una copia descargable del conflicto y pide recargar el estado compartido.
- Antes de unirte a otro grupo, descargá un respaldo: el estado compartido reemplazará el estado visible en ese navegador.
- El botón **Descargar respaldo** sigue disponible incluso después de conectar Supabase.

## Estructura

- `index.html`: punto de entrada; carga Supabase JS UMD y la app.
- `styles.css`: diseño Art Déco responsive.
- `app.js`: interfaz, estado local, Auth, sincronización, importación BGG y PWA.
- `manifest.webmanifest`: manifest PWA con iconos PNG.
- `sw.js`: caché de recursos propios; no intercepta llamadas cross-origin.
- `assets/`: iconos vectoriales y PNG.
- `SUPABASE_SCHEMA.sql`: tablas, RLS y RPCs para grupos/estado compartido/caché.
- `GUIA_SUPABASE.md`: guía paso a paso de configuración inicial.
- `supabase/functions/bgg-import/index.ts`: importador BGG server-side (copiar en el editor Dashboard si se despliega sin CLI).
- `supabase/config.toml`: configuración de la Edge Function.

## Limitaciones conocidas

- La importación BGG requiere Application Token autorizado y despliegue de la Edge Function. No hace scraping del HTML público de BGG.
- Las imágenes de BGG se muestran desde sus URLs de origen; no se copian a Storage de Supabase.
- El estado compartido es un documento completo. Es adecuado para un grupo pequeño, pero no para concurrencia intensa o volúmenes grandes.
- El servicio gratuito de Supabase puede tener pausas o límites operativos propios de su plan.
