# La Ocapp — MVP 0.2

Aplicación web móvil para llevar la ludoteca, registrar partidas y medir el rendimiento del grupo. Desarrollada en HTML, CSS y JavaScript puro: **no requiere Python, Node.js, npm ni compilación**.

## Novedades de la versión 0.2

- Identidad visual oscura inspirada en la paleta adjunta: `#181A2F`, `#242E49`, `#37415C`, `#FDAA81`, `#B4182D` y `#54162B`.
- Tipografía del sistema con preferencia por Segoe UI, sin dependencias de Google Fonts.
- Textos más competitivos y directos. Los comentarios de partida incluyen sugerencias de revancha, jugadas, equipos y brindis.
- Modal de nueva partida rediseñado con cronómetro: iniciar, pausar, reanudar y finalizar.
- Opción para registrar una partida sin temporizador; en ese caso la duración queda explícitamente sin registrar.
- El cronómetro utiliza marcas de tiempo, por lo que sigue calculando correctamente si el navegador pasa a segundo plano.
- Historial en tarjetas verticales responsive: juego, fecha, participantes, resultado, duración y comentario sin tabla horizontal.
- Apodos automáticos derivados de las estadísticas: por ejemplo, `El Perdedor`, `El Cooperador`, `El Verdugo`, `El Infaltable`, `El Reincidente` y otros. Se recalculan al cambiar el historial.
- Animaciones de ocas al añadir un juego o registrar una partida; animaciones de interfaz con respeto a `prefers-reduced-motion`.
- Tema e icono PWA actualizados; caché del service worker incrementada para forzar la descarga de los nuevos archivos.

## Funcionalidades incluidas

- Catálogo de juegos: alta, edición, búsqueda, filtros, etiquetas, propietario, número de jugadores, modalidad, equipos, edad, duración estimada, imagen por URL y notas.
- Jugadores: alta, edición, perfiles, estadísticas y apodos automáticos.
- Partidas: fecha, juego, participantes, cronómetro opcional, resultado individual/grupal/por equipos, y comentario.
- Historial de partidas en formato vertical para pantallas pequeñas.
- Sorteo aleatorio.
- Recomendaciones por cantidad de jugadores, modalidad, duración y frecuencia de uso.
- Estadísticas generales y rankings.
- Importación/exportación de respaldo JSON.
- PWA instalable y caché básica para abrir la interfaz sin conexión.

## Publicar gratis con GitHub Pages

1. Creá un repositorio en GitHub llamado `la-ocapp`.
2. Para utilizar GitHub Free con Pages, dejalo público. El código del frontend será visible; no guardes contraseñas, claves privadas ni datos sensibles en el repositorio.
3. En el repositorio, elegí **Add file → Upload files**.
4. Subí el contenido de esta carpeta directamente a la raíz del repositorio. `index.html` debe quedar en la raíz.
5. Confirmá el commit en la rama `main`.
6. Abrí **Settings → Pages**.
7. En **Build and deployment**, elegí **Deploy from a branch**.
8. Seleccioná la rama `main` y la carpeta `/(root)`, y guardá.
9. GitHub mostrará la dirección pública cuando termine el despliegue.

Cada actualización que subas a `main` se publicará automáticamente.

## Probar sin instalar herramientas

- La forma recomendada es abrir la URL de GitHub Pages desde el celular.
- También podés abrir `index.html` con doble clic para una prueba básica desde la computadora. El service worker y la instalación PWA requieren HTTPS o localhost.

## Datos y privacidad en esta versión

La información continúa guardándose en `localStorage` del navegador. Por eso, cada dispositivo tiene sus propios datos y todavía no existe sincronización automática entre teléfonos. Usá **Datos y ajustes → Descargar respaldo** para guardar una copia JSON.

GitHub Pages aloja los archivos de la web, pero no es una base de datos. Para compartir la misma ludoteca en todos los celulares, la siguiente etapa es conectar Supabase con autenticación y políticas RLS.

## Próxima etapa: sincronización con Supabase

El archivo `SUPABASE_SCHEMA.sql` es un punto de partida e incluye duración en minutos, duración exacta en segundos y el indicador de uso del temporizador. Antes de conectar el frontend hay que definir cómo entrarán los integrantes del grupo y aplicar políticas RLS. Nunca debe colocarse una clave `secret` o `service_role` en HTML o JavaScript.

## Estructura

- `index.html`: punto de entrada.
- `styles.css`: diseño responsive y paleta.
- `app.js`: vistas, lógica, temporizador y persistencia local.
- `manifest.webmanifest`: configuración PWA.
- `sw.js`: service worker y caché.
- `assets/ocapp-icon.svg`: icono.
- `SUPABASE_SCHEMA.sql`: esquema inicial del backend compartido.
- `.nojekyll`: evita el procesamiento Jekyll de GitHub Pages.
