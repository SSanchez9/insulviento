// Cifra las frases y los retos y los mete en index.html.
// Uso:  node cifrar.mjs
// frases.txt, retos.txt, codigos.txt, clave.txt, aviso.txt y telefono.txt NO se suben a GitHub (están en .gitignore).
//
// - Las frases normales se cifran con la clave general (clave.txt).
// - Los días con reto, la frase se cifra con la clave general + la palabra de ese día (codigos.txt):
//   sin la palabra no se puede leer, aunque se tenga la clave general.
// - La lista de retos (qué días y qué texto) va cifrada con la clave general.
import fs from 'node:fs';
import crypto from 'node:crypto';

const ITER = 250000;
const PALABRAS = ['turron','polvoron','zambomba','villancico','reno','trineo','belen','muerdago',
  'mazapan','roscon','pandereta','estrella','abeto','campana','regalo','nieve','chimenea',
  'calcetin','cometa','pastorcillo','angelito','guirnalda','bufanda','mantecado'];

// Igual que en index.html: minúsculas, sin tildes ni espacios
const normalizar = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '');
const lineas = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')) : [];
// "7 dic" -> 7 · "1 ene" -> 32
function dia(txt){
  const m = txt.trim().toLowerCase().match(/^(\d{1,2})\s*(dic|ene)/);
  if (!m) throw new Error(`Fecha no válida: "${txt}" (usa por ejemplo "7 dic" o "1 ene")`);
  const n = +m[1];
  return m[2] === 'dic' ? n : 31 + n;
}

// 1) Clave general
if (!fs.existsSync('clave.txt')) {
  const p = () => PALABRAS[crypto.randomInt(PALABRAS.length)];
  fs.writeFileSync('clave.txt', `${p()}-${p()}-${p()}-${crypto.randomInt(10, 100)}\n`);
  console.log('Clave nueva creada en clave.txt');
}
const clave = fs.readFileSync('clave.txt', 'utf8').trim().toLowerCase(); // igual que hace index.html

// 2) Frases, retos y palabras
const frases = lineas('frases.txt');
const retos = {}, codigos = {};
for (const l of lineas('retos.txt')) { const [d, ...t] = l.split('|'); retos[dia(d)] = t.join('|').trim() }
for (const l of lineas('codigos.txt')) { const [d, c] = l.split('='); codigos[dia(d)] = normalizar(c || '') }
for (const d of Object.keys(retos)) if (!codigos[d]) throw new Error(`El reto del día ${d} no tiene palabra en codigos.txt`);
for (const d of Object.keys(codigos)) if (!retos[d]) throw new Error(`La palabra del día ${d} no tiene reto en retos.txt`);
for (const d of Object.keys(retos)) if (!frases[d - 1]) throw new Error(`El día ${d} tiene reto pero no frase`);

// 3) Cifrado AES-GCM con claves derivadas por PBKDF2-SHA256
const salt = crypto.randomBytes(16);
const derivar = pass => crypto.pbkdf2Sync(pass, salt, ITER, 32, 'sha256');
function cifrar(key, texto){
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const datos = Buffer.concat([c.update(texto, 'utf8'), c.final(), c.getAuthTag()]);
  return iv.toString('base64') + '.' + datos.toString('base64');
}
const key = derivar(clave);
const f = frases.map((texto, i) => cifrar(retos[i + 1] ? derivar(clave + '|' + codigos[i + 1]) : key, texto));
const r = cifrar(key, JSON.stringify(retos));
// Dirección del servicio de avisos (servicio/worker.js), con su token (opcional, aviso.txt)
const aviso = fs.existsSync('aviso.txt') ? fs.readFileSync('aviso.txt', 'utf8').trim() : '';
const a = aviso ? cifrar(key, aviso) : undefined;
// Tu número para que los botones de WhatsApp vayan directos a tu chat (opcional, telefono.txt)
const telefono = fs.existsSync('telefono.txt') ? fs.readFileSync('telefono.txt', 'utf8').replace(/\D/g, '') : '';
const t = telefono ? cifrar(key, telefono) : undefined;
const bloque = `const CIFRADO = ${JSON.stringify({ salt: salt.toString('base64'), iter: ITER, f, r, a, t })};`;

// 4) Sustituir en index.html entre los marcadores
const html = fs.readFileSync('index.html', 'utf8');
const re = /\/\*CIFRADO\*\/[\s\S]*?\/\*FIN\*\//;
if (!re.test(html)) throw new Error('No encuentro los marcadores /*CIFRADO*/ … /*FIN*/ en index.html');
fs.writeFileSync('index.html', html.replace(re, () => `/*CIFRADO*/${bloque}/*FIN*/`));
console.log(`${frases.length} frases cifradas (${Object.keys(retos).length} con reto) en index.html${aviso ? ' · avisos activados' : ''}${telefono ? ' · WhatsApp directo' : ''}`);
