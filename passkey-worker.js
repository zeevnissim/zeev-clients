// כניסת מאמן בטביעת אצבע / Passkey (WebAuthn) — סיסמה נשארת כגיבוי
// רישום מחייב את סיסמת המאמן הנוכחית. לאחר אימות Passkey מוצלח מוחזרת
// סיסמת המאמן ללקוח, כדי שכל נקודות ה-API הקיימות ימשיכו לעבוד כרגיל.
const ALLOWED_ORIGINS = ['https://zeev-clients.vercel.app'];
function b64uEncode(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uDecode(str) {
  str = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function jsonRes(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
async function getState(env, key) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY, value TEXT)').run();
  const row = await env.DB.prepare('SELECT value FROM app_state WHERE key=?').bind(key).first();
  return row ? JSON.parse(row.value) : null;
}
async function setState(env, key, value) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY, value TEXT)').run();
  await env.DB.prepare('INSERT INTO app_state(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(key, JSON.stringify(value)).run();
}
async function newChallenge(env, type) {
  const challenge = b64uEncode(crypto.getRandomValues(new Uint8Array(32)));
  await setState(env, 'passkey_challenge', { challenge, type, exp: Date.now() + 5 * 60 * 1000 });
  return challenge;
}
async function takeChallenge(env, type) {
  const saved = await getState(env, 'passkey_challenge');
  await setState(env, 'passkey_challenge', null);
  if (!saved || saved.type !== type || Date.now() > saved.exp) return null;
  return saved.challenge;
}
function originInfo(req) {
  const origin = req.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.includes(origin)) return null;
  return { origin, rpId: new URL(origin).hostname };
}
function checkClientData(bytes, type, challenge, origin) {
  const data = JSON.parse(new TextDecoder().decode(bytes));
  return data.type === type && data.challenge === challenge && data.origin === origin;
}
function cborDecode(bytes, offset) {
  const first = bytes[offset];
  const major = first >> 5;
  let ai = first & 31;
  let pos = offset + 1;
  let len;
  if (ai < 24) len = ai;
  else if (ai === 24) { len = bytes[pos]; pos += 1; }
  else if (ai === 25) { len = (bytes[pos] << 8) | bytes[pos + 1]; pos += 2; }
  else if (ai === 26) { len = bytes[pos] * 16777216 + (bytes[pos + 1] << 16) + (bytes[pos + 2] << 8) + bytes[pos + 3]; pos += 4; }
  else throw new Error('cbor');
  if (major === 0) return [len, pos];
  if (major === 1) return [-1 - len, pos];
  if (major === 2) return [bytes.slice(pos, pos + len), pos + len];
  if (major === 3) return [new TextDecoder().decode(bytes.slice(pos, pos + len)), pos + len];
  if (major === 4) {
    const arr = [];
    for (let i = 0; i < len; i++) { const r = cborDecode(bytes, pos); arr.push(r[0]); pos = r[1]; }
    return [arr, pos];
  }
  if (major === 5) {
    const map = new Map();
    for (let i = 0; i < len; i++) {
      const k = cborDecode(bytes, pos); pos = k[1];
      const v = cborDecode(bytes, pos); pos = v[1];
      map.set(k[0], v[0]);
    }
    return [map, pos];
  }
  if (major === 7) return [len, pos];
  throw new Error('cbor');
}
function derToRaw(der) {
  let pos = 2;
  if (der[1] & 0x80) pos = 2 + (der[1] & 0x7f);
  const readInt = () => {
    const len = der[pos + 1];
    let v = der.slice(pos + 2, pos + 2 + len);
    pos += 2 + len;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const out = new Uint8Array(32);
    out.set(v, 32 - v.length);
    return out;
  };
  const r = readInt();
  const s = readInt();
  const raw = new Uint8Array(64);
  raw.set(r, 0); raw.set(s, 32);
  return raw;
}
export async function handlePasskey(req, env, url) {
  const p = url.pathname;
  if (!p.startsWith('/api/passkey/')) return null;
  const info = originInfo(req);
  if (!info) return jsonRes({ error: 'origin not allowed' }, 403);
  const isCoach = !!env.COACH_PASSWORD && (req.headers.get('x-coach-password') || req.headers.get('x-coach')) === env.COACH_PASSWORD;
  try {
    if (p === '/api/passkey/register/options' && req.method === 'POST') {
      if (!isCoach) return jsonRes({ error: 'סיסמה שגויה' }, 401);
      const creds = (await getState(env, 'passkey_creds')) || [];
      return jsonRes({
        challenge: await newChallenge(env, 'create'),
        rp: { id: info.rpId, name: 'זאב ניסים - מאמן כושר אישי' },
        user: { id: b64uEncode(new TextEncoder().encode('coach')), name: 'coach', displayName: 'מאמן' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
        attestation: 'none',
        timeout: 60000,
        excludeCredentials: creds.map(c => ({ type: 'public-key', id: c.id }))
      });
    }
    if (p === '/api/passkey/register/verify' && req.method === 'POST') {
      if (!isCoach) return jsonRes({ error: 'סיסמה שגויה' }, 401);
      const body = await req.json();
      const challenge = await takeChallenge(env, 'create');
      const clientData = b64uDecode(body.response.clientDataJSON);
      if (!challenge || !checkClientData(clientData, 'webauthn.create', challenge, info.origin)) return jsonRes({ error: 'אימות נכשל' }, 400);
      const att = cborDecode(b64uDecode(body.response.attestationObject), 0)[0];
      const authData = att.get('authData');
      const flags = authData[32];
      if (!(flags & 1) || !(flags & 4) || !(flags & 64)) return jsonRes({ error: 'נדרשת טביעת אצבע / אימות משתמש' }, 400);
      const credIdLen = (authData[53] << 8) | authData[54];
      const credId = b64uEncode(authData.slice(55, 55 + credIdLen));
      const cose = cborDecode(authData, 55 + credIdLen)[0];
      if (cose.get(3) !== -7) return jsonRes({ error: 'סוג מפתח לא נתמך' }, 400);
      const cred = { id: credId, x: b64uEncode(cose.get(-2)), y: b64uEncode(cose.get(-3)), created: new Date().toISOString() };
      const creds = ((await getState(env, 'passkey_creds')) || []).filter(c => c.id !== credId);
      creds.push(cred);
      await setState(env, 'passkey_creds', creds);
      return jsonRes({ ok: true });
    }
    if (p === '/api/passkey/login/options' && req.method === 'POST') {
      const creds = (await getState(env, 'passkey_creds')) || [];
      if (!creds.length) return jsonRes({ error: 'עדיין לא הופעל Passkey. הזן סיסמה ולחץ על הפעלת Passkey במכשיר זה.' }, 404);
      return jsonRes({
        challenge: await newChallenge(env, 'get'),
        rpId: info.rpId,
        allowCredentials: creds.map(c => ({ type: 'public-key', id: c.id })),
        userVerification: 'required',
        timeout: 60000
      });
    }
    if (p === '/api/passkey/login/verify' && req.method === 'POST') {
      const body = await req.json();
      const creds = (await getState(env, 'passkey_creds')) || [];
      const cred = creds.find(c => c.id === body.id);
      if (!cred) return jsonRes({ error: 'Passkey לא מוכר' }, 401);
      const challenge = await takeChallenge(env, 'get');
      const clientData = b64uDecode(body.response.clientDataJSON);
      if (!challenge || !checkClientData(clientData, 'webauthn.get', challenge, info.origin)) return jsonRes({ error: 'אימות נכשל' }, 400);
      const authData = b64uDecode(body.response.authenticatorData);
      const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(info.rpId)));
      for (let i = 0; i < 32; i++) if (authData[i] !== rpHash[i]) return jsonRes({ error: 'אימות נכשל' }, 400);
      const flags = authData[32];
      if (!(flags & 1) || !(flags & 4)) return jsonRes({ error: 'נדרשת טביעת אצבע / אימות משתמש' }, 400);
      const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientData));
      const signed = new Uint8Array(authData.length + clientHash.length);
      signed.set(authData, 0); signed.set(clientHash, authData.length);
      const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: cred.x, y: cred.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(b64uDecode(body.response.signature)), signed);
      if (!ok) return jsonRes({ error: 'אימות נכשל' }, 401);
      return jsonRes({ ok: true, password: env.COACH_PASSWORD });
    }
    return jsonRes({ error: 'not found' }, 404);
  } catch (e) {
    return jsonRes({ error: 'שגיאת Passkey: ' + (e && e.message ? e.message : e) }, 500);
  }
}
