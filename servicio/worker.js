// Recibe los avisos de la app y los manda como notificación (Web Push) al móvil de Sofi.
// Secretos: TOKEN, VAPID_PUBLICA, VAPID_PRIVADA y SUSCRIPCION (la del móvil que recibe los avisos).
const ORIGEN = 'https://ssanchez9.github.io';
const te = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const unir = (...p) => new Uint8Array(p.flatMap(x => [...x]));

async function hkdf(salt, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}

// Cifrado del mensaje para ese móvil (RFC 8291, aes128gcm)
export async function cifrar(sub, texto) {
  const cliente = deB64u(sub.keys.p256dh), auth = deB64u(sub.keys.auth);
  const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const publica = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const otra = await crypto.subtle.importKey('raw', cliente, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: otra }, par.privateKey, 256));
  const ikm = await hkdf(auth, comun, unir(te.encode('WebPush: info\0'), cliente, publica), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const datos = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, unir(te.encode(texto), [2])));
  return unir(salt, [0, 0, 16, 0], [publica.length], publica, datos); // 4096 = tamaño de registro
}

// Firma VAPID (JWT ES256)
async function firma(endpoint, env) {
  const pub = deB64u(env.VAPID_PUBLICA);
  const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVADA, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)) },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const parte = o => b64u(te.encode(JSON.stringify(o)));
  const t = parte({ typ: 'JWT', alg: 'ES256' }) + '.' +
    parte({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: ORIGEN + '/insulviento/' });
  const s = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(t));
  return `vapid t=${t}.${b64u(s)}, k=${env.VAPID_PUBLICA}`;
}

export default {
  async fetch(req, env) {
    const cab = { 'Access-Control-Allow-Origin': ORIGEN, 'Vary': 'Origin' };
    const fin = (status, texto) => new Response(texto, { status, headers: cab });
    if (!env.TOKEN || new URL(req.url).pathname !== '/' + env.TOKEN) return fin(404, 'no');
    if (req.method !== 'POST') return fin(405, 'solo POST');
    let d;
    try { d = JSON.parse(await req.text()); } catch (e) { return fin(400, 'JSON no válido'); }
    const corta = (v, n) => String(v || '').slice(0, n);
    const aviso = { title: corta(d.titulo, 120) || 'Insulviento', body: corta(d.texto, 1500), tag: corta(d.id, 60) || crypto.randomUUID() };
    while (te.encode(JSON.stringify(aviso)).length > 3800) aviso.body = aviso.body.slice(0, -50); // máximo de Apple: 4 KB
    const payload = JSON.stringify(aviso);
    const sub = JSON.parse(env.SUSCRIPCION);
    const r = await fetch(sub.endpoint, {
      method: 'POST', body: await cifrar(sub, payload),
      headers: { Authorization: await firma(sub.endpoint, env), 'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' }
    });
    if (r.ok) return fin(200, 'enviado');
    console.error('push rechazado', r.status, await r.text());
    return fin(502, 'push rechazado ' + r.status);
  }
};
