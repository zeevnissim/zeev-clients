import base from './report-worker.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Coach' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

async function ensure(env) {
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS plan_files (client_id TEXT PRIMARY KEY, name TEXT, mime TEXT, size INTEGER, updated TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS plan_chunks (client_id TEXT, idx INTEGER, data TEXT, PRIMARY KEY (client_id, idx))'), env.DB.prepare('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, sender TEXT, text TEXT, created TEXT)'),    env.DB.prepare('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, sender TEXT, text TEXT, created TEXT)'), env.DB.prepare('CREATE TABLE IF NOT EXISTS gym_programs (client_id TEXT PRIMARY KEY, data TEXT, updated TEXT)')
  ]);
}
async function clientByToken(env, token) {
  if (!token) return null;
  return await env.DB.prepare('SELECT id FROM clients WHERE token=? OR slug=?').bind(token, token).first();
}
async function meta(env, id) {
  return await env.DB.prepare('SELECT name,mime,size,updated FROM plan_files WHERE client_id=?').bind(id).first();
}
async function fileResponse(env, id) {
  const m = await meta(env, id);
  if (!m) return json({ error: 'אין קובץ תוכנית' }, 404);
  const rows = (await env.DB.prepare('SELECT data FROM plan_chunks WHERE client_id=? ORDER BY idx').bind(id).all()).results;
  const b64 = rows.map(r => r.data).join('');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { ...CORS, 'Content-Type': m.mime || 'application/octet-stream',
    'Content-Disposition': "inline; filename*=UTF-8''" + encodeURIComponent(m.name || 'plan'), 'Cache-Control': 'private, no-store' } });
}
const TRAINEE_SCRIPT = `<script>(function(){
  function stripLevel(){document.querySelectorAll('p,div,span,li').forEach(function(el){var t=(el.textContent||'').trim();if(/^רמה\s*[:：]/.test(t)&&t.length<40)el.remove();});}
  stripLevel();
  var token=decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()||'');
  fetch('/api/me/plan-file/meta?token='+encodeURIComponent(token)).then(function(r){return r.ok?r.json():null;}).then(function(m){
    if(!m||!m.name)return;
    var url='/api/me/plan-file?token='+encodeURIComponent(token);
    var box=document.createElement('div');box.style.cssText='margin-top:14px;text-align:center';
    var title=document.createElement('div');title.textContent='📎 תוכנית האימון שלי (קובץ)';title.style.cssText='font-weight:800;color:#b91c1c;margin-bottom:8px';box.appendChild(title);
    if((m.mime||'').indexOf('image/')===0){var img=document.createElement('img');img.src=url;img.alt='תוכנית האימון שלי';img.style.cssText='max-width:100%;border-radius:12px;border:1px solid #e5e7eb';box.appendChild(img);}else if((m.mime||'').indexOf('pdf')>-1){var fr=document.createElement('iframe');fr.src=url;fr.title='תוכנית האימון שלי';fr.style.cssText='width:100%;height:520px;border:1px solid #e5e7eb;border-radius:12px;background:#fff';box.appendChild(fr);}
    var a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent='פתח / הורד: '+m.name;
    a.style.cssText='display:inline-block;margin-top:10px;background:#b91c1c;color:#fff;padding:10px 18px;border-radius:10px;font-weight:700;text-decoration:none';box.appendChild(a);
    box.id='planFileBox';var tries=0;function place(){var target=null;document.querySelectorAll('h1,h2,h3').forEach(function(h){if(!target&&(h.textContent||'').indexOf('התוכנית שלי')>-1)target=h.closest('.sec,.card')||h.parentElement;});
    if(target){var walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);var node;while(node=walker.nextNode()){if(node.nodeValue.indexOf('המאמן עוד לא הזין תוכנית')>-1)node.nodeValue='';}target.appendChild(box);return true;}return false;}
    if(!place()){var iv=setInterval(function(){if(place()||++tries>40)clearInterval(iv);},250);}
  }).catch(function(){});
})();</` + `script>`;

