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
openClientProfile=function(id){origProfile(id);var c=orig[String(id)];var box=document.getElementById('clientProfileContent');if(!c||!box)return;
 var link=c.slug?'https://zeev-clients.vercel.app/report/'+c.slug:'';
 var rows=(c.workouts||[]).slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date))}).slice(0,14).map(function(w){return '<tr><td>'+esc(w.date)+'</td>'+TOPICS.map(function(t){return '<td>'+(w[t[0]]==='בוצע'?'✓':w[t[0]]==='לא בוצע'?'✗':'—')+'</td>'}).join('')+'</tr>'}).join('');
 var div=document.createElement('div');div.className='card';div.style.marginTop='16px'; var shareText='שלום '+(c.name||'')+', זה הכרטיס/הדוח האישי שלך אצל זאב ניסים: '+link; var phone=String(c.phone||'').replace(/\D/g,'');if(phone.indexOf('00')===0)phone=phone.slice(2);if(phone.charAt(0)==='0')phone='972'+phone.slice(1);else if(phone.length===9&&phone.charAt(0)==='5')phone='972'+phone; var waLink=phone?'https://wa.me/'+phone+'?text='+encodeURIComponent(shareText):'https://api.whatsapp.com/send?text='+encodeURIComponent(shareText); var email=String(c.email||c.mail||c.emailAddress||'').trim().replace(/[\s<>"']/g,''); var mailLink='mailto:'+encodeURI(email)+'?subject='+encodeURIComponent('הכרטיס האישי שלך – זאב ניסים')+'&body='+encodeURIComponent(shareText); var shareBtns='<p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><a class="btn" href="'+esc(waLink)+'" target="_blank" rel="noopener" style="background:#25D366;color:#fff;text-decoration:none">שליחה בוואטסאפ'+(phone?'':' (בחירת איש קשר)')+'</a><a class="btn" href="'+esc(mailLink)+'" style="text-decoration:none">שליחה במייל'+(email?'':' (בחירת כתובת)')+'</a></p>';
 div.innerHTML='<h3>דיווחי לקוח לפי תאריך</h3>'+(link?'<p>קישור דיווח אישי: <a href="'+esc(link)+'" target="_blank" dir="ltr">'+esc(link)+'</a> <button class="btn" onclick="navigator.clipboard.writeText(\''+esc(link)+'\')">העתק</button></p>'+shareBtns:'<p>אין עדיין קישור דיווח</p>')+(rows?'<div style="overflow:auto"><table><thead><tr><th>תאריך</th>'+TOPICS.map(function(t){return '<th>'+t[1]+'</th>'}).join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>אין דיווחים עדיין</p>')+'<p><button class="btn" onclick="if(confirm(\'למחוק את הלקוח?\')){state.clients=state.clients.filter(function(x){return String(x.id)!==\''+esc(id)+'\'});saveState();closeModal(\'clientProfileModal\');renderAll()}">מחיקת לקוח</button> <a class="btn" href="/old.html">הממשק הישן (גיבוי)</a></p>';
 box.appendChild(div)};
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
