// Black & red design (from new-design.html) applied over the existing app.
// Data/logic untouched: same API, same clients, same report links.
(function(){
var css=document.createElement('style');css.id='zn-design';
css.textContent=[
":root{--bg:#0c0c0e!important;--panel:#141418!important;--card:#141418!important;--ink:#f5f5f7!important;--muted:#a1a1aa!important;--line:#2a2a32!important;--accent:#dc2626!important;--accent2:#ef4444!important;--green:#22c55e!important;--blue:#2563eb!important;color-scheme:dark}",
"html{background:#0c0c0e}",
"body{background:radial-gradient(900px 420px at 85% -10%,rgba(220,38,38,.18),transparent 60%),#0c0c0e!important;color:#f5f5f7!important;font-family:system-ui,-apple-system,'Segoe UI',Arial,sans-serif;padding-top:0!important}",
".wrap{max-width:1180px!important;margin:0 auto!important;padding:14px 16px 90px!important}",
"@media(min-width:1024px){body.zn-in .wrap{margin-right:228px!important;max-width:calc(100% - 260px)!important}}",
"header.top{background:linear-gradient(180deg,#17171c,#101013)!important;border:1px solid #2a2a32!important;border-top:3px solid #dc2626!important;border-radius:16px!important;padding:14px 18px!important;box-shadow:0 18px 42px rgba(0,0,0,.5)!important;min-height:64px}",
"h1,h2,h3{color:#f5f5f7!important;letter-spacing:-.02em}",
".logo{background:#dc2626!important;color:#fff!important;border-radius:12px!important}",
".card,.panel,section.card{background:#141418!important;border:1px solid #2a2a32!important;border-radius:16px!important;box-shadow:0 4px 16px rgba(0,0,0,.35)!important;color:#f5f5f7!important}",
"input,select,textarea{background:#1a1a20!important;color:#f5f5f7!important;border:1px solid #3a3a46!important;border-radius:10px!important;padding:9px 11px!important}",
"input:focus,select:focus,textarea:focus{outline:2px solid rgba(220,38,38,.55)!important;border-color:#dc2626!important}",
"button{border-radius:10px!important;font-weight:700}",
".btn-primary,.primary,button[type=submit]{background:#dc2626!important;color:#fff!important;border:1px solid #dc2626!important}",
".btn-primary:hover,.primary:hover{background:#ef4444!important}",
".btn-ghost,.ghost{background:#1a1a20!important;color:#f5f5f7!important;border:1px solid #3a3a46!important}",
".btn-danger,.danger{background:rgba(239,68,68,.16)!important;color:#f87171!important;border:1px solid #7f1d1d!important}",
"table{width:100%;border-collapse:collapse;background:#141418!important;color:#f5f5f7!important}",
"th{background:#1a1a20!important;color:#fca5a5!important;border-bottom:2px solid #dc2626!important;padding:9px!important;text-align:right}",
"td{border-bottom:1px solid #2a2a32!important;padding:8px 9px!important;color:#f5f5f7!important}",
"tr:hover td{background:#1a1a20!important}",
".muted,.small{color:#a1a1aa!important}",
".badge,.chip{background:rgba(220,38,38,.14)!important;color:#f87171!important;border:1px solid rgba(220,38,38,.4)!important;border-radius:999px!important}",
".tabs button,.tab{background:#1a1a20!important;color:#d4d4d8!important;border:1px solid #2a2a32!important}",
".tabs button.active,.tab.active{background:#dc2626!important;color:#fff!important}",
"#installBtn,.install-btn{position:fixed!important;top:10px!important;left:10px!important;z-index:9998!important;width:auto!important;max-width:190px!important;padding:6px 10px!important;font-size:12px!important;line-height:1.2!important;background:#17171c!important;color:#fff!important;border:1px solid #dc2626!important;border-radius:999px!important;box-shadow:0 6px 18px rgba(0,0,0,.5)!important;margin:0!important}",
"#znSide{position:fixed;top:0;right:0;bottom:0;width:212px;background:#0a0a0c;border-left:1px solid #2a2a32;z-index:9990;padding:18px 14px;display:none;flex-direction:column;gap:6px}",
"@media(min-width:1024px){body.zn-in #znSide{display:flex}}",
"#znSide .zn-brand{font-weight:900;font-size:19px;color:#fff;line-height:1.15;margin-bottom:4px}",
"#znSide .zn-brand b{color:#ef4444}",
"#znSide .zn-sub{color:#a1a1aa;font-size:12px;margin-bottom:16px}",
"#znSide button{background:transparent;color:#d4d4d8;border:1px solid transparent;text-align:right;padding:10px 12px;font-size:15px;cursor:pointer;border-radius:10px}",
"#znSide button:hover{background:#1a1a20;color:#fff}",
"#znSide button.on{background:rgba(220,38,38,.16);color:#fff;border-color:rgba(220,38,38,.5)}",
"#znKpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:14px 0}",
"#znKpi .k{background:linear-gradient(180deg,#17171c,#121216);border:1px solid #2a2a32;border-top:3px solid #dc2626;border-radius:14px;padding:14px}",
"#znKpi .n{font-size:30px;font-weight:900;color:#fff;line-height:1}",
"#znKpi .l{color:#a1a1aa;font-size:13px;margin-top:6px}",
".zn-hide{display:none!important}",
"a{color:#f87171}",
"::selection{background:#dc2626;color:#fff}"
].join('\n');
document.head.appendChild(css);
function txt(el){return (el&&el.textContent||'').trim()}
function hideUnwanted(){
  ['allSteps','stepsCard','gymCard','themeBtn','themeToggle'].forEach(function(id){var e=document.getElementById(id);if(e)e.classList.add('zn-hide')});
  document.querySelectorAll('button,a,select,label').forEach(function(el){
    var t=txt(el);
    if(/חדר כושר|ערכת נושא|theme/i.test(t)&&t.length<40)el.classList.add('zn-hide');
    if(/צעדים/.test(t)&&t.length<30&&el.tagName==='BUTTON')el.classList.add('zn-hide');
  });
}
function go(label){
  var btns=[].slice.call(document.querySelectorAll('button,a'));
  var b=btns.find(function(x){return txt(x).indexOf(label)>-1&&!x.closest('#znSide')});
  if(b){b.click();window.scrollTo({top:0,behavior:'smooth'});return}
  window.scrollTo({top:0,behavior:'smooth'});
}

(function(){var s=document.createElement('style');s.textContent='#installAppBtn{position:fixed!important;top:10px!important;bottom:auto!important;left:10px!important;inset-inline-end:auto!important;z-index:9998!important;padding:6px 11px!important;font-size:12px!important;background:#17171c!important;color:#fff!important;border:1px solid #dc2626!important;border-radius:999px!important;box-shadow:0 6px 18px rgba(0,0,0,.5)!important}button{background:#1a1a20;color:#f5f5f7;border:1px solid #3a3a46}.btn,button.primary{background:#dc2626!important;color:#fff!important}';document.head.appendChild(s)})();

(function(){var s=document.createElement('style');s.textContent='main{max-width:1180px!important;margin:0 auto!important;padding:14px 16px 90px!important}@media(min-width:1024px){body.zn-in main{margin-right:228px!important;max-width:calc(100% - 260px)!important}}header{background:linear-gradient(180deg,#17171c,#101013)!important;border:1px solid #2a2a32!important;border-top:3px solid #dc2626!important;border-radius:16px!important;padding:14px 18px!important;box-shadow:0 18px 42px rgba(0,0,0,.5)!important;color:#f5f5f7!important}header *{color:#f5f5f7!important}.client,.item,.row-card{background:#141418!important;border:1px solid #2a2a32!important;border-radius:14px!important;color:#f5f5f7!important}';document.head.appendChild(s);setInterval(function(){var k=document.getElementById('znKpi'),m=document.querySelector('main'),h=document.querySelector('header');if(k&&m&&k.parentNode!==m){if(h&&h.parentNode===m)m.insertBefore(k,h.nextSibling);else m.insertBefore(k,m.firstChild)}},1200)})();
function build(){
  var logged=!!sessionStorage.getItem('coachPw');
  document.body.classList.toggle('zn-in',logged);
  hideUnwanted();
  if(!logged)return;
  if(!document.getElementById('znSide')){
    var s=document.createElement('nav');s.id='znSide';
    s.innerHTML='<div class="zn-brand">ZEEV <b>NISSIM</b></div><div class="zn-sub">מאמן כושר אישי · ניהול לקוחות</div>';
    [['🏠 דשבורד','דשבורד'],['👥 לקוחות','לקוחות'],['📋 דוחות ביצוע','דוחות'],['📏 מדדים','מדדים'],['🧮 מחשבונים','מחשבונים'],['🤖 AI מאמן','AI'],['💬 צ׳אט','צ׳אט']].forEach(function(it,i){
      var b=document.createElement('button');b.textContent=it[0];if(i===0)b.className='on';
      b.onclick=function(){s.querySelectorAll('button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');go(it[1])};
      s.appendChild(b);
    });
    document.body.appendChild(s);
  }
  var list=(typeof clients!=='undefined'&&Array.isArray(clients))?clients:[];
  var today=new Date().toISOString().slice(0,10);
  var reported=list.filter(function(c){return (c.workouts||[]).some(function(w){return String(w.date||'').slice(0,10)===today})}).length;
  var workouts=list.reduce(function(a,c){return a+(c.workouts||[]).length},0);
  var host=document.querySelector('.wrap')||document.body;
  var kpi=document.getElementById('znKpi');
  if(!kpi){kpi=document.createElement('div');kpi.id='znKpi';var h=document.querySelector('header.top');if(h&&h.parentNode===host)host.insertBefore(kpi,h.nextSibling);else host.insertBefore(kpi,host.firstChild)}
  var html='<div class="k"><div class="n">'+list.length+'</div><div class="l">לקוחות פעילים</div></div>'
    +'<div class="k"><div class="n">'+reported+'</div><div class="l">דיווחו היום</div></div>'
    +'<div class="k"><div class="n">'+(list.length-reported)+'</div><div class="l">טרם דיווחו היום</div></div>'
    +'<div class="k"><div class="n">'+workouts+'</div><div class="l">סך דיווחי ביצוע</div></div>';
  if(kpi.innerHTML!==html)kpi.innerHTML=html;
}
build();
setInterval(build,1500);
new MutationObserver(function(){hideUnwanted()}).observe(document.body,{childList:true,subtree:true});
})();
