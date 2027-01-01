// חיבור הממשק החדש (new-design.html) ל-API הקיים בלי לאבד נתונים
(function(){
var orig={},snapshot=[],ready=false,syncT=null,lastPayload=null;
function pw(){return sessionStorage.getItem('coachPw')||''}
function api(p,o){o=o||{};o.headers=Object.assign({'Content-Type':'application/json','X-Coach':pw()},o.headers||{});return fetch(p,o).then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw new Error(d.error||('שגיאה '+r.status));return d})})}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var TOPICS=[['strength','כוח'],['posture','יציבה'],['stretch','מתיחות'],['cardio','ריצה/הליכה'],['swimming','שחייה']];
function adherence(c){var y=0,n=0;(c.workouts||[]).forEach(function(w){TOPICS.forEach(function(t){if(w[t[0]]==='בוצע'){y++;n++}else if(w[t[0]]==='לא בוצע')n++})});return n?Math.round(y/n*100):0}
function weight(c){var m=(c.measures||[]).slice().sort(function(a,b){return String(a.date).localeCompare(String(b.date))});for(var i=m.length-1;i>=0;i--)if(m[i].weight)return Number(m[i].weight);return Number(c.startWeight)||0}
function apply(list){
 orig={};snapshot=list.map(function(c){return String(c.id)});
 state.clients=list.map(function(c){orig[String(c.id)]=JSON.parse(JSON.stringify(c));return{id:String(c.id),name:c.name||'',phone:c.phone||'',age:Number(c.age)||0,weight:weight(c),goal:c.goal||'',adherence:adherence(c),status:'פעיל',notes:[c.category,c.plan&&!/^(https?:|data:)/.test(c.plan)?c.plan:''].filter(Boolean).join(' · '),planId:'p1'}});
 state.activity=[];list.forEach(function(c){(c.workouts||[]).slice(-20).forEach(function(w){var parts=TOPICS.map(function(t){return w[t[0]]==='בוצע'?t[1]+' ✓':w[t[0]]==='לא בוצע'?t[1]+' ✗':null}).filter(Boolean);if(parts.length)state.activity.push({id:'a'+c.id+'-'+w.date,clientName:c.name,planName:parts.join(' · '),date:w.date||'',done:parts.some(function(x){return x.indexOf('✓')>-1})})})});
 state.activity.sort(function(a,b){return String(b.date).localeCompare(String(a.date))});state.activity=state.activity.slice(0,30);
 var imgs=list.filter(function(c){return c.plan&&/^(https?:|data:)/.test(c.plan)}).map(function(c){return{id:'img-'+c.id,clientId:String(c.id),title:'התוכנית של '+c.name,img:c.plan,exercises:[]}});
 if(imgs.length)state.imagePlans=imgs.concat(state.imagePlans.filter(function(p){return!imgs.some(function(i){return i.id===p.id})}));
 ready=true;lastPayload=JSON.stringify(state.clients.map(toServer));saveState();renderAll();
}
function toServer(c){var o=orig[String(c.id)]?JSON.parse(JSON.stringify(orig[String(c.id)])):{};o.id=c.id;o.name=c.name;o.phone=c.phone||'';o.goal=c.goal||'';o.age=c.age||'';if(c.weight&&!o.startWeight)o.startWeight=c.weight;var ip=(state.imagePlans||[]).filter(function(p){return String(p.clientId)===String(c.id)})[0];if(ip&&ip.img)o.plan=ip.img;else if(o.plan===undefined)o.plan=c.notes||'';o.workouts=o.workouts||[];o.measures=o.measures||[];return o}
function sync(){
 if(!ready||!pw())return;
 var cur=state.clients.map(function(c){return String(c.id)});
 var deleted=snapshot.filter(function(id){return cur.indexOf(id)<0});
 var payload=state.clients.map(toServer);
 var before=lastPayload;
 if(!deleted.length&&JSON.stringify(payload)===before)return;
 api('/api/coach/clients',{method:'PUT',body:JSON.stringify({clients:payload,deleted:deleted})}).then(function(d){apply(d.clients||payload)}).catch(function(e){alert('שמירה לשרת נכשלה: '+e.message)});
}
var origSave=saveState;saveState=function(){origSave();clearTimeout(syncT);syncT=setTimeout(sync,600)};
var origProfile=openClientProfile;
openClientProfile=function(id){
 origProfile(id);
 var c=orig[String(id)];
 var box=document.getElementById('modalBox');
 if(!c||!box)return;
 var old=document.getElementById('clientShareCard');
 if(old)old.remove();
 var path=c.slug?('/report/'+encodeURIComponent(c.slug)):(c.token?('/t/'+encodeURIComponent(c.token)):'');
 var link=path?(location.origin+path):'';
 var card=document.createElement('div');
 card.id='clientShareCard';card.className='card';card.style.marginTop='16px';
 var title=document.createElement('h3');title.textContent='שיתוף קישור אישי עם הלקוח';
 card.appendChild(title);
 var desc=document.createElement('p');desc.textContent='שלח ללקוח את הקישור הפרטי שלו כדי שיוכל לדווח על אימונים ולצפות בתוכנית ובהתקדמות.';
 card.appendChild(desc);
 if(!link){
  var missing=document.createElement('p');missing.textContent='עדיין אין קישור אישי ללקוח. רענן את פרטי הלקוח מהשרת ונסה שוב.';card.appendChild(missing);
 }else{
  var a=document.createElement('a');a.href=link;a.textContent=link;a.target='_blank';a.rel='noopener noreferrer';a.dir='ltr';a.style.cssText='display:block;word-break:break-all;margin:8px 0';card.appendChild(a);
  var actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:10px';
  function addButton(label,kind){
   var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;
   b.addEventListener('click',function(){
    if(typeof window.__shareClient==='function'&&c.slug){window.__shareClient(id,kind);return}
    var text='שלום '+(c.name||'')+', זה הקישור האישי שלך לדיווח אצל זאב ניסים: '+link;
    if(kind==='copy'){
     if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(link).then(function(){alert('הקישור הועתק')}).catch(function(){fallbackCopy(link)})}
     else fallbackCopy(link);
    }else if(kind==='whatsapp'){
     var phone=String(c.phone||'').replace(/\D/g,'');if(phone.indexOf('00')===0)phone=phone.slice(2);if(phone.charAt(0)==='0')phone='972'+phone.slice(1);else if(phone.length===9&&phone.charAt(0)==='5')phone='972'+phone;
     window.open((phone?'https://wa.me/'+phone:'https://wa.me/')+'?text='+encodeURIComponent(text),'_blank','noopener');
    }else if(kind==='email'){
     location.href='mailto:'+encodeURIComponent(c.email||'')+'?subject='+encodeURIComponent('הקישור האישי שלך')+'&body='+encodeURIComponent(text);
    }else if(navigator.share){navigator.share({title:'הקישור האישי שלך',text:text,url:link}).catch(function(){})}
    else fallbackCopy(link);
   });
   actions.appendChild(b);
  }
  function fallbackCopy(value){
   var t=document.createElement('textarea');t.value=value;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();
   try{document.execCommand('copy');alert('הקישור הועתק')}catch(e){alert('לא ניתן להעתיק אוטומטית. סמן והעתק את הקישור.')}
   t.remove();
  }
  addButton('💬 שליחה בוואטסאפ','whatsapp');
  addButton('✉️ שליחה במייל','email');
  addButton('📋 העתקת קישור','copy');
  addButton('↗ שיתוף','system');
  card.appendChild(actions);
 }
 box.appendChild(card);
};
function gate(){['clients','activity','imageReports','imagePlans','liveWorkouts','workouts','reports'].forEach(function(k){state[k]=[]});try{renderAll()}catch(e){}var hs=document.createElement('style');hs.id='coachGateHide';hs.textContent='body>*:not(#coachGate){display:none!important}';document.head.appendChild(hs);
 var d=document.createElement('div');d.id='coachGate';d.style.cssText='position:fixed;inset:0;z-index:9999;background:#0b0b10;display:flex;align-items:center;justify-content:center';
 d.innerHTML='<form id="coachGateForm" style="background:#141419;color:#fff;padding:28px;border-radius:16px;max-width:360px;width:90%;text-align:center"><div id="coachGateLogo"></div><input id="coachGatePw" type="password" placeholder="סיסמת מאמן" autocomplete="current-password" style="width:100%;padding:12px;border-radius:10px;margin:12px 0"><button class="btn btn-primary" style="width:100%">כניסה</button><p id="coachGateMsg"></p></form>';
 document.body.appendChild(d);var lg=document.querySelector('img[alt*="לוגו"],img[alt*="Logo"],svg');var lb=document.getElementById('coachGateLogo');if(lg&&lb){var lc=lg.cloneNode(true);lc.removeAttribute('id');lc.style.cssText='width:200px;max-width:85%;height:auto;margin:0 auto 14px;display:block';lb.appendChild(lc)}else if(lb){lb.innerHTML='<div style="font-size:30px;font-weight:800">זאב ניסים</div><div style="letter-spacing:3px;margin-bottom:14px">PERSONAL TRAINER</div>'}
 document.getElementById('coachGateForm').onsubmit=function(e){e.preventDefault();var v=document.getElementById('coachGatePw').value.trim();if(!v){document.getElementById('coachGateMsg').textContent='יש להזין סיסמה';return}sessionStorage.setItem('coachPw',v);load()};
}
function load(){
 api('/api/coach/clients').then(function(d){var g=document.getElementById('coachGate');if(g)g.remove();var hs=document.getElementById('coachGateHide');if(hs)hs.remove();apply(d.clients||[])}).catch(function(e){sessionStorage.removeItem('coachPw');if(!document.getElementById('coachGate'))gate();var m=document.getElementById('coachGateMsg');if(m)m.textContent=e.message||'סיסמה שגויה'});
}
gate();if(pw())load();
})();

