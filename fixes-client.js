(function(){
'use strict';
var cache=new Map(),pw='',pendingExtra={},stateLoaded=false,stateTimer=null;
var origFetch=window.fetch.bind(window);
function ageFrom(b){if(!b)return '';var d=new Date(b+'T00:00:00');if(isNaN(d))return '';var t=new Date(),a=t.getFullYear()-d.getFullYear(),m=t.getMonth()-d.getMonth();if(m<0||(m===0&&t.getDate()<d.getDate()))a--;return a>=0&&a<130?a:''}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function toast(m){if(typeof window.showToast==='function')window.showToast(m);else if(typeof window.toast==='function')window.toast(m);else alert(m)}
function remember(list){(list||[]).forEach(function(c){if(c&&c.id!=null)cache.set(String(c.id),JSON.parse(JSON.stringify(c)))})}
function strip(c){var o=JSON.parse(JSON.stringify(c));if(typeof o.plan==='string'&&o.plan.startsWith('data:')&&o.plan.length>8000)delete o.plan;return o}
window.fetch=async function(input,init){
 var url=typeof input==='string'?input:(input&&input.url)||'';
 var method=((init&&init.method)||(input&&input.method)||'GET').toUpperCase();
 try{var h=new Headers((init&&init.headers)||(input&&input.headers)||{});if(h.get('x-coach-password'))pw=h.get('x-coach-password')}catch(e){}
 if(method==='PUT'&&url.indexOf('/api/coach/clients')>-1&&init&&typeof init.body==='string'){
  try{var body=JSON.parse(init.body);var changed=[];
   (body.clients||[]).forEach(function(c){var o=strip(c);var ex=pendingExtra[o.name]||(window.__fixBirth&&window.__fixBirth.name===o.name?{birthdate:window.__fixBirth.birthdate}:null);if(ex){Object.assign(o,ex);delete pendingExtra[o.name]}o.age=ageFrom(o.birthdate)||o.age;var old=cache.get(String(o.id));if(!old||JSON.stringify(strip(old))!==JSON.stringify(o))changed.push(o)});
   body.clients=changed;init=Object.assign({},init,{body:JSON.stringify(body)});
  }catch(e){console.warn('fixes payload',e)}
 }
 var res=await origFetch(input,init);
 if(url.indexOf('/api/coach/clients')>-1&&(method==='GET'||method==='PUT')){
  try{var d=await res.clone().json();if(d&&d.clients){remember(d.clients);setTimeout(enhance,50);if(!stateLoaded)loadExtras()}}catch(e){}
 }
 return res;
};
function extras(){var s=window.state||{};return{plans:s.plans||[],tabataTemplates:s.tabataTemplates||[],imagePlans:(s.imagePlans||[]).filter(function(x){return !x.src||x.src.length<400000}),imageReports:(s.imageReports||[]).filter(function(x){return !x.src||x.src.length<400000}),activity:s.activity||[],theme:s.theme||''}}
async function loadExtras(){if(stateLoaded||!pw)return;stateLoaded=true;
 try{var r=await origFetch('/api/coach/state',{headers:{'x-coach-password':pw}});var d=await r.json();var s=d&&d.state;
  if(s&&(s.plans||s.tabataTemplates||s.imagePlans||s.activity)){Object.assign(window.state,{plans:s.plans||window.state.plans,tabataTemplates:s.tabataTemplates||window.state.tabataTemplates,imagePlans:s.imagePlans||window.state.imagePlans,imageReports:s.imageReports||window.state.imageReports,activity:s.activity&&s.activity.length?s.activity:window.state.activity});if(typeof renderAll==='function')renderAll()}
  else pushExtras();
 }catch(e){console.warn('state load',e)}
}
function pushExtras(){if(!pw)return;clearTimeout(stateTimer);stateTimer=setTimeout(async function(){
 try{await origFetch('/api/coach/state',{method:'PUT',headers:{'Content-Type':'application/json','x-coach-password':pw},body:JSON.stringify({state:extras()})})}catch(e){console.warn('state save',e)}},800)}
var origSave=window.saveState;
if(typeof origSave==='function')window.saveState=function(){var r=origSave.apply(this,arguments);pushExtras();setTimeout(enhance,50);return r};
function clientByName(n){return (window.state&&state.clients||[]).find(function(c){return c.name===n})}
function fullClient(c){if(!c)return null;var old=cache.get(String(c.id))||{};return Object.assign({},old,c,{email:c.email||old.email||'',slug:c.slug||old.slug||'',birthdate:c.birthdate||old.birthdate||'',category:c.category||old.category||''})}
function reportUrl(c){c=fullClient(c);return location.origin+'/report/'+encodeURIComponent(c&&c.slug||'')}
function shareText(c){return 'היי '+c.name+', הנה קישור הדיווח האישי שלך אצל זאב ניסים: '+reportUrl(c)}
function phoneIntl(p){var d=String(p||'').replace(/\D/g,'');if(d.startsWith('0'))d='972'+d.slice(1);return d}
window.__shareClient=function(id,kind){
 var c=fullClient((window.state&&state.clients||[]).find(function(x){return String(x.id)===String(id)})||cache.get(String(id)));
 if(!c){toast('לא נמצא לקוח לשיתוף');return}
 if(!c.slug){toast('עדיין אין קישור דיווח ללקוח — שמור את הפרופיל ונסה שוב');return}
 var text=shareText(c),url=reportUrl(c);
 if(kind==='whatsapp'){var ph=phoneIntl(c.phone);window.open(ph?'https://wa.me/'+ph+'?text='+encodeURIComponent(text):'https://wa.me/?text='+encodeURIComponent(text),'_blank')}
 else if(kind==='email'){location.href='mailto:'+encodeURIComponent(c.email||'')+'?subject='+encodeURIComponent('קישור הדיווח האישי שלך')+'&body='+encodeURIComponent(text)}
 else if(kind==='copy'){if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){toast('הקישור הועתק')});else{var t=document.createElement('textarea');t.value=url;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();toast('הקישור הועתק')}}
 else if(navigator.share)navigator.share({title:'דיווח ל'+c.name,text:text,url:url}).catch(function(){});
 else window.__shareClient(id,'copy');
};
function shareBar(c,big){var id=esc(c.id);var st=big?'display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;padding:12px;background:#eef6ff;border:2px solid #2563eb;border-radius:12px':'display:inline-flex;gap:4px;margin-inline-start:6px';
 var b=big?'flex:1;min-width:110px;padding:12px;border:0;border-radius:10px;font-weight:800;cursor:pointer;color:#fff':'padding:6px 8px;border:0;border-radius:8px;font-weight:700;cursor:pointer;color:#fff';
 return '<div class="fix-share" style="'+st+'">'+(big?'<div style="width:100%;font-weight:900">שיתוף קישור הדיווח ללקוח</div>':'')+
 '<button type="button" style="'+b+';background:#25d366" onclick="event.stopPropagation();__shareClient(\''+id+'\',\'whatsapp\')">וואטסאפ</button>'+
 '<button type="button" style="'+b+';background:#2563eb" onclick="event.stopPropagation();__shareClient(\''+id+'\',\'email\')">מייל</button>'+
 '<button type="button" style="'+b+';background:#475569" onclick="event.stopPropagation();__shareClient(\''+id+'\',\'copy\')">העתקת קישור</button>'+
 '<button type="button" style="'+b+';background:#7c3aed" onclick="event.stopPropagation();__shareClient(\''+id+'\',\'system\')">שיתוף</button></div>'}
