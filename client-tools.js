// שעונים ללקוח בעמוד הדיווח: טבטה עם צליל + סטופר
(function(){
var card=document.createElement('div');card.className='card';
card.innerHTML='<h2>⏱️ שעוני אימון</h2><div style="font-size:42px;font-weight:800;text-align:center" id="ctTime">00:00</div><div style="text-align:center" id="ctPhase">מוכן</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px"><button id="ctTabata">טבטה 20/10 ×8</button><button id="ctTabata2">40/20 ×6</button><button id="ctStop">סטופר</button><button id="ctReset">איפוס</button></div>';
var anchor=document.getElementById('history');if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(card,anchor);else document.body.appendChild(card);
var timer=null,ctx=null;
function beep(f){try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f||880;o.connect(g);g.connect(ctx.destination);g.gain.value=.15;o.start();o.stop(ctx.currentTime+.18)}catch(e){}}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function show(s,p){document.getElementById('ctTime').textContent=fmt(Math.max(0,s));document.getElementById('ctPhase').textContent=p}
function stop(){clearInterval(timer);timer=null}
document.getElementById('ctReset').onclick=function(){stop();show(0,'מוכן')};
document.getElementById('ctStop').onclick=function(){stop();var s=0;show(0,'סטופר רץ');timer=setInterval(function(){s++;show(s,'סטופר רץ')},1000)};
function tabata(work,rest,rounds){stop();var round=1,phase='עבודה',left=work;beep(990);show(left,phase+' · סבב '+round+'/'+rounds);timer=setInterval(function(){left--;if(left<=3&&left>0)beep(660);if(left<0){if(phase==='עבודה'){phase='מנוחה';left=rest;beep(440)}else{round++;if(round>rounds){stop();show(0,'סיימת! כל הכבוד 🎉');beep(1320);return}phase='עבודה';left=work;beep(990)}}show(left,phase+' · סבב '+round+'/'+rounds)},1000)}
document.getElementById('ctTabata').onclick=function(){tabata(20,10,8)};
document.getElementById('ctTabata2').onclick=function(){tabata(40,20,6)};
})();
