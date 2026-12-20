# 🎄 Insulviento

Una casilla al día, del 1 de diciembre al 6 de enero.

Las frases van **cifradas** (AES-256-GCM) dentro de `index.html`. La clave no está en el repositorio: hace falta para leerlas.

## Abrirlo
- Con el enlace que lleva la clave: `https://ssanchez9.github.io/insulviento/#clave=LA-CLAVE`
- O abrir el enlace normal y escribir la clave una vez. El móvil la recuerda.

## Instalarlo en el iPhone
Abrir el enlace en **Safari** → botón Compartir → «Añadir a pantalla de inicio» → Añadir.
La primera vez que se abra desde la pantalla de inicio puede pedir la clave.

## Días con reto
Algunos días, antes de ver la frase hay que cumplir un reto. Cuando quien lo hizo da el visto bueno,
manda una palabra clave; al escribirla se desbloquea la frase (va cifrada también con esa palabra).

## Avisos y respuestas
Cuando abre una casilla, lee un reto, lo supera o contesta con «Esto no se queda así», llega una notificación de Insulviento
al móvil de quien lo hizo. La manda un Cloudflare Worker (`servicio/worker.js`); si falla el envío de una casilla o un reto, la app lo reintenta.
Sus secretos están en `servicio/secretos.json` (no se sube): `TOKEN`, las claves VAPID y `SUSCRIPCION` (el móvil que recibe los avisos).
Para publicarlo, desde `servicio/`: `npx wrangler deploy` y `npx wrangler secret bulk secretos.json`.
La dirección del servicio con su token (`aviso.txt`) y el número para los botones de WhatsApp (`telefono.txt`) van cifrados con la clave y no se suben a GitHub.

## Aviso diario en el móvil
Con la app instalada en la pantalla de inicio sale el botón «🔔 Avísame cada día». Al aceptar, el mismo botón la manda por WhatsApp.
Hay que copiarla al secreto `SUSCRIPCIONES` del repositorio en GitHub (Settings → Secrets and variables → Actions), junto con
`VAPID_PUBLICA` y `VAPID_PRIVADA` (están en `vapid.txt`, que no se sube). La tarea `.github/workflows/aviso-diario.yml`
manda el aviso cada mañana del 1 de diciembre al 6 de enero; se puede probar a mano con «Run workflow» en la pestaña Actions.
Varias suscripciones (por ejemplo la tuya para probar): una por línea en `SUSCRIPCIONES`.

## Cambiar frases o retos (solo en el ordenador de quien lo hizo)
1. Editar `frases.txt` (una frase por línea), `retos.txt` (`día | texto`) o `codigos.txt` (`día = palabra`). Ninguno se sube a GitHub.
2. Ejecutar `node cifrar.mjs`, que usa la clave de `clave.txt` (tampoco se sube).
3. Subir la versión en `sw.js` y en `VERSION` de `index.html` (`adviento-vN` → `adviento-vN+1`, las dos iguales) y subir los cambios. La app se recarga sola al volver a abrirla.
