# LA OCAPP — Configuración de Supabase (0.7.1)

Esta guía conecta una ludoteca compartida entre amigos. Cada persona usa su propia cuenta; todos pertenecen a un grupo común.

## 1. Crear proyecto y preparar la base de datos

1. Abrí [Supabase Dashboard](https://supabase.com/dashboard) y seleccioná el proyecto existente de La Ocapp (`tbytfgkyrqyftgefvbyn`).
2. Abrí **SQL Editor → New query**.
3. Copiá y ejecutá el contenido completo de `SUPABASE_SCHEMA.sql`.
4. El script crea las tablas `groups`, `group_members` y `group_state`, funciones RPC, políticas RLS y la publicación Realtime.

## 2. Habilitar inicio de sesión

1. Abrí **Authentication → Providers → Email** y habilitá Email.
2. Para reducir pasos durante la prueba, podés desactivar **Confirm email**. Si la mantenés activa, cada amigo deberá verificar su dirección antes de iniciar sesión.
3. Abrí **Authentication → URL Configuration**.
4. Configurá **Site URL** con la dirección real de GitHub Pages, por ejemplo `https://TU-USUARIO.github.io/la-ocapp/`.
5. Agregá exactamente la misma URL a **Redirect URLs**.

## 3. Configuración del proyecto incorporada

El Project URL y la Publishable key facilitados para este proyecto ya están incorporados en `app.js`. El proyecto configurado es `https://tbytfgkyrqyftgefvbyn.supabase.co`. No hace falta introducirlos en la interfaz ni editar las constantes.

**Seguridad:** la Publishable key puede exponerse en el navegador. Una Secret key (`sb_secret_…`) o `service_role` nunca debe incluirse en JavaScript público. RLS es la barrera de acceso a los datos; no desactives las políticas incluidas en el SQL.

## 4. Crear la primera ludoteca compartida

1. Abrí La Ocapp desde su dirección HTTPS.
2. Entrá en **Datos y ajustes**.
3. Creá una cuenta con correo y contraseña.
4. Iniciá sesión.
5. Elegí **Crear ludoteca y subir mis datos**.
6. Asignale un nombre al grupo.
7. Copiá el código de invitación generado.

El primer creador sube al grupo el estado local de ese navegador: juegos, jugadores, equipos, partidas y títulos. Por eso, hacelo desde el navegador que tenga la colección que querés conservar. Descargá un respaldo JSON antes de hacerlo.

## 5. Invitar a los demás

Cada amigo debe:

1. Abrir la misma dirección de La Ocapp.
2. Crear una cuenta individual.
3. Iniciar sesión.
4. Entrar en **Datos y ajustes**.
5. Pegar el código de invitación y elegir **Unirme a una ludoteca**.

No hace falta que cada amigo tenga un jugador con el mismo nombre que su cuenta: las cuentas controlan el acceso; los perfiles de jugador son los nombres que aparecen en las partidas.

## 6. Agregar juegos manualmente

No hay integración con BoardGameGeek en esta versión. Abrí **Ludoteca → Añadir juego** y completá los campos disponibles. El enlace de portada es opcional; podés dejarlo vacío y agregarlo más tarde.

## 7. Comprobar la sincronización

1. Iniciá sesión en dos navegadores o dos teléfonos con cuentas distintas.
2. Uní ambos al mismo grupo.
3. En el primer teléfono agregá un juego.
4. Esperá a que aparezca el aviso de guardado/sincronización.
5. Comprobá que el juego aparece en el segundo dispositivo.
6. Repetí con una partida para comprobar también el historial.

Si aparece **CONFLICTO PENDIENTE**, descargá primero la copia local para conservarla y luego recargá el estado compartido. El control de revisión evita sobrescrituras silenciosas cuando dos personas guardan cambios simultáneamente.

## 8. Respaldo y recuperación

Usá **Datos y ajustes → Descargar respaldo** antes de cambios importantes. El primer dispositivo crea el grupo con sus datos locales; quien se une a un grupo recibe el estado común y reemplaza su estado de trabajo activo en ese navegador.


## Acceso desde celulares (versión 0.7.3)

En la cabecera móvil aparece **CUENTA**. También aparece un botón **INICIAR SESIÓN** en Inicio cuando no hay una cuenta activa. Ambos llevan al formulario de acceso, ahora situado al comienzo de Datos y ajustes.

## Instalación PWA

La sección **Instalar La Ocapp** incluye un diagnóstico de HTTPS, manifiesto, iconos y service worker. Si los requisitos técnicos están correctos pero Chrome no ofrece instalación, el navegador todavía no ha habilitado el evento de instalación para ese origen/dispositivo. Chrome controla esa decisión; el sitio no puede forzarla.
