# LA OCAPP — MVP 0.4 · ART DÉCO

Aplicación web móvil para administrar la ludoteca del grupo, registrar partidas, consultar estadísticas y conceder títulos humorísticos. Está desarrollada en HTML, CSS y JavaScript puro: **no requiere Python, Node.js, npm ni compilación**.

## Novedades de la versión 0.4

- Nueva dirección visual Art Déco, con negro, carbón, verde profundo, oro y marrón: `#0A0A0A`, `#1E1F28`, `#244030`, `#BF9546` y `#734820`.
- Bodoni Moda en titulares y encabezados, siempre en mayúsculas y peso regular. Segoe UI se conserva para el texto de lectura y los controles.
- Composición geométrica de líneas, marcos y separadores; modales y tarjetas con esquinas rectas.
- Banco rotativo de citas de cultura pop, deporte, videojuegos y autores clásicos. Las citas se alternan al cambiar de pantalla y cada vez que se abre un modal; incluyen enlaces a la fuente o referencia consultable.
- Nueva sección **Apodos y distinciones**, con 21 títulos. Las distinciones de trayectoria se conservan al alcanzarlas; los títulos disputables cambian de titular cuando otra persona supera la marca estadística. Los empates conservan al titular actual.
- Nuevas distinciones por biblioteca aportada, variedad de juegos, rachas de derrotas y empates, además de las ya existentes por partidas, victorias, cooperación y tiempo registrado.
- Selector de opciones propio de La Ocapp para los campos desplegables, con navegación por teclado. Los controles nativos quedan ocultos como soporte del valor de formulario.
- Modal de nueva partida con cronómetro opcional, controles de iniciar, pausar, reanudar y finalizar; se eliminan las sugerencias de comentarios.
- Historial vertical, sin tabla horizontal ni desplazamiento lateral.
- Animaciones de ocas al incorporar juegos y guardar partidas, con respeto por `prefers-reduced-motion`.
- Caché PWA renovada para evitar que el navegador conserve los archivos de una versión anterior.

## Funcionalidades incluidas

- Catálogo de juegos: alta, edición, búsqueda, filtros, etiquetas, propietario, número de jugadores, modalidad, equipos, edad, duración estimada, imagen por URL y notas.
- Jugadores: alta, edición, perfiles, estadísticas y títulos personales.
- Partidas: fecha, juego, participantes, cronómetro opcional, resultado individual/grupal/por equipos y comentario libre.
- Historial de partidas en tarjetas verticales responsive.
- Sorteo aleatorio.
- Recomendaciones por cantidad de jugadores, modalidad, duración y frecuencia de uso.
- Estadísticas generales y rankings.
- Sistema de distinciones permanentes y títulos disputables, con historial de cambios de titularidad.
- Importación/exportación de respaldo JSON.
- PWA instalable y caché básica para abrir la interfaz sin conexión.

## Sistema de apodos

La sección **Apodos** presenta todos los títulos disponibles, su requisito, titular actual y aspirantes. Hay dos clases:

- **Distinciones de trayectoria:** se incorporan al expediente personal cuando se alcanza el requisito y no se pierden si luego cambia la estadística.
- **Títulos disputables:** pertenecen a quien lidera la estadística correspondiente. Para obtener uno que ya tiene otra persona hay que superar su marca; un empate no lo transfiere.

`EL ANFITRIÓN` y `EL COLECCIONISTA` utilizan el campo **Biblioteca / propietario** de cada juego. Para que cuenten, escribí el nombre del jugador exactamente como figura en el registro de jugadores.

La titularidad se recalcula cuando se guarda una partida o se guarda otro cambio. El libro de traspasos registra las sucesiones.

## Citas

Las citas rotan en las cabeceras de las secciones y en los modales. La frase de **Nueva partida** cambia cada vez que abrís ese modal. El enlace `FUENTE` permite consultar la referencia asociada. Algunas citas se presentan traducidas al español para mantener un solo idioma en la interfaz.

Bodoni Moda se carga desde Google Fonts cuando hay conexión. Si no puede descargarse, el navegador utiliza Bodoni/Georgia como alternativa. El cuerpo de texto utiliza Segoe UI o una fuente de sistema equivalente.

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

Cada actualización que subas a `main` se publicará automáticamente. Para reemplazar una versión, subí los archivos del proyecto nuevo sobre los anteriores, conservando la carpeta `assets`.

## Probar sin instalar herramientas

- La forma recomendada es abrir la URL de GitHub Pages desde el celular.
- También podés abrir `index.html` con doble clic para una prueba básica desde la computadora. El service worker y la instalación PWA requieren HTTPS o localhost.

## Datos y privacidad en esta versión

La información continúa guardándose en `localStorage` del navegador. Por eso, cada dispositivo tiene sus propios datos y todavía no existe sincronización automática entre teléfonos. Usá **Datos y ajustes → Descargar respaldo** para guardar una copia JSON antes de actualizar o cambiar de dispositivo.

Esta versión conserva la clave de almacenamiento local anterior (`la-ocapp-data-v1`) para que los datos que ya tengas en ese navegador se mantengan al publicar la actualización.

GitHub Pages aloja los archivos de la web, pero no es una base de datos. Para compartir la misma ludoteca en todos los celulares, la siguiente etapa es conectar Supabase con autenticación y políticas RLS.

## Próxima etapa: sincronización con Supabase

El archivo `SUPABASE_SCHEMA.sql` es un punto de partida e incluye los datos de partidas y duración. Antes de conectar el frontend hay que definir cómo entrarán los integrantes del grupo y aplicar políticas RLS. Nunca debe colocarse una clave `secret` o `service_role` en HTML o JavaScript.

## Estructura

- `index.html`: punto de entrada.
- `styles.css`: diseño responsive y dirección visual Art Déco.
- `app.js`: vistas, lógica, cronómetro, citas, títulos y persistencia local.
- `manifest.webmanifest`: configuración PWA.
- `sw.js`: service worker y caché.
- `assets/ocapp-icon.svg`: icono.
- `SUPABASE_SCHEMA.sql`: esquema inicial del backend compartido.
- `.nojekyll`: evita el procesamiento Jekyll de GitHub Pages.