// עריכת פרופיל לקוח ומחיקה לצמיתות בממשק החדש, דרך ה-API הקיים (/api/coach/clients)
(function(){
function pw(){return sessionStorage.getItem('coachPw')||''}
function api(p,o){o=o||{};o.headers=Object.assign({'Content-Type':'application/json','X-Coach':pw()},o.headers||{});return fetch(p,o).then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw new Error((d&&d.error)||('שגיאת שרת '+r.status));return d})})}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function waitFlush(){return new Promise(function(res){setTimeout(res,800)})}
var prevProfile=openClientProfile;
openClientProfile=function(id){
 prevProfile(id);
 var box=document.getElementById('modalBox');
 var sc=(window.state&&state.clients||[]).find(function(c){return String(c.id)===String(id)});
 if(!box||!sc||document.getElementById('profileEditCard'))return;
 var card=document.createElement('div');card.id='profileEditCard';card.className='card';card.style.marginTop='16px';
 var inp='width:100%;padding:10px;border:1px solid #ccc;border-radius:8px;margin:4px 0 12px;box-sizing:border-box';
 card.innerHTML='<h3>עריכת פרופיל לקוח</h3>'
 +'<label>שם מלא<input id="epName" style="'+inp+'" value="'+esc(sc.name)+'"></label>'
 +'<label>טלפון<input id="epPhone" dir="ltr" style="'+inp+'" value="'+esc(sc.phone)+'"></label>'
 +'<label>מייל<input id="epEmail" type="email" dir="ltr" style="'+inp+'" placeholder="טוען מהשרת…" disabled></label>'
 +'<label>מטרה<input id="epGoal" style="'+inp+'" value="'+esc(sc.goal)+'"></label>'
 +'<label>גיל<input id="epAge" type="number" min="0" style="'+inp+'" value="'+esc(sc.age||'')+'"></label>'
 +'<label>קטגוריה<input id="epCategory" style="'+inp+'" placeholder="טוען מהשרת…" disabled></label>'
 +'<label>פרטים / הערות<textarea id="epNotes" rows="3" style="'+inp+'" placeholder="טוען מהשרת…" disabled></textarea></label>'
 +'<button type="button" id="epSave" class="btn" disabled>שמירת פרופיל לשרת</button> <span id="epMsg"></span>'
 +'<hr style="margin:20px 0"><h3 style="color:#c0392b">מחיקת לקוח לצמיתות</h3>'
 +'<p>המחיקה מוחקת את הלקוח וכל הנתונים שלו מהשרת ואינה ניתנת לשחזור. נדרשים אישור כפול והקלדת שם הלקוח.</p>'
 +'<button type="button" id="epDelete" class="btn" style="background:#c0392b;color:#fff">מחיקת לקוח לצמיתות</button>';
 box.appendChild(card);
 var msg=card.querySelector('#epMsg');
 api('/api/coach/clients').then(function(d){
  var c=(d.clients||[]).find(function(x){return String(x.id)===String(id)});
  if(!c)throw new Error('הלקוח לא נמצא בשרת');
  card.querySelector('#epEmail').value=c.email||'';
  card.querySelector('#epCategory').value=c.category||'';
  card.querySelector('#epNotes').value=c.notes||'';
  ['#epEmail','#epCategory','#epNotes','#epSave'].forEach(function(s){card.querySelector(s).disabled=false});
 }).catch(function(e){msg.textContent='לא ניתן לטעון פרטים מהשרת: '+e.message});
 card.querySelector('#epSave').onclick=function(){
  var name=card.querySelector('#epName').value.trim();
  var email=card.querySelector('#epEmail').value.trim();
  if(!name){alert('יש להזין שם לקוח');return}
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){alert('כתובת המייל אינה תקינה');return}
  var btn=this;btn.disabled=true;msg.textContent='שומר לשרת…';
  waitFlush().then(function(){return api('/api/coach/clients')}).then(function(d){
   var list=d.clients||[];var c=list.find(function(x){return String(x.id)===String(id)});
   if(!c)throw new Error('הלקוח לא נמצא בשרת');
   c.name=name;c.phone=card.querySelector('#epPhone').value.trim();c.email=email;
   c.goal=card.querySelector('#epGoal').value.trim();
   var age=card.querySelector('#epAge').value;c.age=age===''?null:Number(age);
   c.category=card.querySelector('#epCategory').value.trim();
   c.notes=card.querySelector('#epNotes').value.trim();
   return api('/api/coach/clients',{method:'PUT',body:JSON.stringify({clients:list,deleted:[]})});
  }).then(function(d){
   var c=(d.clients||[]).find(function(x){return String(x.id)===String(id)});
   if(!c||c.name!==name||(c.email||'')!==email)throw new Error('השרת לא אישר את השמירה');
   sessionStorage.setItem('reopenClientProfile',String(id));
   alert('הפרופיל נשמר לשרת');location.reload();
  }).catch(function(e){btn.disabled=false;msg.textContent='';alert('השמירה נכשלה: '+e.message)});
 };
 card.querySelector('#epDelete').onclick=function(){
  if(!confirm('אישור ראשון: למחוק לצמיתות את הלקוח "'+sc.name+'" וכל הנתונים שלו?'))return;
  var typed=prompt('אישור שני: הקלד את שם הלקוח בדיוק כפי שהוא מופיע כדי לאשר מחיקה לצמיתות:\n'+sc.name);
  if(typed===null)return;
  if(typed.trim()!==String(sc.name).trim()){alert('השם שהוקלד אינו תואם — המחיקה בוטלה');return}
  if(!confirm('אישור אחרון: המחיקה לצמיתות ואינה ניתנת לשחזור. למחוק את "'+sc.name+'"?'))return;
  var btn=this;btn.disabled=true;msg.textContent='מוחק מהשרת…';
  waitFlush().then(function(){return api('/api/coach/clients')}).then(function(d){
   var list=d.clients||[];
   if(!list.some(function(x){return String(x.id)===String(id)}))throw new Error('הלקוח לא נמצא בשרת');
   return api('/api/coach/clients',{method:'PUT',body:JSON.stringify({clients:list.filter(function(x){return String(x.id)!==String(id)}),deleted:[String(id)]})});
  }).then(function(d){
   if((d.clients||[]).some(function(x){return String(x.id)===String(id)}))throw new Error('השרת לא אישר את המחיקה');
   alert('הלקוח נמחק לצמיתות');location.reload();
  }).catch(function(e){btn.disabled=false;msg.textContent='';alert('המחיקה נכשלה ולא בוצעה: '+e.message)});
 };
};
var reopen=sessionStorage.getItem('reopenClientProfile');
if(reopen){var tries=0;var iv=setInterval(function(){tries++;
 if(window.state&&(state.clients||[]).some(function(c){return String(c.id)===reopen})){clearInterval(iv);sessionStorage.removeItem('reopenClientProfile');openClientProfile(reopen)}
 else if(tries>50){clearInterval(iv);sessionStorage.removeItem('reopenClientProfile')}
},300)}
})();

