# LA OCAPP 0.7.0 — ART DÉCO · SUPABASE · PWA

Aplicación web móvil de HTML, CSS y JavaScript. No necesita Python, Node, npm ni compilación.

## Novedades 0.7.0

- Configuración de Supabase directamente en `app.js`: Project URL y Publishable key. No hay formulario para introducir claves.
- La Publishable key facilitada para este proyecto ya está incorporada en el código. Falta completar únicamente `SUPABASE_PROJECT_URL` con la URL real del proyecto Supabase.
- Se eliminó toda la integración, interfaz, función servidor y caché de BoardGameGeek. Los juegos se agregan manualmente.
- El lema ceremonial se elige una sola vez al cargar la aplicación. No cambia al navegar, abrir modales ni actualizar componentes; se vuelve a elegir al entrar de nuevo o refrescar la página. Se evita repetir el lema de la visita anterior.
- Se conserva la ludoteca local y la sincronización compartida opcional con Supabase Auth, invitaciones y documento JSONB revisionado.
- Service worker renovado para evitar servir recursos obsoletos.

## Antes de conectar

1. Abrí `app.js`.
2. Buscá `const SUPABASE_PROJECT_URL = 'PEGAR_PROJECT_URL_AQUI';`.
3. Reemplazá el texto por el Project URL real, por ejemplo `https://abcdefghijk.supabase.co`.
4. La clave Publishable ya está puesta en la línea siguiente. No sustituyas esa clave por una Secret key.

La Publishable key está diseñada para estar en una aplicación de navegador; los permisos reales dependen de Supabase Auth y las políticas RLS. Nunca incluyas una `sb_secret_…` o `service_role` en `app.js`, GitHub ni ningún archivo público.

## Configuración de Supabase

1. Creá un proyecto en [Supabase](https://supabase.com/dashboard).
2. En **SQL Editor → New query**, pegá todo `SUPABASE_SCHEMA.sql` y ejecutalo.
3. En **Authentication → Providers → Email**, habilitá Email. Para una prueba simple, podés desactivar la confirmación por email; si la dejás activa, cada usuario deberá verificar su correo antes de iniciar sesión.
4. En **Authentication → URL Configuration**, establecé **Site URL** en la dirección real de GitHub Pages y agregá la misma dirección en **Redirect URLs**.
5. En **Project Settings → API Keys** o **Connect**, copiá el **Project URL** y reemplazá el placeholder en `app.js`. La Publishable key ya está incorporada.
6. Subí el contenido de esta carpeta a la raíz del repositorio de GitHub Pages y publicá.
7. Abrí la web, entrá en **Datos y ajustes**, creá una cuenta e iniciá sesión.
8. Elegí **Crear ludoteca y subir mis datos**. El primer dispositivo sube los juegos, jugadores, equipos e historial que tenga en su navegador.
9. Compartí el código de invitación con el grupo. Cada amigo abre la misma URL, crea su propia cuenta e ingresa el código.

## Alta manual de juegos

En **Ludoteca → Añadir juego**, completá nombre, biblioteca/propietario, modalidad, número mínimo y máximo de jugadores, edad mínima, duración estimada, compatibilidad con equipos, géneros, imagen opcional y notas. No hay dependencia de BoardGameGeek ni de otro servicio externo.

## Modelo de sincronización

- **GitHub Pages:** publica HTML/CSS/JS y el manifiesto PWA.
- **Supabase Auth:** gestiona una cuenta individual por amigo.
- **Supabase Postgres:** conserva grupos, miembros y un documento JSONB por grupo.
- **Realtime:** propaga cambios del documento compartido.
- **RLS y RPC:** verifican pertenencia al grupo y controlan revisiones para impedir sobrescrituras silenciosas.

La aplicación mantiene una copia local en cada navegador. Cuando no hay conexión con Supabase, los cambios se guardan localmente. Una vez que el grupo queda conectado, los cambios se sincronizan automáticamente.

## Actualizar GitHub Pages

1. Descomprimí el ZIP.
2. Abrí la carpeta `la-ocapp` (la que contiene `index.html`).
3. Subí todo su contenido a la raíz del repositorio existente, reemplazando los archivos anteriores.
4. Confirmá el commit en la rama `main`.
5. Recargá La Ocapp. Si estaba instalada como PWA, cerrala completamente y volvé a abrirla si no ves el cambio.

## Respaldo

Antes de crear la ludoteca compartida, descargá un JSON desde **Datos y ajustes → Exportar datos**. El primer creador sube la información local que tenga en ese dispositivo. Los amigos que se unen cargan la copia compartida.
