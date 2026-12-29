// zeev-clients-api v2: coach + trainee report (aerobic/strength/stretch/posture)
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type,X-Coach,X-Token'};
function json(d,st){return new Response(JSON.stringify(d),{status:st||200,headers:Object.assign({'Content-Type':'application/json; charset=utf-8'},CORS)})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
function newToken(){const a=new Uint8Array(24);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')}
function s(v,n){return String(v==null?'':v).slice(0,n||500)}
function num(v){if(v===''||v==null)return null;const x=Number(v);return Number.isFinite(x)?x:null}
function pick(v,l){return l.indexOf(v)>=0?v:''}
async function init(db){
 await db.batch([
  db.prepare("CREATE TABLE IF NOT EXISTS clients (id TEXT PRIMARY KEY,name TEXT,phone TEXT,goal TEXT,age TEXT,height TEXT,startWeight TEXT,plan TEXT,token TEXT UNIQUE,created TEXT)"),
  db.prepare("CREATE TABLE IF NOT EXISTS workouts (id TEXT PRIMARY KEY,client_id TEXT,date TEXT,type TEXT,notes TEXT,source TEXT,cardio TEXT,speed REAL,incline REAL,duration REAL,strength TEXT,stretch TEXT,posture TEXT)"),
  db.prepare("CREATE TABLE IF NOT EXISTS measures (id TEXT PRIMARY KEY,client_id TEXT,date TEXT,weight REAL,bodyfat REAL,waist REAL,chest REAL,hips REAL,arm REAL,thigh REAL,source TEXT)")]);
 try{await db.prepare('ALTER TABLE clients ADD COLUMN slug TEXT').run()}catch(e){}try{await db.prepare('ALTER TABLE clients ADD COLUMN category TEXT').run()}catch(e){}try{await db.prepare('ALTER TABLE workouts ADD COLUMN distance REAL').run()}catch(e){}try{await db.prepare("UPDATE clients SET category='תוכנית אישית' WHERE (category IS NULL OR category='') AND (name LIKE '%חברון%' OR name LIKE '%מיכאל%')").run()}catch(e){} for(const c of [['cardio','TEXT'],['speed','REAL'],['incline','REAL'],['duration','REAL'],['strength','TEXT'],['stretch','TEXT'],['posture','TEXT'],['swimming','TEXT']]){try{await db.prepare('ALTER TABLE workouts ADD COLUMN '+c[0]+' '+c[1]).run()}catch(e){}}
}
function isCoach(req,env){const p=req.headers.get('X-Coach')||'';return !!env.COACH_PASSWORD&&p.length>0&&p===env.COACH_PASSWORD}
function wmap(w){return{id:w.id,date:w.date,type:w.type,notes:w.notes,source:w.source,cardio:w.cardio||'',speed:w.speed,incline:w.incline,duration:w.duration,distance:w.distance,strength:w.strength||'',stretch:w.stretch||'',posture:w.posture||'',swimming:w.swimming||''}}
function mmap(m){return{id:m.id,date:m.date,weight:m.weight,bodyfat:m.bodyfat,waist:m.waist,chest:m.chest,hips:m.hips,arm:m.arm,thigh:m.thigh,source:m.source}}
async function allClients(db){
 const cs=(await db.prepare('SELECT * FROM clients ORDER BY created').all()).results;
 const ws=(await db.prepare('SELECT * FROM workouts ORDER BY date DESC').all()).results;
 const ms=(await db.prepare('SELECT * FROM measures ORDER BY date DESC').all()).results;
 return cs.map(c=>({id:c.id,name:c.name,phone:c.phone,goal:c.goal,age:c.age,height:c.height,startWeight:c.startWeight,plan:c.plan,category:c.category||'',token:c.token,slug:c.slug||'',workouts:ws.filter(w=>w.client_id===c.id).map(wmap),measures:ms.filter(m=>m.client_id===c.id).map(mmap)}));
}
async function meByToken(db,t){if(!t||t.length<8)return null;return db.prepare('SELECT * FROM clients WHERE token=? OR slug=?').bind(t,t).first()}
async function meData(db,c){
 const ws=(await db.prepare('SELECT * FROM workouts WHERE client_id=? ORDER BY date DESC').bind(c.id).all()).results;
 const ms=(await db.prepare('SELECT * FROM measures WHERE client_id=? ORDER BY date DESC').bind(c.id).all()).results;
 return{name:c.name,goal:c.goal,plan:c.plan,category:c.category||'',workouts:ws.map(wmap),measures:ms.map(mmap)};
}
function slugBase(name){const map={'א':'a','ב':'b','ג':'g','ד':'d','ה':'h','ו':'v','ז':'z','ח':'h','ט':'t','י':'y','כ':'k','ך':'k','ל':'l','מ':'m','ם':'m','נ':'n','ן':'n','ס':'s','ע':'a','פ':'p','ף':'p','צ':'ts','ץ':'ts','ק':'k','ר':'r','ש':'sh','ת':'t'};let out='';for(const ch of String(name||'').toLowerCase()){if(map[ch])out+=map[ch];else if(/[a-z0-9]/.test(ch))out+=ch;else out+='-'}out=out.replace(/-+/g,'-').replace(/^-|-$/g,'').slice(0,24).replace(/-$/,'');return out||'client'} function randCode(){const a=new Uint8Array(8);crypto.getRandomValues(a);return Array.from(a,b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('')} const PAGE=`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>הדיווח שלי | ZEEV NISSIM personal trainer</title><link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png?v=20261227"><link rel="shortcut icon" href="/favicon.ico?v=20261227"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261227">
<style>body{font-family:Arial,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:16px}.wrap{max-width:640px;margin:0 auto}.card{background:#1e293b;border-radius:16px;padding:18px;margin:14px 0}h1{font-size:26px}h2{font-size:19px;color:#38bdf8}label{display:block;margin:10px 0 4px;font-size:14px}input{width:100%;padding:11px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#fff;box-sizing:border-box}button{width:100%;padding:13px;border:0;border-radius:12px;background:#0284c7;color:#fff;font-size:16px;font-weight:bold;margin-top:14px;cursor:pointer}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.row{border-top:1px solid #334155;padding:9px 0}.big{font-size:30px;font-weight:bold;color:#4ade80}.muted{color:#94a3b8;font-size:14px}pre{white-space:pre-wrap;font-family:inherit}.choice{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.choice label{flex:1;text-align:center;background:#0f172a;border:1px solid #475569;border-radius:10px;padding:11px 6px;cursor:pointer;margin:0}.choice input{width:auto;margin-inline-end:6px}.sec{border-top:1px solid #334155;padding-top:10px;margin-top:14px}.sec{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:5px 0;margin:0}.sec h2{font-size:15px;margin:0;min-width:104px}.sec .choice{margin:0;gap:6px}.sec label{padding:6px 10px}.note{flex:1;min-width:130px;padding:7px 9px;border-radius:9px;border:1px solid #475569;background:#0f172a;color:#e2e8f0;font:inherit}.card{padding:12px 14px;margin:10px 0}</style></head>
<body><div class="wrap"><img src="https://zeev-sport.vercel.app/logo-red.jpg?v=20261227" alt="ZEEV NISSIM personal trainer" style="width:100%;max-width:320px;display:block;margin:0 auto 8px;border-radius:12px;background:#fff"><h1 id="hello">שלום 👋</h1><div id="app">טוען…</div></div><script>
var token=location.pathname.split('/').filter(Boolean).pop();
function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function api(p,o){o=o||{};o.headers={'Content-Type':'application/json','X-Token':token};return fetch(p,o).then(function(r){return r.json().then(function(d){if(!r.ok)throw new Error(d.error||'שגיאה');return d})})}
function load(){api('/api/me').then(render).catch(function(){document.getElementById('app').innerHTML='<div class="card">הקישור אינו תקין. פנה למאמן לקישור חדש.</div>'})}
function radios(n,opts){return '<div class="choice">'+opts.map(function(o){return '<label><input type="radio" name="'+n+'" value="'+o+'">'+o+'</label>'}).join('')+'</div>'}
function chosen(n){var e=document.querySelector('input[name="'+n+'"]:checked');return e?e.value:''}
function rtext(w){if(w.notes&&w.notes.indexOf('הערה')>=0)return w.notes;if(w.cardio||w.strength||w.stretch||w.posture||w.swimming){var p=[];if(w.strength)p.push('כוח: '+w.strength);if(w.posture)p.push('יציבה: '+w.posture);if(w.stretch)p.push('מתיחות: '+w.stretch);if(w.cardio)p.push('ריצה/הליכה: '+w.cardio);if(w.swimming)p.push('שחייה: '+w.swimming);return p.join(' | ')}return(w.type||'')+(w.notes?' · '+w.notes:'')}
function render(d){
 document.getElementById('hello').textContent='שלום '+d.name+' 👋';
 var now=new Date(),day=(now.getDay()+6)%7,mon=new Date(now);mon.setDate(now.getDate()-day);mon.setHours(0,0,0,0);
 var week=new Set(d.workouts.filter(function(w){return new Date(w.date)>=mon}).map(function(w){return w.date})).size,last=d.measures[0],h='';
 h+='<div class="card"><h2>📈 ההתקדמות השבועית שלי</h2><div class="grid"><div>יחידות אימון השבוע<div class="big">'+week+'</div></div><div>משקל אחרון<div class="big">'+(last&&last.weight!=null?last.weight+' ק"ג':'—')+'</div></div></div></div>';
 h+='<div class="card"><h2>🎯 התוכנית שלי</h2>'+(d.goal?'<div class="muted">מטרה: '+esc(d.goal)+'</div>':'')+'<pre>'+esc(d.plan||'המאמן עוד לא הזין תוכנית.')+'</pre></div>';
 {h+='<div class="card"><h2>✅ דיווח ביצוע</h2>';
 h+='<div class="sec"><h2>🏋️ כוח</h2>'+radios('strength',['בוצע','לא בוצע'])+'<input class="note" id="note-strength" placeholder="הערה (לא חובה)" maxlength="200"></div>';
 h+='<div class="sec"><h2>🧍 יציבה</h2>'+radios('posture',['בוצע','לא בוצע'])+'<input class="note" id="note-posture" placeholder="הערה (לא חובה)" maxlength="200"></div>';
 h+='<div class="sec"><h2>🧘 מתיחות</h2>'+radios('stretch',['בוצע','לא בוצע'])+'<input class="note" id="note-stretch" placeholder="הערה (לא חובה)" maxlength="200"></div>';
 h+='<div class="sec"><h2>🏃 ריצה/הליכה</h2>'+radios('cardio',['בוצע','לא בוצע'])+'<input class="note" id="note-cardio" placeholder="הערה (לא חובה)" maxlength="200"></div>';h+='<div class="sec"><h2>🏊 שחייה</h2>'+radios('swimming',['בוצע','לא בוצע'])+'<input class="note" id="note-swimming" placeholder="הערה (לא חובה)" maxlength="200"></div>';
 h+='<p class="muted">מלאו את הנושאים וההערות, ולחצו שלח דיווח. הדיווח אינו נשלח אוטומטית, כדי שההערות לא יאבדו.</p><button onclick="sendReport()">📤 שלח דיווח</button></div>';}
 h+='<div class="card"><h2>🗓️ הדיווחים שלי</h2>';
 if(!d.workouts.length)h+='<div class="muted">עוד לא דיווחת.</div>';
 d.workouts.slice(0,10).forEach(function(w){h+='<div class="row">'+esc(w.date)+' · '+esc(rtext(w))+'</div>'});
 h+='</div><p class="muted">הקישור הזה אישי וסודי — רק אתה והמאמן רואים את הדיווחים שלך.</p>';
 document.getElementById('app').innerHTML=h;
}
function noteVal(n){var e=document.getElementById('note-'+n);return e?e.value.trim():''}function sendReport(){var sb=document.querySelector('button[onclick="sendReport()"]');if(sb){if(sb.disabled)return;sb.disabled=true;setTimeout(function(){if(sb&&document.body.contains(sb))sb.disabled=false;},3000);}var b={strength:chosen('strength'),posture:chosen('posture'),stretch:chosen('stretch'),cardio:chosen('cardio'),swimming:chosen('swimming'),strengthNote:noteVal('strength'),postureNote:noteVal('posture'),stretchNote:noteVal('stretch'),cardioNote:noteVal('cardio'),swimmingNote:noteVal('swimming')};api('/api/me/workouts',{method:'POST',body:JSON.stringify(b)}).then(function(){alert('הדיווח נשלח למאמן ✅');load()}).catch(function(e){alert(e.message)})}
load();
</script><script src="https://zeev-clients.vercel.app/install.js?v=20261230d" defer></script></body></html>`;
export default{async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
 try{
  await init(env.DB);
  if(path==='/'||path==='/api/health')return json({ok:true,service:'zeev-clients-api'});
  if(path.startsWith('/report/')&&path.endsWith('/manifest.webmanifest')){const start=path.replace(/\/manifest\.webmanifest$/,'');return new Response(JSON.stringify({name:'הדיווח שלי - ZEEV NISSIM personal trainer',short_name:'הדיווח שלי',lang:'he',dir:'rtl',start_url:start,scope:'/',display:'standalone',background_color:'#0f172a',theme_color:'#0f172a',icons:[{src:'/icon-192.png?v=20261227',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icon-512.png?v=20261227',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icon-maskable-512.png?v=20261227',sizes:'512x512',type:'image/png',purpose:'maskable'}]}),{headers:{'Content-Type':'application/manifest+json; charset=utf-8'}})} if(path.startsWith('/t/')||path.startsWith('/report/'))return new Response(PAGE,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  if(path.startsWith('/api/me')){
   const c=await meByToken(env.DB,req.headers.get('X-Token')||'');
   if(!c)return json({error:'קישור לא תקין'},401);
   if(path==='/api/me'&&req.method==='GET')return json(await meData(env.DB,c));
   if(path==='/api/me/workouts'&&req.method==='POST'){
    const b=await req.json();
    const cardio=pick(b.cardio,['בוצע','לא בוצע']),strength=pick(b.strength,['בוצע','לא בוצע']),stretch=pick(b.stretch,['בוצע','לא בוצע']),posture=pick(b.posture,['בוצע','לא בוצע']),swimming=pick(b.swimming,['בוצע','לא בוצע']);
    if(!cardio&&!strength&&!stretch&&!posture&&!swimming)return json({error:'יש למלא לפחות חלק אחד בדיווח'},400);
    const parts=[];
    if(cardio)parts.push('ריצה/הליכה: '+cardio+(num(b.speed)!=null?' מהירות '+num(b.speed):'')+(num(b.distance)!=null?' מרחק '+num(b.distance)+' מטר':'')+(num(b.incline)!=null?' שיפוע '+num(b.incline):'')+(num(b.duration)!=null?' זמן '+num(b.duration)+' דק׳':''));
    if(strength)parts.push('כוח: '+strength);if(stretch)parts.push('מתיחות: '+stretch);if(posture)parts.push('יציבה: '+posture);if(swimming)parts.push('שחייה: '+swimming);
    const tn=(k,label)=>{const v=s(b[k],200).replace(/\|/g,' ').trim();if(v)parts.push('הערה ('+label+'): '+v)};tn('strengthNote','כוח');tn('postureNote','יציבה');tn('stretchNote','מתיחות');tn('cardioNote','ריצה/הליכה');tn('swimmingNote','שחייה');await env.DB.prepare('INSERT INTO workouts (id,client_id,date,type,notes,source,cardio,speed,incline,duration,distance,strength,stretch,posture,swimming) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(uid(),c.id,new Date().toISOString().slice(0,10),'דיווח ביצוע',parts.join(' | '),'trainee',cardio,num(b.speed),num(b.incline),num(b.duration),num(b.distance),strength,stretch,posture,swimming).run();
    return json({ok:true});
   }
   return json({error:'לא נמצא'},404);
  }
  if(path.startsWith('/api/coach')){
   if(!env.COACH_PASSWORD)return json({error:'סיסמת מאמן לא הוגדרה בשרת'},503);
   if(path==='/api/coach/login'&&req.method==='POST'){const b=await req.json().catch(()=>({}));return b.password===env.COACH_PASSWORD?json({ok:true}):json({error:'סיסמה שגויה'},401)}
   if(!isCoach(req,env))return json({error:'נדרשת סיסמת מאמן'},401);
   if(path==='/api/coach/clients'&&req.method==='GET')return json({clients:await allClients(env.DB)});
   if(path==='/api/coach/clients'&&req.method==='PUT'){
    const b=await req.json(),clients=Array.isArray(b.clients)?b.clients:[],del=b.deleted||{};
    const tokenOf={},slugOf={},usedSlugs={};(await env.DB.prepare('SELECT id,token,slug FROM clients').all()).results.forEach(r=>{tokenOf[r.id]=r.token;slugOf[r.id]=r.slug;if(r.slug)usedSlugs[r.slug]=1});
    const stmts=[];
    for(const c of clients){
     if(!c.id||!c.name)continue;
     let slug=c.slug||slugOf[c.id]||'';if(!slug){do{slug=slugBase(c.name)+'-'+randCode()}while(usedSlugs[slug])}usedSlugs[slug]=1;stmts.push(env.DB.prepare('INSERT INTO clients (id,name,phone,goal,age,height,startWeight,plan,category,token,created,slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,goal=excluded.goal,age=excluded.age,height=excluded.height,startWeight=excluded.startWeight,plan=excluded.plan,category=excluded.category,token=excluded.token,slug=excluded.slug').bind(s(c.id,60),s(c.name,120),s(c.phone,40),s(c.goal,300),s(c.age,10),s(c.height,10),s(c.startWeight,10),s(c.plan,8000),pick(c.category,['תוכנית אישית','חדר כושר'])||'',c.token||tokenOf[c.id]||newToken(),new Date().toISOString(),slug));
     for(const w of(c.workouts||[])){if(!w.id||!w.date)continue;stmts.push(env.DB.prepare('INSERT INTO workouts (id,client_id,date,type,notes,source,cardio,speed,incline,duration,distance,strength,stretch,posture,swimming) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,type=excluded.type,notes=excluded.notes,cardio=excluded.cardio,speed=excluded.speed,incline=excluded.incline,duration=excluded.duration,distance=excluded.distance,strength=excluded.strength,stretch=excluded.stretch,posture=excluded.posture').bind(s(w.id,60),s(c.id,60),s(w.date,10),s(w.type,60),s(w.notes,1000),s(w.source,20)||'coach',s(w.cardio,20),num(w.speed),num(w.incline),num(w.duration),num(w.distance),s(w.strength,40),s(w.stretch,20),s(w.posture,20)))}
     for(const m of(c.measures||[])){if(!m.id||!m.date)continue;stmts.push(env.DB.prepare('INSERT INTO measures (id,client_id,date,weight,bodyfat,waist,chest,hips,arm,thigh,source) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,weight=excluded.weight,bodyfat=excluded.bodyfat,waist=excluded.waist,chest=excluded.chest,hips=excluded.hips,arm=excluded.arm,thigh=excluded.thigh').bind(s(m.id,60),s(c.id,60),s(m.date,10),num(m.weight),num(m.bodyfat),num(m.waist),num(m.chest),num(m.hips),num(m.arm),num(m.thigh),s(m.source,20)||'coach'))}
    }
    for(const id of(del.workouts||[]))stmts.push(env.DB.prepare('DELETE FROM workouts WHERE id=?').bind(s(id,60)));
    for(const id of(del.measures||[]))stmts.push(env.DB.prepare('DELETE FROM measures WHERE id=?').bind(s(id,60)));
    for(const id of(del.clients||[])){stmts.push(env.DB.prepare('DELETE FROM workouts WHERE client_id=?').bind(s(id,60)));stmts.push(env.DB.prepare('DELETE FROM measures WHERE client_id=?').bind(s(id,60)));stmts.push(env.DB.prepare('DELETE FROM clients WHERE id=?').bind(s(id,60)))}
    if(stmts.length)await env.DB.batch(stmts);
    return json({clients:await allClients(env.DB)});
   }
   return json({error:'לא נמצא'},404);
  }
  return json({error:'לא נמצא'},404);
 }catch(e){return json({error:'שגיאת שרת',detail:String(e&&e.message||e)},500)}
}};