// הסרת כפתור המחיקה הישן (אישור יחיד) כדי שיישאר רק מסלול האישור הכפול
(function(){var p=openClientProfile;openClientProfile=function(id){p(id);var box=document.getElementById('modalBox');if(!box)return;box.querySelectorAll('button').forEach(function(b){if(b.id!=='epDelete'&&b.textContent.indexOf('מחק לקוח לצמיתות')>=0)b.remove()})}})();


// ===== עריכת פרופיל בולטת: כפתור בראש כרטיס הלקוח וגם ברשימת הלקוחות =====
(function(){
function pw2(){return sessionStorage.getItem('coachPw')||''}
function api2(p,o){o=o||{};o.headers=Object.assign({'Content-Type':'application/json','X-Coach':pw2()},o.headers||{});return fetch(p,o).then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw new Error(d.error||('שגיאת שרת '+r.status));return d})})}
var FIELDS=[['name','שם מלא *','text'],['phone','טלפון','tel'],['email','אימייל','email'],['goal','מטרה','text'],['level','רמה (מתחיל / בינוני / מתקדם)','text'],['target','יעד שבועי (מספר אימונים)','number'],['age','גיל','number'],['birthdate','תאריך לידה','date'],['renewal','תאריך חידוש מנוי','date'],['category','קטגוריה','text'],['notes','הערות','textarea']];
var openEditFor=null;
function decorateList(){
  document.querySelectorAll('button[onclick*="openClientProfile"]').forEach(function(b){
    if(b.classList.contains('profileEditListBtn'))return;
    if(b.closest('#modalBox'))return;
    var m=String(b.getAttribute('onclick')||'').match(/openClientProfile\(\s*['\"]?([^'\")]+)/);
    if(!m)return;
    var id=m[1];
    if(b.parentNode&&b.parentNode.querySelector('.profileEditListBtn[data-id="'+id+'"]'))return;
    var btn=document.createElement('button');
    btn.type='button';btn.className='profileEditListBtn';btn.dataset.id=id;
    btn.textContent='✏️ עריכת פרופיל';
    btn.style.cssText='background:#dc2626;color:#fff;border:0;border-radius:999px;padding:8px 14px;margin-inline-start:6px;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap';
    btn.onclick=function(ev){ev.preventDefault();ev.stopPropagation();openEditFor=String(id);openClientProfile(id)};
    b.parentNode.insertBefore(btn,b.nextSibling);
  });
}
new MutationObserver(function(){decorateList()}).observe(document.body,{childList:true,subtree:true});
decorateList();setInterval(decorateList,1500);
var prev=openClientProfile;
openClientProfile=function(id){
  prev(id);
  var box=document.getElementById('modalBox');
  if(!box)return;
  var old=document.getElementById('profileEditCard');if(old)old.remove();
  box.querySelectorAll('button').forEach(function(b){if(/מחיקת לקוח|מחק לקוח/.test(b.textContent)&&b.id!=='profileDeleteBottom')b.remove()});
  if(document.getElementById('profileEditTop'))return;
  var sc=(window.state&&state.clients||[]).find(function(c){return String(c.id)===String(id)})||{};
  var wrap=document.createElement('div');wrap.id='profileEditTop';
  wrap.style.cssText='position:sticky;top:0;z-index:20;background:inherit;padding:10px 0 12px;margin-bottom:12px';
  var topBtn=document.createElement('button');topBtn.type='button';topBtn.id='profileEditBtn';
  topBtn.textContent='✏️ עריכת פרופיל — כל הפרטים';
  topBtn.style.cssText='display:block;width:100%;background:#dc2626;color:#fff;border:0;border-radius:12px;padding:16px;font-size:19px;font-weight:900;cursor:pointer;box-shadow:0 4px 14px rgba(220,38,38,.45)';
  var form=document.createElement('div');form.id='profileEditForm';form.style.display='none';
  form.style.cssText='display:none;border:2px solid #dc2626;border-radius:12px;padding:16px;margin-top:10px';
  var title=document.createElement('h3');title.textContent='עריכת כל פרטי הלקוח';title.style.margin='0 0 12px';form.appendChild(title);
  var inputs={};
  FIELDS.forEach(function(f){
    var lab=document.createElement('label');lab.textContent=f[1];lab.style.cssText='display:block;font-weight:700;margin:10px 0 4px';
    var inp=document.createElement(f[2]==='textarea'?'textarea':'input');
    if(f[2]!=='textarea')inp.type=f[2];
    inp.id='pe_'+f[0];inp.value=(sc[f[0]]==null?'':sc[f[0]]);
    inp.style.cssText='width:100%;padding:11px;border:1px solid #999;border-radius:8px;box-sizing:border-box;font-size:16px';
    form.appendChild(lab);form.appendChild(inp);inputs[f[0]]=inp;
  });
  var msg=document.createElement('div');msg.style.cssText='margin:10px 0;font-weight:700';
  var save=document.createElement('button');save.type='button';save.id='profileEditSave';
  save.textContent='💾 שמור את כל הפרטים';
  save.style.cssText='display:block;width:100%;background:#16a34a;color:#fff;border:0;border-radius:12px;padding:15px;font-size:18px;font-weight:900;cursor:pointer;margin-top:14px';
  form.appendChild(msg);form.appendChild(save);
  wrap.appendChild(topBtn);wrap.appendChild(form);
  box.insertBefore(wrap,box.firstChild);
  function showForm(){form.style.display='block';wrap.scrollIntoView({behavior:'smooth',block:'start'});inputs.name.focus()}
  topBtn.onclick=function(){if(form.style.display==='none')showForm();else form.style.display='none'};
  api2('/api/coach/clients').then(function(d){
    var c=(d.clients||[]).find(function(x){return String(x.id)===String(id)});
    if(!c)return;
    FIELDS.forEach(function(f){if(document.activeElement!==inputs[f[0]])inputs[f[0]].value=(c[f[0]]==null?'':c[f[0]])});
  }).catch(function(e){msg.textContent='לא ניתן לטעון את כל הפרטים מהשרת: '+e.message});
  save.onclick=function(){
    var name=inputs.name.value.trim();
    if(!name){alert('יש להזין שם לקוח');inputs.name.focus();return}
    var email=inputs.email.value.trim();
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){alert('כתובת המייל אינה תקינה');return}
    save.disabled=true;msg.textContent='שומר לשרת…';
    setTimeout(function(){
      api2('/api/coach/clients').then(function(d){
        var list=d.clients||[];var c=list.find(function(x){return String(x.id)===String(id)});
        if(!c)throw new Error('הלקוח לא נמצא בשרת');
        FIELDS.forEach(function(f){var v=inputs[f[0]].value.trim();c[f[0]]=(f[0]==='age'||f[0]==='target')?(v===''?null:Number(v)):v});
        return api2('/api/coach/clients',{method:'PUT',body:JSON.stringify({clients:list,deleted:[]})});
      }).then(function(d){
        var c=(d.clients||[]).find(function(x){return String(x.id)===String(id)});
        if(!c||c.name!==name)throw new Error('השרת לא אישר את השמירה');
        sessionStorage.setItem('reopenClientProfile',String(id));
        alert('כל פרטי הלקוח נשמרו בהצלחה');location.reload();
      }).catch(function(e){save.disabled=false;msg.textContent='';alert('השמירה נכשלה: '+e.message)});
    },800);
  };
  var delWrap=document.createElement('div');delWrap.id='profileDeleteBottomWrap';
  delWrap.style.cssText='margin-top:28px;padding-top:18px;border-top:2px solid #dc2626';
  var dh=document.createElement('h3');dh.textContent='מחיקת לקוח לצמיתות';dh.style.color='#dc2626';
  var dp=document.createElement('p');dp.textContent='המחיקה מוחקת את הלקוח וכל הנתונים שלו מהשרת ואינה ניתנת לשחזור. נדרשים אישורים והקלדת שם הלקוח.';
  var del=document.createElement('button');del.type='button';del.id='profileDeleteBottom';
  del.textContent='🗑 מחיקת לקוח לצמיתות';
  del.style.cssText='display:block;width:100%;background:#fff;color:#dc2626;border:2px solid #dc2626;border-radius:12px;padding:14px;font-size:17px;font-weight:900;cursor:pointer';
  del.onclick=function(){
    var nm=inputs.name.value.trim()||sc.name||'';
    if(!confirm('אישור ראשון: למחוק לצמיתות את הלקוח "'+nm+'" וכל הנתונים שלו?'))return;
    var typed=prompt('אישור שני: הקלד את שם הלקוח בדיוק כפי שהוא מופיע כדי לאשר מחיקה לצמיתות:\n'+nm);
    if(typed===null)return;
    if(typed.trim()!==String(nm).trim()){alert('השם שהוקלד אינו תואם — המחיקה בוטלה');return}
    if(!confirm('אישור אחרון: המחיקה לצמיתות ואינה ניתנת לשחזור. למחוק את "'+nm+'"?'))return;
    del.disabled=true;del.textContent='מוחק מהשרת…';
    setTimeout(function(){
      api2('/api/coach/clients').then(function(d){
        var list=d.clients||[];
        if(!list.some(function(x){return String(x.id)===String(id)}))throw new Error('הלקוח לא נמצא בשרת');
        return api2('/api/coach/clients',{method:'PUT',body:JSON.stringify({clients:list.filter(function(x){return String(x.id)!==String(id)}),deleted:[String(id)]})});
      }).then(function(d){
        if((d.clients||[]).some(function(x){return String(x.id)===String(id)}))throw new Error('השרת לא אישר את המחיקה');
        alert('הלקוח נמחק לצמיתות');location.reload();
      }).catch(function(e){del.disabled=false;del.textContent='🗑 מחיקת לקוח לצמיתות';alert('המחיקה נכשלה ולא בוצעה: '+e.message)});
    },800);
  };
  delWrap.appendChild(dh);delWrap.appendChild(dp);delWrap.appendChild(del);
  box.appendChild(delWrap);
  if(openEditFor===String(id)){openEditFor=null;setTimeout(showForm,60)}
};
})();

