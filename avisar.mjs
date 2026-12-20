// Manda el aviso diario a los móviles suscritos (lo ejecuta GitHub Actions cada mañana).
// Secretos: VAPID_PUBLICA, VAPID_PRIVADA (de vapid.txt) y SUSCRIPCIONES (lo que llega por WhatsApp).
// SUSCRIPCIONES puede llevar una o varias suscripciones: una por línea, o un array JSON.
import webpush from 'web-push';

const { VAPID_PUBLICA, VAPID_PRIVADA, SUSCRIPCIONES = '', FORZAR } = process.env;
if (!VAPID_PUBLICA || !VAPID_PRIVADA) throw new Error('Faltan los secretos VAPID_PUBLICA / VAPID_PRIVADA');

// Día del calendario en hora de España: 1–31 diciembre = 1–31, 1–6 enero = 32–37
const [mes, diaMes] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', month: 'numeric', day: 'numeric' })
  .formatToParts(new Date()).filter(p => p.type !== 'literal').map(p => +p.value);
const dia = mes === 12 ? diaMes : mes === 1 && diaMes <= 6 ? 31 + diaMes : 0;
if (!dia && FORZAR !== 'true') { console.log('Hoy no hay casilla. Nada que avisar.'); process.exit(0); }

const ESPECIALES = {
  24: '🎅 Nochebuena. Hoy el insulto viene con turrón.',
  25: '🎁 Feliz Navidad. Tu regalo es una verdad incómoda.',
  31: '🥂 Nochevieja. Último insulto del año, disfrútalo.',
  32: '🎆 Año nuevo, mismos defectos. Ábrelo.',
  37: '👑 Reyes. Último día. Has sido mala, te toca carbón… o no.'
};
const FRASES = [
  'Ya puedes abrir tu insulto de hoy. No llores.',
  'Tu dosis diaria de verdades te está esperando.',
  'Hay una casilla nueva. Tranquila, duele poco.',
  'Buenos días. ¿Preparada para que te pongan en tu sitio?',
  'Abre la casilla antes de que se enfríe el insulto.',
  'Hoy toca. Y no, no te vas a librar.',
  'Una casilla más. Una humillación más. Venga.'
];
const payload = JSON.stringify({
  title: 'Insulviento 🎄' + (dia ? ` · día ${dia}` : ''),
  body: ESPECIALES[dia] || FRASES[dia % FRASES.length],
  url: './'
});

// Leer las suscripciones (se ignora cualquier texto antes de la primera llave, p. ej. «[prueba] »)
const texto = SUSCRIPCIONES.trim();
let subs = [];
if (texto.startsWith('[{')) subs = JSON.parse(texto);
else subs = texto.split(/\r?\n/).filter(l => l.includes('{')).map(l => JSON.parse(l.slice(l.indexOf('{'))));
if (!subs.length) throw new Error('El secreto SUSCRIPCIONES está vacío');

webpush.setVapidDetails('https://ssanchez9.github.io/insulviento/', VAPID_PUBLICA, VAPID_PRIVADA);
let fallos = 0;
for (const [i, sub] of subs.entries()) {
  try {
    await webpush.sendNotification(sub, payload, { TTL: 12 * 3600, urgency: 'high' });
    console.log(`Suscripción ${i + 1}: enviado ✔`);
  } catch (e) {
    fallos++;
    const caducada = e.statusCode === 404 || e.statusCode === 410;
    console.error(`Suscripción ${i + 1}: ${caducada ? 'caducada (hay que volver a activar los avisos en el móvil)' : 'error'} · ${e.statusCode || ''} ${e.body || e.message}`);
  }
}
if (fallos) process.exit(1); // GitHub te manda un correo si la tarea falla
