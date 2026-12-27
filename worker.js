// zeev-clients-api: coach + trainee self-report API (Cloudflare Worker + D1)
// Privacy: coach endpoints require COACH_PASSWORD secret. Trainee endpoints
// require that trainee's unique secret token and only ever touch their own rows.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,X-Coach,X-Token',
};
function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS),
  });
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function newToken() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}
function s(v, n) { return String(v == null ? '' : v).slice(0, n || 500); }
function num(v) {
  if (v === '' || v == null) return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}
async function init(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS clients (id TEXT PRIMARY KEY, name TEXT, phone TEXT, goal TEXT, age TEXT, height TEXT, startWeight TEXT, plan TEXT, token TEXT UNIQUE, created TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS workouts (id TEXT PRIMARY KEY, client_id TEXT, date TEXT, type TEXT, notes TEXT, source TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS measures (id TEXT PRIMARY KEY, client_id TEXT, date TEXT, weight REAL, bodyfat REAL, waist REAL, chest REAL, hips REAL, arm REAL, thigh REAL, source TEXT)"),
  ]);
}
function isCoach(req, env) {
  const p = req.headers.get('X-Coach') || '';
  return !!env.COACH_PASSWORD && p.length > 0 && p === env.COACH_PASSWORD;
}
async function allClients(db) {
  const cs = (await db.prepare('SELECT * FROM clients ORDER BY created').all()).results;
  const ws = (await db.prepare('SELECT * FROM workouts ORDER BY date DESC').all()).results;
  const ms = (await db.prepare('SELECT * FROM measures ORDER BY date DESC').all()).results;
  return cs.map((c) => ({
    id: c.id, name: c.name, phone: c.phone, goal: c.goal, age: c.age,
    height: c.height, startWeight: c.startWeight, plan: c.plan, token: c.token,
    workouts: ws.filter((w) => w.client_id === c.id).map((w) => ({ id: w.id, date: w.date, type: w.type, notes: w.notes, source: w.source })),
    measures: ms.filter((m) => m.client_id === c.id).map((m) => ({ id: m.id, date: m.date, weight: m.weight, bodyfat: m.bodyfat, waist: m.waist, chest: m.chest, hips: m.hips, arm: m.arm, thigh: m.thigh, source: m.source })),
  }));
}
async function meByToken(db, token) {
  if (!token || token.length < 20) return null;
  return db.prepare('SELECT * FROM clients WHERE token = ?').bind(token).first();
}
async function meData(db, c) {
  const ws = (await db.prepare('SELECT * FROM workouts WHERE client_id = ? ORDER BY date DESC').bind(c.id).all()).results;
  const ms = (await db.prepare('SELECT * FROM measures WHERE client_id = ? ORDER BY date DESC').bind(c.id).all()).results;
  return {
    name: c.name, goal: c.goal, plan: c.plan, startWeight: c.startWeight,
    workouts: ws.map((w) => ({ id: w.id, date: w.date, type: w.type, notes: w.notes })),
    measures: ms.map((m) => ({ id: m.id, date: m.date, weight: m.weight, bodyfat: m.bodyfat, waist: m.waist, chest: m.chest, hips: m.hips, arm: m.arm, thigh: m.thigh })),
  };
}
const TRAINEE_PAGE = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>הדיווח שלי | ZEEV NISSIM personal trainer</title><link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png?v=20261227"><link rel="shortcut icon" href="/favicon.ico?v=20261227"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261227">
<style>body{font-family:Arial,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:16px}
.wrap{max-width:640px;margin:0 auto}.card{background:#1e293b;border-radius:16px;padding:18px;margin:14px 0}
h1{font-size:26px}h2{font-size:19px;color:#38bdf8}label{display:block;margin:10px 0 4px;font-size:14px}
input,select,textarea{width:100%;padding:11px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#fff;box-sizing:border-box}
button{width:100%;padding:13px;border:0;border-radius:12px;background:#0284c7;color:#fff;font-size:16px;font-weight:bold;margin-top:14px;cursor:pointer}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.row{border-top:1px solid #334155;padding:9px 0;font-size:15px}
.big{font-size:30px;font-weight:bold;color:#4ade80}.muted{color:#94a3b8;font-size:14px}pre{white-space:pre-wrap;font-family:inherit}</style></head>
<body><div class="wrap"><img src="https://zeev-sport.vercel.app/logo-red.jpg?v=20261227" alt="ZEEV NISSIM personal trainer" style="width:100%;max-width:320px;display:block;margin:0 auto 8px;border-radius:12px;background:#fff"><h1 id="hello">שלום 👋</h1><div id="app">טוען…</div></div>
<script>
var token=location.pathname.split('/').filter(Boolean).pop();
function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function api(path,opts){opts=opts||{};opts.headers={'Content-Type':'application/json','X-Token':token};return fetch(path,opts).then(function(r){return r.json().then(function(d){if(!r.ok)throw new Error(d.error||'שגיאה');return d})})}
function today(){return new Date().toISOString().slice(0,10)}
function load(){api('/api/me').then(render).catch(function(e){document.getElementById('app').innerHTML='<div class="card">הקישור אינו תקין. פנה למאמן לקישור חדש.</div>'})}
function render(d){
 document.getElementById('hello').textContent='שלום '+d.name+' 👋';
 var now=new Date(),day=(now.getDay()+6)%7,mon=new Date(now);mon.setDate(now.getDate()-day);mon.setHours(0,0,0,0);
 var week=d.workouts.filter(function(w){return new Date(w.date)>=mon}).length;
 var last=d.measures[0],prev=d.measures[1];
 var change=(last&&prev&&last.weight!=null&&prev.weight!=null)?((last.weight-prev.weight).toFixed(1)+' ק"ג מהמדידה הקודמת'):'—';
 var h='';
 h+='<div class="card"><h2>📈 ההתקדמות השבועית שלי</h2><div class="grid"><div>אימונים השבוע<div class="big">'+week+'</div></div><div>משקל אחרון<div class="big">'+(last&&last.weight!=null?last.weight+' ק"ג':'—')+'</div><div class="muted">'+change+'</div></div></div></div>';
 h+='<div class="card"><h2>🎯 התוכנית שלי</h2>'+(d.goal?'<div class="muted">מטרה: '+esc(d.goal)+'</div>':'')+'<pre>'+esc(d.plan||'המאמן עוד לא הזין תוכנית.')+'</pre></div>';
 h+='<div class="card"><h2>🏋️ דיווח אימון</h2><label>תאריך</label><input type="date" id="wdate" value="'+today()+'"><label>סוג אימון</label><select id="wtype"><option>כוח</option><option>אירובי</option><option>הליכה/ריצה</option><option>גמישות/יוגה</option><option>אחר</option></select><label>הערות</label><textarea id="wnotes" rows="2" placeholder="איך היה האימון?"></textarea><button onclick="sendWorkout()">שלח דיווח אימון ✅</button></div>';
 h+='<div class="card"><h2>📏 דיווח מדידה</h2><label>תאריך</label><input type="date" id="mdate" value="'+today()+'"><div class="grid">';
 [['weight','משקל (ק"ג)'],['bodyfat','אחוז שומן %'],['waist','היקף מותן (ס"מ)'],['chest','היקף חזה (ס"מ)'],['hips','היקף ירכיים (ס"מ)'],['arm','היקף זרוע (ס"מ)'],['thigh','היקף ירך (ס"מ)']].forEach(function(f){h+='<div><label>'+f[1]+'</label><input type="number" step="0.1" id="m_'+f[0]+'"></div>'});
 h+='</div><button onclick="sendMeasure()">שלח מדידה ✅</button></div>';
 h+='<div class="card"><h2>🗓️ הדיווחים שלי</h2>';
 if(!d.workouts.length&&!d.measures.length)h+='<div class="muted">עוד לא דיווחת. הדיווח הראשון שלך יופיע כאן.</div>';
 d.workouts.slice(0,10).forEach(function(w){h+='<div class="row">🏋️ '+esc(w.date)+' · '+esc(w.type)+(w.notes?' · '+esc(w.notes):'')+'</div>'});
 d.measures.slice(0,10).forEach(function(m){h+='<div class="row">📏 '+esc(m.date)+(m.weight!=null?' · '+m.weight+' ק"ג':'')+(m.bodyfat!=null?' · '+m.bodyfat+'% שומן':'')+(m.waist!=null?' · מותן '+m.waist:'')+'</div>'});
 h+='</div><p class="muted">הקישור הזה אישי וסודי — רק אתה והמאמן רואים את הדיווחים שלך.</p>';
 document.getElementById('app').innerHTML=h;
}
function sendWorkout(){api('/api/me/workouts',{method:'POST',body:JSON.stringify({date:document.getElementById('wdate').value,type:document.getElementById('wtype').value,notes:document.getElementById('wnotes').value})}).then(function(){alert('האימון דווח למאמן ✅');load()}).catch(function(e){alert(e.message)})}
function sendMeasure(){var b={date:document.getElementById('mdate').value};['weight','bodyfat','waist','chest','hips','arm','thigh'].forEach(function(k){b[k]=document.getElementById('m_'+k).value});api('/api/me/measures',{method:'POST',body:JSON.stringify(b)}).then(function(){alert('המדידה דווחה למאמן ✅');load()}).catch(function(e){alert(e.message)})}
load();
</script></body></html>`;
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      await init(env.DB);
      if (path === '/' || path === '/api/health') return json({ ok: true, service: 'zeev-clients-api' });
      if (path.startsWith('/t/')) {
        return new Response(TRAINEE_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      }
      // ---- Trainee (own data only, by secret token) ----
      if (path.startsWith('/api/me')) {
        const c = await meByToken(env.DB, req.headers.get('X-Token') || '');
        if (!c) return json({ error: 'קישור לא תקין' }, 401);
        if (path === '/api/me' && req.method === 'GET') return json(await meData(env.DB, c));
        if (path === '/api/me/workouts' && req.method === 'POST') {
          const b = await req.json();
          if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return json({ error: 'תאריך לא תקין' }, 400);
          await env.DB.prepare('INSERT INTO workouts (id,client_id,date,type,notes,source) VALUES (?,?,?,?,?,?)')
            .bind(uid(), c.id, b.date, s(b.type, 60) || 'אימון', s(b.notes, 1000), 'trainee').run();
          return json({ ok: true });
        }
        if (path === '/api/me/measures' && req.method === 'POST') {
          const b = await req.json();
          if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return json({ error: 'תאריך לא תקין' }, 400);
          await env.DB.prepare('INSERT INTO measures (id,client_id,date,weight,bodyfat,waist,chest,hips,arm,thigh,source) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
            .bind(uid(), c.id, b.date, num(b.weight), num(b.bodyfat), num(b.waist), num(b.chest), num(b.hips), num(b.arm), num(b.thigh), 'trainee').run();
          return json({ ok: true });
        }
        return json({ error: 'לא נמצא' }, 404);
      }
      // ---- Coach (password only) ----
      if (path.startsWith('/api/coach')) {
        if (!env.COACH_PASSWORD) return json({ error: 'סיסמת מאמן לא הוגדרה בשרת' }, 503);
        if (path === '/api/coach/login' && req.method === 'POST') {
          const b = await req.json().catch(() => ({}));
          return b.password === env.COACH_PASSWORD ? json({ ok: true }) : json({ error: 'סיסמה שגויה' }, 401);
        }
        if (!isCoach(req, env)) return json({ error: 'נדרשת סיסמת מאמן' }, 401);
        if (path === '/api/coach/clients' && req.method === 'GET') return json({ clients: await allClients(env.DB) });
        if (path === '/api/coach/clients' && req.method === 'PUT') {
          const b = await req.json();
          const clients = Array.isArray(b.clients) ? b.clients : [];
          const del = b.deleted || {};
          const existing = (await env.DB.prepare('SELECT id, token FROM clients').all()).results;
          const tokenOf = {};
          existing.forEach((r) => { tokenOf[r.id] = r.token; });
          const stmts = [];
          for (const c of clients) {
            if (!c.id || !c.name) continue;
            const token = c.token || tokenOf[c.id] || newToken();
            stmts.push(env.DB.prepare('INSERT INTO clients (id,name,phone,goal,age,height,startWeight,plan,token,created) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,goal=excluded.goal,age=excluded.age,height=excluded.height,startWeight=excluded.startWeight,plan=excluded.plan,token=excluded.token')
              .bind(s(c.id, 60), s(c.name, 120), s(c.phone, 40), s(c.goal, 300), s(c.age, 10), s(c.height, 10), s(c.startWeight, 10), s(c.plan, 8000), token, new Date().toISOString()));
            for (const w of (c.workouts || [])) {
              if (!w.id || !w.date) continue;
              stmts.push(env.DB.prepare('INSERT INTO workouts (id,client_id,date,type,notes,source) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,type=excluded.type,notes=excluded.notes')
                .bind(s(w.id, 60), s(c.id, 60), s(w.date, 10), s(w.type, 60), s(w.notes, 1000), s(w.source, 20) || 'coach'));
            }
            for (const m of (c.measures || [])) {
              if (!m.id || !m.date) continue;
              stmts.push(env.DB.prepare('INSERT INTO measures (id,client_id,date,weight,bodyfat,waist,chest,hips,arm,thigh,source) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,weight=excluded.weight,bodyfat=excluded.bodyfat,waist=excluded.waist,chest=excluded.chest,hips=excluded.hips,arm=excluded.arm,thigh=excluded.thigh')
                .bind(s(m.id, 60), s(c.id, 60), s(m.date, 10), num(m.weight), num(m.bodyfat), num(m.waist), num(m.chest), num(m.hips), num(m.arm), num(m.thigh), s(m.source, 20) || 'coach'));
            }
          }
          for (const id of (del.workouts || [])) stmts.push(env.DB.prepare('DELETE FROM workouts WHERE id = ?').bind(s(id, 60)));
          for (const id of (del.measures || [])) stmts.push(env.DB.prepare('DELETE FROM measures WHERE id = ?').bind(s(id, 60)));
          for (const id of (del.clients || [])) {
            stmts.push(env.DB.prepare('DELETE FROM workouts WHERE client_id = ?').bind(s(id, 60)));
            stmts.push(env.DB.prepare('DELETE FROM measures WHERE client_id = ?').bind(s(id, 60)));
            stmts.push(env.DB.prepare('DELETE FROM clients WHERE id = ?').bind(s(id, 60)));
          }
          if (stmts.length) await env.DB.batch(stmts);
          return json({ clients: await allClients(env.DB) });
        }
        return json({ error: 'לא נמצא' }, 404);
      }
      return json({ error: 'לא נמצא' }, 404);
    } catch (e) {
      return json({ error: 'שגיאת שרת', detail: String(e && e.message || e) }, 500);
    }
  },
};
