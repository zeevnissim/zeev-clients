// Save-as-app (PWA) install button - Android Chrome + iPhone Safari
(function () {
  if (window.__installAppLoaded2) return; window.__installAppLoaded2 = true; var isReport = location.pathname.indexOf('/report/') === 0;
  var appTitle = isReport ? 'הדיווח שלי' : 'מעקב מתאמנים';
  // iPhone / iPad home-screen tags (also set statically on the coach page).
  // Injected here too so trainee report pages get them: the saved app
  // opens this exact page, so a trainee lands on their own report.
  function setMeta(name, content) {
    var m = document.querySelector('meta[name="' + name + '"]') || document.createElement('meta');
    m.setAttribute('name', name);
    m.setAttribute('content', content);
    document.head.appendChild(m);
  }
  setMeta('apple-mobile-web-app-capable', 'yes');
  setMeta('mobile-web-app-capable', 'yes');
  setMeta('apple-mobile-web-app-title', appTitle);
  setMeta('apple-mobile-web-app-status-bar-style', 'default');
  setMeta('theme-color', '#dc2626');
  var touch = document.querySelector('link[rel="apple-touch-icon"]') || document.createElement('link');
  touch.rel = 'apple-touch-icon';
  touch.setAttribute('sizes', '180x180');
  touch.href = '/apple-touch-icon.png?v=20261227';
  document.head.appendChild(touch);
  if (isReport) {
    var link = document.querySelector('link[rel="manifest"]') || document.createElement('link');
    link.rel = 'manifest';
    link.href = location.pathname.replace(/\/$/, '') + '/manifest.webmanifest?v=20261227';
    document.head.appendChild(link);
  }
  if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) return;
  if ('serviceWorker' in navigator && location.hostname.indexOf('vercel.app') >= 0) {
    navigator.serviceWorker.register('/sw.js?v=20261227').catch(function () {});
  }
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null;
  var btn = document.createElement('button');
  btn.id = 'installAppBtn';
  btn.textContent = '📱 שמור כאפליקציה במסך הבית';
  btn.style.cssText = 'width:auto;position:fixed;bottom:' + (isReport ? 76 : 16) + 'px;inset-inline-end:16px;z-index:9999;padding:12px 16px;border-radius:999px;border:0;background:#dc2626;color:#fff;font-weight:bold;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:Arial,sans-serif';
  var help = document.createElement('div');
  help.id = 'installHelp';
  help.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(2,6,23,.85);z-index:10000;align-items:center;justify-content:center;padding:16px';
  var steps = isIOS
    ? '<p><b>אייפון (Safari):</b></p>' +
      '<p>1️⃣ לחץ על כפתור השיתוף ⬆️ בתחתית המסך</p>' +
      '<p>2️⃣ בחר <b>"הוסף למסך הבית"</b></p>' +
      '<p>3️⃣ לחץ <b>"הוסף"</b> — האפליקציה תופיע במסך הבית ותיפתח ישר לדף שלך.</p>'
    : '<p><b>אנדרואיד (Chrome):</b> לחץ על תפריט הדפדפן ⋮ בפינה, ובחר "התקן אפליקציה" או "הוסף למסך הבית".</p>' +
      '<p><b>אייפון (Safari):</b> לחץ על כפתור השיתוף ⬆️ בתחתית המסך, ובחר "הוסף למסך הבית".</p>';
  help.innerHTML = '<div style="background:#1e293b;color:#e2e8f0;border-radius:16px;padding:20px;max-width:420px;width:100%;font-family:Arial,sans-serif" dir="rtl">' +
    '<h2 style="margin-top:0">📱 שמירה כאפליקציה במסך הבית</h2>' + steps +
    '<p>אחרי השמירה, האפליקציה תיפתח מהאייקון במסך הבית ותוביל ישר לדף שלך.</p>' +
    '<button id="installHelpClose" style="width:100%;padding:12px;border:0;border-radius:12px;background:#0284c7;color:#fff;font-weight:bold;cursor:pointer">הבנתי ✅</button></div>';
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { btn.remove(); help.remove(); });
  btn.onclick = function () {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; });
    } else {
      help.style.display = 'flex';
    }
  };
  document.body.appendChild(btn); new MutationObserver(function(){ if(document.body && !document.body.contains(btn)) document.body.appendChild(btn); if(document.body && !document.body.contains(help)) document.body.appendChild(help); }).observe(document.documentElement,{childList:true,subtree:true}); setInterval(function(){ btn.textContent='📱 שמור כאפליקציה במסך הבית'; btn.style.display=''; btn.style.bottom=(isReport?76:16)+'px'; if(!document.body.contains(btn)) document.body.appendChild(btn); if(!document.body.contains(help)) document.body.appendChild(help); },1000);
  document.body.appendChild(help);
  document.getElementById('installHelpClose').onclick = function () { help.style.display = 'none'; };
  help.addEventListener('click', function (e) { if (e.target === help) help.style.display = 'none'; });
})();
