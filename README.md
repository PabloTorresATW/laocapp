# LA OCAPP 0.7.6 — ART DÉCO · SUPABASE · IMPORTACIÓN ROBUSTA DE CATÁLOGOS

Aplicación web móvil de HTML, CSS y JavaScript. No necesita Python, Node, npm ni compilación.

## Novedades 0.7.6

- Se incorpora un botón para importar la biblioteca de Santi y Maky directamente desde el repositorio, sin usar el selector de archivos del celular.
- El importador local usa `File.text()` con alternativa `FileReader`, admite archivos JSON servidos como `application/octet-stream` y ofrece errores específicos.
- El catálogo de Santi y Maky se precarga en el Service Worker para que esté disponible también tras la primera carga.

## Novedades 0.7.4

- Importación aditiva de catálogos JSON: incorpora juegos sin reemplazar jugadores, equipos ni partidas existentes.
- Detecta duplicados por nombre normalizado e identificador BGG.
- Conserva metadatos de BoardGameGeek al editar el resto de los campos de una ficha.
- Las fichas importadas pueden enlazar a su página de BoardGameGeek, sin integración ni llamadas API.

## Novedades 0.7.1

- Configuración de Supabase directamente en `app.js`: Project URL y Publishable key. No hay formulario para introducir claves.
- Se eliminó toda la integración, interfaz, función servidor y caché de BoardGameGeek. Los juegos se agregan manualmente.
- El lema ceremonial se elige una sola vez al cargar la aplicación. No cambia al navegar, abrir modales ni actualizar componentes; se vuelve a elegir al entrar de nuevo o refrescar la página. Se evita repetir el lema de la visita anterior.
- Se conserva la ludoteca local y la sincronización compartida opcional con Supabase Auth, invitaciones y documento JSONB revisionado.
- Service worker renovado para evitar servir recursos obsoletos.

## Configuración incorporada

El Project URL y la Publishable key de este proyecto ya están incorporados en `app.js`. No necesitás modificar las constantes ni introducir credenciales en la interfaz.

La Publishable key está diseñada para estar en una aplicación de navegador; los permisos reales dependen de Supabase Auth y las políticas RLS. Nunca incluyas una `sb_secret_…` o `service_role` en `app.js`, GitHub ni ningún archivo público.

## Configuración de Supabase

1. Abrí el proyecto existente en [Supabase Dashboard](https://supabase.com/dashboard).
2. En **SQL Editor → New query**, pegá todo `SUPABASE_SCHEMA.sql` y ejecutalo una sola vez.
3. En **Authentication → Providers → Email**, habilitá Email. Para una prueba simple, podés desactivar la confirmación por email; si la dejás activa, cada usuario deberá verificar su correo antes de iniciar sesión.
4. En **Authentication → URL Configuration**, establecé **Site URL** en la dirección real de GitHub Pages y agregá la misma dirección en **Redirect URLs**.
5. Subí el contenido de esta carpeta a la raíz del repositorio de GitHub Pages y publicá.
6. Abrí la web, entrá en **Datos y ajustes**, creá una cuenta e iniciá sesión.
7. Elegí **Crear ludoteca y subir mis datos**. El primer dispositivo sube los juegos, jugadores, equipos e historial que tenga en su navegador.
8. Compartí el código de invitación con el grupo. Cada amigo abre la misma URL, crea su propia cuenta e ingresa el código.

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


## Acceso móvil a Datos y ajustes

En la versión 0.7.2, tocar el logotipo de LA OCAPP en la cabecera móvil abre directamente **Datos y ajustes**. El mismo acceso está disponible desde el logotipo de la barra lateral en escritorio. Se actualizó la caché del service worker para que GitHub Pages distribuya la modificación.


## Acceso móvil y diagnóstico PWA 0.7.3

- La cabecera móvil incluye un botón **CUENTA** que abre directamente el acceso de Supabase. La pantalla de Inicio también presenta un acceso destacado cuando no hay sesión.
- En Datos y ajustes, el formulario de inicio/creación de cuenta aparece antes de los datos del proyecto.
- La sección **Instalar La Ocapp** muestra una comprobación de HTTPS, manifiesto, iconos de 192/512 px y service worker. Si Chrome no ofrece el diálogo de instalación, el diagnóstico ayuda a distinguir problemas técnicos de los criterios de decisión del navegador.
- El manifiesto declara explícitamente `prefer_related_applications: false`, añade un icono maskable de 512 px y accesos directos a Nueva partida y Ludoteca.
- El botón personalizado de instalación solo puede abrir el diálogo nativo cuando Chrome emite `beforeinstallprompt` (o soporta la Web Install API); una web no puede forzar la instalación ni convertir un acceso directo en WebAPK.

## Incorporar la biblioteca de Santi y Maky

En **Datos y ajustes → Importar datos**, tocá **INCORPORAR BIBLIOTECA SANTI Y MAKY**. La aplicación recupera el catálogo que acompaña al proyecto y lo añade sin reemplazar jugadores, equipos ni partidas. Si preferís, también podés seleccionar un JSON local. La importación es idempotente: al repetirla, detecta los juegos ya incorporados y no los duplica.

Al actualizar GitHub, es imprescindible subir también la carpeta `importaciones/` y la carpeta `assets/` a la raíz del repositorio.
