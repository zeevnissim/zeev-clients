import base from './report-worker.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Coach' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

async function ensure(env) {
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS plan_files (client_id TEXT PRIMARY KEY, name TEXT, mime TEXT, size INTEGER, updated TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS plan_chunks (client_id TEXT, idx INTEGER, data TEXT, PRIMARY KEY (client_id, idx))')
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

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname;
    try {
      if (path.startsWith('/api/coach/clients/') && path.endsWith('/plan-file/meta') && req.method === 'GET') {
        if (req.headers.get('X-Coach') !== env.COACH_PASSWORD) return json({ error: 'unauthorized' }, 401);
        await ensure(env);
        const id = decodeURIComponent(path.split('/')[4]);
        return json(await meta(env, id) || {});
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
        if (data && data.client) { delete data.client.age; delete data.client.level; }
        return json(data);
      } catch (e) { return res; }
    }
    if ((path.startsWith('/report/') || path.startsWith('/t/')) && res.ok &&
        (res.headers.get('Content-Type') || '').includes('text/html')) {
      let html = await res.text();
      html = html.replace('</body>', TRAINEE_SCRIPT + '</body>');
      const headers = new Headers(res.headers);
      headers.delete('Content-Length');
      return new Response(html, { status: res.status, headers });
    }
    return res;
  }
};