function uniq(key){var s=new Set();(window.state&&state.clients||[]).forEach(function(c){var f=fullClient(c);if(f&&f[key])s.add(f[key])});return[...s]}
function ensureFilters(){
 var search=document.getElementById('clientSearch');if(!search||document.getElementById('fixFilters'))return;
 var bar=document.createElement('div');bar.id='fixFilters';bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0';
 function sel(id,label,vals){return '<label style="font-weight:700">'+label+' <select id="'+id+'" style="padding:9px;border-radius:9px"><option value="">הכול</option>'+vals.map(function(v){return '<option>'+esc(v)+'</option>'}).join('')+'</select></label>'}
 bar.innerHTML=sel('fixStatus','סטטוס',uniq('status'))+sel('fixCategory','קטגוריה',uniq('category'))+sel('fixGoal','מטרה',uniq('goal'))+'<button type="button" id="fixClear" style="padding:9px 14px;border-radius:9px;font-weight:800;cursor:pointer">ניקוי סינון</button><span id="fixCount" style="font-weight:800"></span>';
 search.parentElement.insertAdjacentElement('afterend',bar);
 ['fixStatus','fixCategory','fixGoal'].forEach(function(id){document.getElementById(id).onchange=applyFilters});
 document.getElementById('fixClear').onclick=function(){['fixStatus','fixCategory','fixGoal'].forEach(function(id){document.getElementById(id).value=''});search.value='';if(typeof renderClients==='function')renderClients();applyFilters()};
}
function applyFilters(){
 var st=(document.getElementById('fixStatus')||{}).value||'',cat=(document.getElementById('fixCategory')||{}).value||'',goal=(document.getElementById('fixGoal')||{}).value||'';
 var shown=0,total=0;
 document.querySelectorAll('#clientsTableBody tr').forEach(function(tr){
  var name=(tr.querySelector('td')||{}).textContent||'';var c=(window.state&&state.clients||[]).find(function(x){return name.indexOf(x.name)>-1});
  if(!c)return;var f=fullClient(c);total++;
  var ok=(!st||f.status===st)&&(!cat||f.category===cat)&&(!goal||f.goal===goal);
  tr.style.display=ok?'':'none';if(ok)shown++;
  if(!tr.querySelector('.fix-share')){var cell=tr.querySelector('td:last-child');if(cell)cell.insertAdjacentHTML('beforeend',shareBar(f,false))}
 });
 var cnt=document.getElementById('fixCount');if(cnt)cnt.textContent='מציג '+shown+' מתוך '+total+' לקוחות';
}
function enhanceProfile(){
 var form=document.getElementById('profileEditForm');if(!form)return;
 var nameEl=document.getElementById('pe_name');var c=nameEl?clientByName(nameEl.value):null;var f=fullClient(c);
 if(f&&!form.querySelector('.fix-share'))form.insertAdjacentHTML('afterbegin',shareBar(f,true));
 var age=document.getElementById('pe_age');
 if(age){age.readOnly=true;age.title='הגיל מחושב אוטומטית מתאריך הלידה';var lab=form.querySelector('label[for="pe_age"]');if(lab)lab.textContent='גיל (מחושב אוטומטית)'}
 var bd=document.getElementById('pe_birthdate');
 if(!bd&&age){var wrap=document.createElement('div');wrap.innerHTML='<label for="pe_birthdate">תאריך לידה</label><input id="pe_birthdate" type="date" value="'+esc(f&&f.birthdate||'')+'">';age.parentElement.insertAdjacentElement('beforebegin',wrap);bd=document.getElementById('pe_birthdate')}
 if(bd&&age&&!bd.dataset.fix){bd.dataset.fix='1';var upd=function(){age.value=ageFrom(bd.value)};bd.addEventListener('change',upd);bd.addEventListener('input',upd);upd()}
}
function enhanceAdd(){
 var name=document.getElementById('newClientName')||document.querySelector('[id*="newClient"][id*="Name"]');
 if(!name||document.getElementById('fixNewEmail'))return;
 var box=document.createElement('div');box.innerHTML='<label>מייל <input id="fixNewEmail" type="email" style="width:100%"></label><label>תאריך לידה <input id="fixNewBirthdate" type="date" style="width:100%"></label><label>גיל (מחושב אוטומטית) <input id="fixNewAge" readonly style="width:100%"></label><label>קטגוריה <input id="fixNewCategory" style="width:100%"></label>';
 name.parentElement.insertAdjacentElement('afterend',box);
 var bd=document.getElementById('fixNewBirthdate');bd.onchange=function(){document.getElementById('fixNewAge').value=ageFrom(bd.value)};
}
document.addEventListener('click',function(e){
 var btn=e.target.closest&&e.target.closest('button');if(!btn)return;
 if(/שמור|הוסף לקוח/.test(btn.textContent||'')&&document.getElementById('fixNewEmail')){
  var name=(document.getElementById('newClientName')||{}).value;
  if(name)pendingExtra[name]={email:document.getElementById('fixNewEmail').value,birthdate:document.getElementById('fixNewBirthdate').value,age:ageFrom(document.getElementById('fixNewBirthdate').value),category:document.getElementById('fixNewCategory').value};
 }
},true);
function enhanceKpi(){
 document.querySelectorAll('.kpi-card').forEach(function(card,i){if(card.dataset.fix)return;card.dataset.fix='1';card.style.cursor='pointer';card.title='לחץ לפתיחת הנתונים';
  card.addEventListener('click',function(){var view=i===3?'images':(i===0?'clients':'stats');if(typeof switchView==='function')switchView(view);setTimeout(function(){ensureFilters();applyFilters();var t=document.getElementById(view==='clients'?'clientsTableBody':'view-'+view);if(t)t.scrollIntoView({behavior:'smooth'})},80)})});
}
function enhance(){try{ensureFilters();applyFilters();enhanceProfile();enhanceAdd();enhanceKpi()}catch(e){console.warn('fixes enhance',e)}}
new MutationObserver(function(){clearTimeout(window.__fixT);window.__fixT=setTimeout(enhance,120)}).observe(document.body,{childList:true,subtree:true});
setInterval(enhance,2000);setTimeout(enhance,300);
})();

// birthdate is collected from the profile form at save time via pendingExtra
setInterval(function(){var bd=document.getElementById('pe_birthdate'),nm=document.getElementById('pe_name');if(bd&&nm&&nm.value)window.__fixBirth={name:nm.value,birthdate:bd.value}},500);

/* Coach header fix: gate sends X-Coach, fixes-worker checks x-coach-password. Send both. */
(function(){var f=window.fetch;window.fetch=function(input,init){try{var url=typeof input==='string'?input:(input&&input.url)||'';if(url.indexOf('/api/coach/')!==-1){init=init||{};var h=new Headers(init.headers||(input&&input.headers)||{});var p=h.get('x-coach-password')||h.get('x-coach')||sessionStorage.getItem('coachPw');if(p){h.set('x-coach',p);h.set('x-coach-password',p);init.headers=h;}}}catch(e){}return f(input,init);};})();
