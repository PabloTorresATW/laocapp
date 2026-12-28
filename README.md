# La Ocapp

Aplicación web móvil para llevar la ludoteca y el historial de partidas de un grupo de amigos.

## Estado actual — MVP 0.1

La aplicación está hecha con **HTML, CSS y JavaScript puro**. No requiere Python, Node.js, npm ni un proceso de compilación.

Incluye:
- Catálogo de juegos: alta, edición, búsqueda, filtros, etiquetas, propietario, número de jugadores, modalidad, equipos, edad, duración, portada por URL y notas.
- Jugadores: alta, edición, fichas y estadísticas individuales.
- Partidas: fecha, juego, participantes, duración, resultado (jugador, grupo, equipo con integrantes ganadores, derrota, empate o sin resultado) y comentario.
- Historial de partidas y consulta de detalles.
- Sorteo aleatorio.
- Recomendaciones por cantidad de jugadores, modalidad, duración y prioridad (menos jugados, no estrenados, más antiguos o favoritos).
- Estadísticas generales y rankings.
- Importación/exportación de respaldo JSON.
- PWA instalable y caché básica para abrir la interfaz sin conexión.

## Publicar gratis con GitHub Pages (recomendado)

No hace falta instalar Python ni ningún otro programa.

1. Creá un repositorio en GitHub llamado `la-ocapp`.
2. Para usar GitHub Free, dejalo **público**. Tené en cuenta que el código y el sitio publicado serán visibles públicamente; no subas datos privados ni credenciales secretas.
3. En el repositorio, elegí **Add file → Upload files**.
4. Subí el contenido de esta carpeta directamente a la raíz del repositorio. `index.html` tiene que quedar en la raíz, no dentro de otra carpeta.
5. Confirmá el commit en la rama `main`.
6. Abrí **Settings → Pages**.
7. En **Build and deployment**, elegí **Deploy from a branch**.
8. Seleccioná la rama `main` y la carpeta `/(root)`, y guardá.
9. Esperá a que termine el despliegue. GitHub mostrará la URL pública del sitio en esa misma sección.

Cada vez que subas cambios a la rama `main`, GitHub Pages volverá a publicar la aplicación.

Documentación oficial: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Probar sin Python

- La forma más simple es publicar el repositorio con GitHub Pages y abrir la URL desde el celular.
- Para una prueba local, podés abrir `index.html` con doble clic. Las funciones principales pueden probarse, pero el modo PWA/service worker requiere una dirección servida por HTTP o HTTPS. No hace falta Python para publicar.

## Datos y privacidad en esta versión

Los datos se guardan en `localStorage` del navegador. Eso significa que:
- No se envían a un servidor.
- No se comparten automáticamente entre celulares.
- Cada dispositivo/navegador mantiene su propia copia.
- Borrar los datos del navegador puede borrar la ludoteca local.
- Conviene descargar periódicamente un respaldo desde **Datos y ajustes**.

**GitHub Pages aloja los archivos de la web, pero no funciona como base de datos.** Para que todos los amigos vean y actualicen la misma ludoteca, la siguiente etapa es conectar Supabase.

## Próxima etapa: sincronización entre amigos

1. Crear el proyecto Supabase.
2. Definir cómo entrarán los amigos al grupo (por ejemplo, cuentas individuales o un mecanismo de invitación).
3. Configurar autenticación y políticas Row Level Security (RLS) específicas del grupo.
4. Conectar las operaciones de lectura y escritura de la aplicación.
5. Probar que un cambio realizado desde un celular aparezca en los demás.
6. Incorporar búsqueda de metadatos e imágenes de BoardGameGeek, respetando su API y condiciones de uso.

El archivo `SUPABASE_SCHEMA.sql` es un punto de partida; todavía no está conectado desde el frontend y no contiene políticas abiertas de escritura.

**Seguridad:** una clave publishable de Supabase puede estar en el frontend si las tablas tienen RLS correctamente configurado. Nunca debe colocarse una clave `secret` o `service_role` en HTML/JavaScript ni en un repositorio público.

## Estructura

- `index.html`: punto de entrada.
- `styles.css`: diseño responsive.
- `app.js`: vistas, lógica y persistencia local.
- `manifest.webmanifest`: configuración PWA.
- `sw.js`: service worker.
- `assets/ocapp-icon.svg`: icono.
- `SUPABASE_SCHEMA.sql`: esquema inicial para backend compartido.
- `.nojekyll`: evita que GitHub Pages aplique procesamiento Jekyll a los archivos estáticos.
