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
