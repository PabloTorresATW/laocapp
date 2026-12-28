# LA OCAPP — MVP 0.5 · ART DÉCO

Aplicación web móvil para administrar la ludoteca del grupo, registrar partidas, consultar estadísticas, llevar palmarés de equipos y conceder títulos humorísticos. Está desarrollada en HTML, CSS y JavaScript puro: **no requiere Python, Node.js, npm ni compilación**.

## Novedades de la versión 0.5

- Se refuerza la jerarquía tipográfica: Bodoni Moda Semibold (600) en títulos y encabezados, siempre en mayúsculas; Segoe UI se conserva para el texto de lectura y los controles.
- Se conserva la dirección Art Déco, con negro, carbón, verde profundo, oro y marrón: `#0A0A0A`, `#1E1F28`, `#244030`, `#BF9546` y `#734820`.
- El botón de nueva partida permanece destacado en el encabezado móvil. Se elimina definitivamente el botón `+` de la navegación inferior.
- Se pueden crear y editar equipos con nombre, emoji e integrantes desde la sección **Jugadores**.
- Las victorias por equipo se registran una sola vez en el palmarés del equipo. No incrementan victorias, derrotas, rachas ni porcentaje de victoria individuales de sus integrantes.
- Los juegos configurados para partidas por equipos muestran un contador específico de victorias por equipo tanto en las tarjetas de la ludoteca como en la ficha del juego.
- El historial permite editar las actas guardadas. Al corregir fecha, juego, participantes, ganador, equipo, duración o comentario, las estadísticas y los títulos se recalculan.
- El banco rotativo se amplía a **105 citas** con **83 atribuciones** entre figuras públicas, autores y personajes de ficción. Se alternan en las secciones y en los modales; cada registro incorpora una fuente o referencia consultable.
- Se conserva la migración de victorias por equipo antiguas: los registros previos sin identificador de equipo se convierten en equipos históricos, utilizando el nombre y la instantánea de integrantes disponible.
- La migración se persiste en el primer arranque que detecta actas antiguas, para que los identificadores de los equipos históricos permanezcan estables entre aperturas.
- Caché PWA renovada para que el navegador solicite los archivos de la nueva versión.

## Funcionalidades incluidas

- Catálogo de juegos: alta, edición, búsqueda, filtros, etiquetas, propietario, número de jugadores, modalidad, equipos, edad, duración estimada, imagen por URL y notas.
- Jugadores: alta, edición, perfiles, estadísticas, títulos y equipos.
- Equipos: nombre, emoji, integrantes y contador de victorias colectivas.
- Partidas: fecha, juego, participantes, cronómetro opcional, resultado individual/grupal/por equipos y comentario libre.
- Historial vertical: consulta, detalle, edición y eliminación de partidas.
- Sorteo aleatorio.
- Recomendaciones por cantidad de jugadores, modalidad, duración y frecuencia de uso.
- Estadísticas generales y rankings.
- Sistema de distinciones permanentes y títulos disputables, con historial de cambios de titularidad.
- Importación/exportación de respaldo JSON.
- PWA instalable y caché básica para abrir la interfaz sin conexión.

## Atribuciones incluidas en el banco de citas

El campo de atribución de la aplicación incluye personajes ficticios, personas reales y autores. La siguiente relación reproduce todos los nombres que aparecen como atribución en la interfaz (orden alfabético):

Ahsoka Tano, Albus Dumbledore, Alexandre Dumas, Alfred Pennyworth, Andrew Carnegie, Anton Ego, Aristóteles, Billie Jean King, Bing Bong, Booker T. Washington, Boss Nass, Buzz Lightyear, Capitán América, Capitán Holt, Chef Gusteau, Dani Rojas, Dory, Dwight Schrute, Effie Trinket, El Cuarto Doctor, El Decimotercer Doctor, El Décimo Doctor, El Undécimo Doctor, Ellie, Esopo, G-Man, Gandalf, Geralt de Rivia, GLaDOS, Groot, Han Solo, Helen Keller, Henry Ford, Iago, Jar Jar Binks, Jefe Maestro, John Donne, John Wooden, Ken Blanchard, Kuiil, La Armera, Lao-Tsé, LeBron James, Leia Organa, Lewis Carroll, Louisa May Alcott, Luke Skywalker, Mace Windu, Maestro Oogway, Marco Aurelio, Margaret Mead, Michael Jordan, Mike Wazowski, Mufasa, Mérida, Nani Pelekai, Obi-Wan Kenobi, Once / Eleven, Oscar Wilde, Padmé Amidala, Patches O’Houlihan, Phil Jackson, Qui-Gon Jinn, Rafiki, Ralph Waldo Emerson, Robert G. Ingersoll, Rocky Balboa, Ron Swanson, Ruby Sunday, Samwise Gamgee, Serena Williams, Sora, Spider-Man, Steve Jobs, Stitch, Susan Foreman, Ted Lasso, Tyrion Lannister, Tío Iroh, Vince Lombardi, Walt Disney, William Shakespeare, Yoda.

Las citas se muestran en español; algunas son traducciones propias o adaptaciones breves. El enlace **FUENTE** de cada placa permite consultar la referencia asociada. Las atribuciones corresponden a los personajes o figuras que pronuncian o a quienes se atribuyen las frases, no necesariamente a los guionistas o autores materiales de cada obra.

## Sistema de apodos

La sección **Apodos** presenta los títulos disponibles, su requisito, titular actual y aspirantes. Hay dos clases:

- **Distinciones de trayectoria:** se incorporan al expediente personal cuando se alcanza el requisito y no se pierden si luego cambia la estadística.
- **Títulos disputables:** pertenecen a quien lidera la estadística correspondiente. Para obtener uno que ya tiene otra persona hay que superar su marca; un empate no lo transfiere.

La titularidad se recalcula cuando se guarda una partida o se guarda otro cambio. El libro de traspasos registra las sucesiones.

## Victorias por equipos

Los equipos se crean y administran desde **Jugadores → Los equipos de la casa**. Cada formación tiene nombre, emoji y una lista de integrantes. Para asignar una victoria a un equipo, el juego debe admitir equipos y sus integrantes registrados deben estar presentes en la partida.

Una victoria de equipo incrementa en una unidad el contador del equipo ganador y el contador de victorias por equipo del juego. No se contabiliza como victoria o derrota individual para ninguno de sus integrantes; tampoco modifica sus rachas ni sus porcentajes personales. Los datos históricos migrados conservan su etiqueta de equipo y su contador colectivo.

## Citas

Las citas rotan en las cabeceras de las secciones y en los modales. La frase de **Nueva partida** cambia cada vez que abrís ese modal. El enlace `FUENTE` permite consultar la referencia asociada. Algunas citas se presentan traducidas o adaptadas al español para mantener un solo idioma en la interfaz.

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

El archivo `SUPABASE_SCHEMA.sql` es un punto de partida e incluye juegos, jugadores, equipos y resultados. Antes de conectar el frontend hay que definir cómo entrarán los integrantes del grupo y aplicar políticas RLS. Nunca debe colocarse una clave `secret` o `service_role` en HTML o JavaScript.

## Estructura

- `index.html`: punto de entrada.
- `styles.css`: diseño responsive y dirección visual Art Déco.
- `app.js`: vistas, lógica, cronómetro, citas, títulos y persistencia local.
- `manifest.webmanifest`: configuración PWA.
- `sw.js`: service worker y caché.
- `assets/ocapp-icon.svg`: icono.
- `SUPABASE_SCHEMA.sql`: esquema inicial del backend compartido.
- `.nojekyll`: evita el procesamiento Jekyll de GitHub Pages.