/* Coach gate fix: read the live DOM value at submit (autofill included), no trim/state. */
(function(){
function enhance(){
var f=document.getElementById('coachGateForm');
if(!f||f.dataset.pwFixed)return !!f;
var i=document.getElementById('coachGatePw');
if(!i)return false;
f.dataset.pwFixed='1';
f.setAttribute('autocomplete','on');
i.setAttribute('name','password');
i.setAttribute('autocomplete','current-password');
i.setAttribute('autocapitalize','none');
i.setAttribute('autocorrect','off');
i.setAttribute('spellcheck','false');
i.required=true;
if(!f.querySelector('[autocomplete="username"]')){
var u=document.createElement('input');
u.type='text';u.name='username';u.autocomplete='username';u.value='coach';
u.setAttribute('aria-hidden','true');u.tabIndex=-1;
u.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
f.insertBefore(u,f.firstChild);
}
var m=document.getElementById('coachGateMsg');
if(m){m.setAttribute('role','alert');m.setAttribute('aria-live','polite');}
var b=f.querySelector('button[type="submit"],button');
if(b)b.type='submit';
f.onsubmit=function(ev){
ev.preventDefault();
var v=document.getElementById('coachGatePw').value;
if(!v){if(m)m.textContent='יש להזין סיסמה';i.focus();return false;}
if(m)m.textContent='';
if(b){b.disabled=true;b.textContent='בודק…';}
Promise.resolve().then(function(){return fetch('/api/coach/clients',{headers:{'X-Coach':v}});})
.then(function(r){
if(r.ok){sessionStorage.setItem('coachPw',v);location.reload();return;}
sessionStorage.removeItem('coachPw');
if(m)m.textContent=(r.status===401||r.status===403)?'סיסמה שגויה — בדקו ונסו שוב':'הכניסה נכשלה (שגיאת שרת '+r.status+') — נסו שוב';
if(b){b.disabled=false;b.textContent='כניסה';}
i.focus();i.select();
}).catch(function(){
if(m)m.textContent='הכניסה נכשלה — בדקו את החיבור ונסו שוב';
if(b){b.disabled=false;b.textContent='כניסה';}
});
return false;
};
return true;
}
if(!enhance()){
var n=0,t=setInterval(function(){if(enhance()||++n>100)clearInterval(t);},300);
if(window.MutationObserver)new MutationObserver(function(){enhance();}).observe(document.documentElement,{childList:true,subtree:true});
}
})();
