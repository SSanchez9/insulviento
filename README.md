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
Cuando abre una casilla, o contesta con «Esto no se queda así», llega una notificación a la app **ntfy**.
El canal (`aviso.txt`) y el número para los botones de WhatsApp (`telefono.txt`) van cifrados con la clave y no se suben a GitHub.

## Cambiar frases o retos (solo en el ordenador de quien lo hizo)
1. Editar `frases.txt` (una frase por línea), `retos.txt` (`día | texto`) o `codigos.txt` (`día = palabra`). Ninguno se sube a GitHub.
2. Ejecutar `node cifrar.mjs`, que usa la clave de `clave.txt` (tampoco se sube).
3. Subir la versión en `sw.js` y en `VERSION` de `index.html` (`adviento-vN` → `adviento-vN+1`, las dos iguales) y subir los cambios. La app se recarga sola al volver a abrirla.