const GYM_SCRIPT = `<script>(function(){ var mtok=decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()||''); var msec=document.createElement('div');msec.className='sec';msec.innerHTML='<h2>💬 הודעות למאמן</h2><div id="msgList"></div><textarea id="msgText" placeholder="כתוב הודעה למאמן…" style="width:100%;min-height:70px"></textarea><p><button id="msgSend" style="background:#dc2626;color:#fff;font-weight:800">שלח הודעה למאמן</button></p><p id="msgStatus"></p>';document.body.appendChild(msec);function loadMsgs(){fetch('/api/me/messages?token='+encodeURIComponent(mtok)).then(function(r){return r.json()}).then(function(j){document.getElementById('msgList').innerHTML=(j.messages||[]).map(function(m){return '<div style="background:#1e293b;border-radius:10px;padding:10px;margin:8px 0"><b>'+(m.sender==='coach'?'המאמן':'אני')+':</b> '+String(m.text).replace(/</g,'&lt;')+'</div>'}).join('')||'<p>אין הודעות עדיין</p>'}).catch(function(){})}loadMsgs();document.getElementById('msgSend').onclick=function(){var t=document.getElementById('msgText').value.trim();if(!t)return;fetch('/api/me/messages?token='+encodeURIComponent(mtok),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:t})}).then(function(r){if(!r.ok)throw 0;document.getElementById('msgText').value='';document.getElementById('msgStatus').textContent='ההודעה נשלחה למאמן ✅';loadMsgs()}).catch(function(){document.getElementById('msgStatus').textContent='השליחה נכשלה'})}; var token=decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()||''); function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});} fetch('/api/me/gym?token='+encodeURIComponent(token)).then(function(r){return r.ok?r.json():null;}).then(function(d){ if(!d||!d.items||!d.items.length)return; var items=d.items; var groups={};items.forEach(function(it){(groups[it.muscle]=groups[it.muscle]||[]).push(it);}); var info=document.createElement('div');info.id='gymInfographic'; info.style.cssText='margin-top:14px;background:#0f172a;color:#fff;border-radius:16px;padding:16px;text-align:right'; var html='<div style="text-align:center"><img src="https://zeev-sport.vercel.app/logo-red.jpg" alt="PERSONAL TRAINER" style="width:92px;height:92px;object-fit:cover;border-radius:50%"><div style="font-weight:800;letter-spacing:2px">PERSONAL TRAINER</div><h3 style="margin:8px 0">🏋️ תוכנית חדר הכושר שלי</h3></div>'; Object.keys(groups).forEach(function(m){html+='<h4 style="color:#f87171;margin:12px 0 6px">'+esc(m)+'</h4>';groups[m].forEach(function(it){html+='<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid #334155;padding:7px 0"><span>'+esc(it.exercise)+'</span><b>'+esc(it.sets)+' סטים × '+esc(it.reps)+' חזרות'+(it.weight!=null&&it.weight!==''?' · '+esc(it.weight)+' ק״ג':'')+'</b></div>';});}); info.innerHTML=html; var list=document.createElement('div');list.id='gymChecklist';list.className='sec'; var lh='<h2>🏋️ התרגילים שלי — בוצע / לא בוצע</h2>'; items.forEach(function(it,i){lh+='<div style="border-top:1px solid #e5e7eb;padding:10px 0"><b>'+esc(it.exercise)+'</b> <span class="muted">'+esc(it.muscle)+' · '+esc(it.sets)+' סטים × '+esc(it.reps)+' חזרות'+(it.weight!=null&&it.weight!==''?' · '+esc(it.weight)+' ק״ג':'')+'</span><div style="display:flex;gap:14px;margin-top:6px"><label><input type="radio" name="gym-'+i+'" value="1"> בוצע</label><label><input type="radio" name="gym-'+i+'" value="0"> לא בוצע</label></div></div>';}); lh+='<button type="button" id="gymSend">שלח ביצוע למאמן</button><p id="gymMsg" class="muted"></p>'; list.innerHTML=lh; var tries=0;function place(){var target=null;document.querySelectorAll('h1,h2,h3').forEach(function(h){if(!target&&(h.textContent||'').indexOf('התוכנית שלי')>-1)target=h.closest('.sec,.card')||h.parentElement;});if(target){var walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);var node;while(node=walker.nextNode()){if(node.nodeValue.indexOf('המאמן עוד לא הזין תוכנית')>-1)node.nodeValue='';}target.appendChild(info);target.after(list);return true;}return false;} if(!place()){var iv=setInterval(function(){if(place()||++tries>40)clearInterval(iv);},250);} document.addEventListener('click',function(e){if(e.target.id!=='gymSend')return;var out=items.map(function(it,i){var sel=document.querySelector('input[name="gym-'+i+'"]:checked');return{muscle:it.muscle,exercise:it.exercise,sets:it.sets,reps:it.reps,weight:it.weight,done:sel?sel.value==='1':null};});if(out.some(function(x){return x.done===null;})){document.getElementById('gymMsg').textContent='סמן בוצע / לא בוצע לכל תרגיל';return;}fetch('/api/me/gym-report?token='+encodeURIComponent(token),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:out})}).then(function(r){return r.json();}).then(function(x){document.getElementById('gymMsg').textContent=x.ok?'נשלח למאמן ✅':'שגיאת שליחה';}).catch(function(){document.getElementById('gymMsg').textContent='שגיאת שליחה';});}); }).catch(function(){}); })();</`+`script>`; export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname; if(path==='/api/me/messages'){await ensure(env);await env.DB.prepare('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, sender TEXT, text TEXT, created TEXT)').run();const c=await clientByToken(env,url.searchParams.get('token'));if(!c)return json({error:'unauthorized'},401);if(req.method==='POST'){const b=await req.json().catch(()=>({}));const t=String(b.text||'').trim().slice(0,1000);if(!t)return json({error:'empty'},400);await env.DB.prepare('INSERT INTO messages (client_id,sender,text,created) VALUES (?,?,?,?)').bind(c.id,'client',t,new Date().toISOString()).run();return json({ok:true});}const rows=(await env.DB.prepare('SELECT sender,text,created FROM messages WHERE client_id=? ORDER BY id DESC LIMIT 50').bind(c.id).all()).results;return json({messages:rows.reverse()});}
    try {
      if (path.startsWith('/api/coach/clients/') && path.endsWith('/messages')||(path.startsWith('/api/coach/clients/')&&path.endsWith('/gym'))) { if (req.headers.get('X-Coach') !== env.COACH_PASSWORD) return json({ error: 'unauthorized' }, 401); await ensure(env); const id = decodeURIComponent(path.split('/')[4]); if(path.endsWith('/messages')){if(req.method==='POST'){const b=await req.json().catch(()=>({}));const t=String(b.text||'').trim().slice(0,1000);if(!t)return json({error:'empty'},400);await env.DB.prepare('INSERT INTO messages (client_id,sender,text,created) VALUES (?,?,?,?)').bind(id,'coach',t,new Date().toISOString()).run();return json({ok:true});}const rows=(await env.DB.prepare('SELECT sender,text,created FROM messages WHERE client_id=? ORDER BY id DESC LIMIT 50').bind(id).all()).results;return json({messages:rows.reverse()});} if(req.method==='GET'){const row = await env.DB.prepare('SELECT data FROM gym_programs WHERE client_id=?').bind(id).first(); return json({ items: row ? JSON.parse(row.data || '[]') : [] }); } if (req.method === 'POST') { const b = await req.json().catch(() => ({})); const items = Array.isArray(b.items) ? b.items.slice(0, 60).map(it => ({ muscle: String(it.muscle || '').slice(0, 40), exercise: String(it.exercise || '').slice(0, 80), sets: Math.max(1, Math.min(20, Number(it.sets) || 3)), reps: Math.max(1, Math.min(200, Number(it.reps) || 12)), weight: it.weight == null || it.weight === '' ? null : Number(it.weight) })).filter(it => it.muscle && it.exercise) : []; await env.DB.prepare('INSERT INTO gym_programs VALUES (?,?,?) ON CONFLICT(client_id) DO UPDATE SET data=excluded.data, updated=excluded.updated').bind(id, JSON.stringify(items), new Date().toISOString()).run(); return json({ ok: true, items }); } }       if (path === '/api/me/gym' && req.method === 'GET') { await ensure(env); const c = await clientByToken(env, url.searchParams.get('token')); if (!c) return json({ error: 'not found' }, 404); const row = await env.DB.prepare('SELECT data FROM gym_programs WHERE client_id=?').bind(c.id).first(); return json({ items: row ? JSON.parse(row.data || '[]') : [] }); }       if (path === '/api/me/gym-report' && req.method === 'POST') { await ensure(env); const c = await clientByToken(env, url.searchParams.get('token')); if (!c) return json({ error: 'not found' }, 404); const b = await req.json().catch(() => ({})); const items = Array.isArray(b.items) ? b.items.slice(0, 60) : []; const done = items.filter(it => it.done).length; const notes = 'חדר כושר: ' + items.map(it => String(it.exercise || '').slice(0, 80) + ' (' + String(it.muscle || '') + ') ' + (it.sets || '') + '×' + (it.reps || '') + (it.weight != null && it.weight !== '' ? ' ' + it.weight + ' ק״ג' : '') + ' — ' + (it.done ? 'בוצע ✅' : 'לא בוצע ❌')).join('; '); const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); await env.DB.prepare('INSERT INTO workouts (id,client_id,date,type,notes,source,cardio,speed,incline,duration,distance,strength,stretch,posture) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), c.id, today, 'חדר כושר', notes.slice(0, 2000), 'trainee', null, null, null, null, null, done + '/' + items.length + ' בוצעו', null, null).run(); return json({ ok: true }); }       if (path.startsWith('/api/coach/clients/') && path.endsWith('/plan-file/meta') && req.method === 'GET') {
        if (req.headers.get('X-Coach') !== env.COACH_PASSWORD) return json({ error: 'unauthorized' }, 401);
        await ensure(env);
        const id = decodeURIComponent(path.split('/')[4]);
        if(path.endsWith('/messages')){if(req.method==='POST'){const b=await req.json().catch(()=>({}));const t=String(b.text||'').trim().slice(0,1000);if(!t)return json({error:'empty'},400);await env.DB.prepare('INSERT INTO messages (client_id,sender,text,created) VALUES (?,?,?,?)').bind(id,'coach',t,new Date().toISOString()).run();return json({ok:true});}const rows=(await env.DB.prepare('SELECT sender,text,created FROM messages WHERE client_id=? ORDER BY id DESC LIMIT 50').bind(id).all()).results;return json({messages:rows.reverse()});} if(req.method==='GET'){const row = await env.DB.prepare('SELECT data FROM gym_programs WHERE client_id=?').bind(id).first(); return json({ items: row ? JSON.parse(row.data || '[]') : [] }); } if (req.method === 'POST') { const b = await req.json().catch(() => ({})); const items = Array.isArray(b.items) ? b.items.slice(0, 60).map(it => ({ muscle: String(it.muscle || '').slice(0, 40), exercise: String(it.exercise || '').slice(0, 80), sets: Math.max(1, Math.min(20, Number(it.sets) || 3)), reps: Math.max(1, Math.min(200, Number(it.reps) || 12)), weight: it.weight == null || it.weight === '' ? null : Number(it.weight) })).filter(it => it.muscle && it.exercise) : []; await env.DB.prepare('INSERT INTO gym_programs VALUES (?,?,?) ON CONFLICT(client_id) DO UPDATE SET data=excluded.data, updated=excluded.updated').bind(id, JSON.stringify(items), new Date().toISOString()).run(); return json({ ok: true, items }); } } if (path === '/api/me/gym' && req.method === 'GET') { await ensure(env); const c = await clientByToken(env, url.searchParams.get('token')); if (!c) return json({ error: 'not found' }, 404); const row = await env.DB.prepare('SELECT data FROM gym_programs WHERE client_id=?').bind(c.id).first(); return json({ items: row ? JSON.parse(row.data || '[]') : [] }); } if (path === '/api/me/gym-report' && req.method === 'POST') { await ensure(env); const c = await clientByToken(env, url.searchParams.get('token')); if (!c) return json({ error: 'not found' }, 404); const b = await req.json().catch(() => ({})); const items = Array.isArray(b.items) ? b.items.slice(0, 60) : []; const done = items.filter(it => it.done).length; const notes = 'חדר כושר: ' + items.map(it => String(it.exercise || '').slice(0, 80) + ' (' + String(it.muscle || '') + ') ' + (it.sets || '') + '×' + (it.reps || '') + (it.weight != null && it.weight !== '' ? ' ' + it.weight + ' ק״ג' : '') + ' — ' + (it.done ? 'בוצע ✅' : 'לא בוצע ❌')).join('; '); const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); await env.DB.prepare('INSERT INTO workouts (id,client_id,date,type,notes,source,cardio,speed,incline,duration,distance,strength,stretch,posture) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), c.id, today, 'חדר כושר', notes.slice(0, 2000), 'trainee', null, null, null, null, null, done + '/' + items.length + ' בוצעו', null, null).run(); return json({ ok: true }); } if (path.startsWith('/api/coach/clients/') && path.endsWith('/plan-file/meta') && req.method === 'GET') { if (req.headers.get('X-Coach') !== env.COACH_PASSWORD) return json({ error: 'unauthorized' }, 401); await ensure(env); const id = decodeURIComponent(path.split('/')[4]); return json(await meta(env, id) || {});
      }
      if (path.startsWith('/api/coach/clients/') && path.endsWith('/plan-file')) {
        if (req.headers.get('X-Coach') !== env.COACH_PASSWORD) return json({ error: 'unauthorized' }, 401);
        await ensure(env);
        const id = decodeURIComponent(path.split('/')[4]);
        const client = await env.DB.prepare('SELECT id FROM clients WHERE id=?').bind(id).first();
        if (!client) return json({ error: 'מתאמן לא נמצא' }, 404);
        if (req.method === 'GET') return fileResponse(env, id);
        if (req.method === 'DELETE') {
          await env.DB.batch([env.DB.prepare('DELETE FROM plan_files WHERE client_id=?').bind(id),
            env.DB.prepare('DELETE FROM plan_chunks WHERE client_id=?').bind(id)]);
          return json({ ok: true });
        }
        if (req.method === 'POST') {
          const b = await req.json();
          const name = String(b.name || 'plan').slice(0, 160);
          const mime = String(b.mime || 'application/octet-stream');
          const data = String(b.data || '');
          if (!/^(image\/|application\/pdf|application\/msword|application\/vnd\.openxmlformats|text\/plain)/.test(mime))
            return json({ error: 'סוג קובץ לא נתמך. אפשר תמונה, PDF, Word או טקסט.' }, 400);
          if (!data || data.length > 11000000) return json({ error: 'הקובץ גדול מדי (עד כ-8MB)' }, 400);
          const stmts = [env.DB.prepare('DELETE FROM plan_files WHERE client_id=?').bind(id),
            env.DB.prepare('DELETE FROM plan_chunks WHERE client_id=?').bind(id),
            env.DB.prepare('INSERT INTO plan_files VALUES (?,?,?,?,?)').bind(id, name, mime, Math.floor(data.length * 3 / 4), new Date().toISOString())];
          for (let i = 0, idx = 0; i < data.length; i += 180000, idx++)
            stmts.push(env.DB.prepare('INSERT INTO plan_chunks VALUES (?,?,?)').bind(id, idx, data.slice(i, i + 180000)));
          await env.DB.batch(stmts);
          return json({ ok: true, name, mime });
        }
      }
      if (path === '/api/me/plan-file/meta' || path === '/api/me/plan-file') {
        await ensure(env);
        const client = await clientByToken(env, url.searchParams.get('token'));
        if (!client) return json({ error: 'unauthorized' }, 401);
        if (path.endsWith('/meta')) return json(await meta(env, client.id) || {});
        return fileResponse(env, client.id);
      }
    } catch (e) { return json({ error: String(e && e.message || e) }, 500); }

    const res = await base.fetch(req, env, ctx);
    if (path === '/api/me' && res.ok) {
      try {
        const data = await res.clone().json();
        if (data && data.client) { delete data.client.age; delete data.client.level; delete data.client.category; }
        return json(data);
      } catch (e) { return res; }
    }
    if ((path.startsWith('/report/') || path.startsWith('/t/')) && res.ok &&
        (res.headers.get('Content-Type') || '').includes('text/html')) {
      let html = await res.text();
      html = html.replace('</body>', TRAINEE_SCRIPT + GYM_SCRIPT + '</body>');
      const headers = new Headers(res.headers);
      headers.delete('Content-Length');
      return new Response(html, { status: res.status, headers });
    }
    return res;
  }
};
