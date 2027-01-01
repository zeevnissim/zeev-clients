import base from './plan-worker.js';
const PROFILE=['email','level','target','birthdate','renewal','notes','status','planId','adherence'];
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,PUT,POST,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type,x-coach-password'};
const json=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{'Content-Type':'application/json; charset=utf-8',...CORS}});
const str=(v,n=500)=>v==null?'':String(v).slice(0,n);
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:null};
function ageFrom(b){if(!b)return null;const d=new Date(b+'T00:00:00');if(isNaN(d))return null;const t=new Date();let a=t.getFullYear()-d.getFullYear();const m=t.getMonth()-d.getMonth();if(m<0||(m===0&&t.getDate()<d.getDate()))a--;return a>=0&&a<130?a:null}
function slugBase(n){return str(n,80).trim().toLowerCase().replace(/[^a-z0-9\u0590-\u05FF]+/g,'-').replace(/^-+|-+$/g,'')||'client'}
const code=()=>Math.random().toString(36).slice(2,8);
async function ensure(env){
 await env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS app_state(key TEXT PRIMARY KEY,value TEXT,updated TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS clients (id TEXT PRIMARY KEY,name TEXT,phone TEXT,goal TEXT,age TEXT,height TEXT,startWeight TEXT,plan TEXT,token TEXT UNIQUE,created TEXT,slug TEXT,category TEXT,profile TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS workouts (id TEXT PRIMARY KEY,client_id TEXT,date TEXT,type TEXT,notes TEXT,source TEXT,cardio TEXT,speed REAL,incline REAL,duration REAL,distance REAL,strength TEXT,stretch TEXT,posture TEXT,swimming TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS measures (id TEXT PRIMARY KEY,client_id TEXT,date TEXT,weight REAL,bodyfat REAL,waist REAL,chest REAL,hips REAL,arm REAL,thigh REAL,source TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS plan_files (client_id TEXT PRIMARY KEY,name TEXT,mime TEXT,size INTEGER,updated TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS plan_chunks (client_id TEXT,idx INTEGER,data TEXT,PRIMARY KEY(client_id,idx))"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT,client_id TEXT,sender TEXT,text TEXT,created TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS gym_programs (client_id TEXT PRIMARY KEY,data TEXT,updated TEXT)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS steps (client_id TEXT,date TEXT,steps INTEGER,source TEXT,PRIMARY KEY(client_id,date))")
 ]);
 const cols=await env.DB.prepare("PRAGMA table_info(clients)").all();
 if(!cols.results.some(c=>c.name==='profile'))await env.DB.prepare("ALTER TABLE clients ADD COLUMN profile TEXT").run();
 if(!cols.results.some(c=>c.name==='slug'))await env.DB.prepare("ALTER TABLE clients ADD COLUMN slug TEXT").run();
 const migrations=[
  ['workouts','source','TEXT'],['workouts','cardio','TEXT'],['workouts','speed','REAL'],['workouts','incline','REAL'],['workouts','duration','REAL'],['workouts','distance','REAL'],['workouts','strength','TEXT'],['workouts','stretch','TEXT'],['workouts','posture','TEXT'],['workouts','swimming','TEXT'],
  ['measures','bodyfat','REAL'],['measures','waist','REAL'],['measures','chest','REAL'],['measures','hips','REAL'],['measures','arm','REAL'],['measures','thigh','REAL'],['measures','source','TEXT']
 ];
 for(const [table,column,type] of migrations){
  try{const info=await env.DB.prepare('PRAGMA table_info('+table+')').all();if(!info.results.some(c=>c.name.toLowerCase()===column.toLowerCase()))await env.DB.prepare('ALTER TABLE '+table+' ADD COLUMN '+column+' '+type).run()}catch(e){}
 }
}
async function allClients(env){
 const [cs,ws,ms]=await Promise.all([
  env.DB.prepare('SELECT * FROM clients ORDER BY created').all(),
  env.DB.prepare('SELECT * FROM workouts ORDER BY date').all(),
  env.DB.prepare('SELECT * FROM measures ORDER BY date').all()]);
 return cs.results.map(c=>{let p={};try{p=JSON.parse(c.profile||'{}')}catch(e){}
  const birthdate=p.birthdate||'';const age=ageFrom(birthdate);
  return {...c,...p,birthdate,age:age==null?c.age:age,profile:p,
   workouts:ws.results.filter(w=>String(w.client_id)===String(c.id)),
   measures:ms.results.filter(m=>String(m.client_id)===String(c.id))}});
}
async function putClients(req,env){
 const body=await req.json().catch(()=>null);
 if(!body||!Array.isArray(body.clients))return json({error:'בקשה לא תקינה'},400);
 const existing=await allClients(env);const byId=new Map(existing.map(c=>[String(c.id),c]));
 const slugOwner=new Map(existing.filter(c=>c.slug).map(c=>[c.slug,String(c.id)]));
 const tokenOwner=new Map(existing.filter(c=>c.token).map(c=>[c.token,String(c.id)]));
 const stmts=[];const deleted=Array.isArray(body.deleted)?body.deleted.map(String):[];
 for(const raw of body.clients.slice(0,500)){
  if(!raw||raw.id==null||!str(raw.name).trim())continue;
  const id=String(raw.id);const old=byId.get(id)||{};
  const pick=(k,oldv)=>raw[k]===undefined?oldv:raw[k];
  const profile={...(old.profile||{})};
  for(const k of PROFILE){const v=raw[k]!==undefined?raw[k]:(raw.profile?raw.profile[k]:undefined);if(v!==undefined)profile[k]=typeof v==='string'?str(v,2000):v}
  let plan=pick('plan',old.plan||'');
  if(typeof plan==='string'&&plan.startsWith('data:')&&plan.length>8000)plan=old.plan||'';
  plan=str(plan,8000);
  let slug=str(pick('slug',old.slug||''),120)||(slugBase(raw.name)+'-'+code());
  if(slugOwner.has(slug)&&slugOwner.get(slug)!==id)slug=slug+'-'+code();
  slugOwner.set(slug,id);
  let token=str(pick('token',old.token||''),120)||code()+code();
  if(tokenOwner.has(token)&&tokenOwner.get(token)!==id)token=code()+code();
  tokenOwner.set(token,id);
  const age=ageFrom(profile.birthdate);
  stmts.push(env.DB.prepare(`INSERT INTO clients(id,name,phone,goal,age,height,startWeight,plan,category,token,created,slug,profile) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,goal=excluded.goal,age=excluded.age,height=excluded.height,startWeight=excluded.startWeight,plan=excluded.plan,category=excluded.category,token=excluded.token,slug=excluded.slug,profile=excluded.profile`)
   .bind(id,str(raw.name,200),str(pick('phone',old.phone),50),str(pick('goal',old.goal),500),age==null?(pick('age',old.age)==null?null:str(pick('age',old.age),10)):String(age),num(pick('height',old.height)),num(pick('startWeight',old.startWeight)),plan,str(pick('category',old.category),100),token,str(pick('created',old.created)||new Date().toISOString(),50),slug,JSON.stringify(profile).slice(0,8000)));
  if(Array.isArray(raw.workouts)){
   stmts.push(env.DB.prepare('DELETE FROM workouts WHERE client_id=?').bind(id));
   for(const w of raw.workouts.slice(0,2000)){
    if(!w)continue;
    stmts.push(env.DB.prepare('INSERT OR REPLACE INTO workouts(id,client_id,date,type,notes,source,cardio,speed,incline,duration,distance,strength,stretch,posture,swimming) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
     .bind(str(w.id||(id+'-'+(w.date||'')+'-'+code()),120),id,str(w.date,30),str(w.type,200),str(w.notes,2000),str(w.source,40),str(w.cardio,200),num(w.speed),num(w.incline),num(w.duration),num(w.distance),str(w.strength,200),str(w.stretch,200),str(w.posture,200),str(w.swimming,200)));
   }
  }
  if(Array.isArray(raw.measures)){
   stmts.push(env.DB.prepare('DELETE FROM measures WHERE client_id=?').bind(id));
   for(const m of raw.measures.slice(0,2000)){
    if(!m)continue;
    stmts.push(env.DB.prepare('INSERT OR REPLACE INTO measures(id,client_id,date,weight,bodyfat,waist,chest,hips,arm,thigh,source) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
     .bind(str(m.id||(id+'-m-'+(m.date||'')+'-'+code()),120),id,str(m.date,30),num(m.weight),num(m.bodyfat!==undefined?m.bodyfat:(m.bodyFat!==undefined?m.bodyFat:m.fat)),num(m.waist),num(m.chest),num(m.hips),num(m.arm),num(m.thigh),str(m.source,40)));
   }
  }
 }
 for(const id of deleted.slice(0,500)){
  for(const table of ['plan_chunks','plan_files','messages','gym_programs','steps','workouts','measures']){
   stmts.push(env.DB.prepare('DELETE FROM '+table+' WHERE client_id=?').bind(id));
  }
  stmts.push(env.DB.prepare('DELETE FROM clients WHERE id=?').bind(id));
 }
 for(let i=0;i<stmts.length;i+=40)await env.DB.batch(stmts.slice(i,i+40));
 return json({ok:true,clients:await allClients(env)});
}
import { handlePasskey } from './passkey-worker.js';
export default{async fetch(req,env,ctx){
 const u=new URL(req.url);
 const isClients=u.pathname==='/api/coach/clients';
 
 const isState=u.pathname==='/api/coach/state';
 if(u.pathname.startsWith('/api/passkey/'))return handlePasskey(req,env,u); if(!isClients&&!isState)return base.fetch(req,env,ctx);
 if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
 try{
  if(!env.COACH_PASSWORD||(req.headers.get('x-coach-password')||req.headers.get('x-coach'))!==env.COACH_PASSWORD)return json({error:'נדרשת סיסמת מאמן'},401);
  await ensure(env);
  if(isClients&&req.method==='GET')return json({ok:true,clients:await allClients(env)});
  if(isClients&&req.method==='PUT')return await putClients(req,env);
  if(isState&&req.method==='GET'){
   const r=await env.DB.prepare("SELECT value,updated FROM app_state WHERE key='coach'").first();
   return json({ok:true,state:r?JSON.parse(r.value||'{}'):{},updated:r?r.updated:null});}
  if(isState&&req.method==='PUT'){
   const body=await req.json().catch(()=>null);const value=JSON.stringify(body&&body.state||{});
   if(value.length>1500000)return json({error:'הנתונים גדולים מדי לשמירה'},413);
   const updated=new Date().toISOString();
   await env.DB.prepare("INSERT INTO app_state(key,value,updated) VALUES('coach',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated=excluded.updated").bind(value,updated).run();
   return json({ok:true,updated});}
  return json({error:'לא נמצא'},404);
 }catch(e){console.error('fixes-worker',e&&e.stack||e);return json({error:'שגיאת שרת',detail:str(e&&e.message,200)},500)}
}};
