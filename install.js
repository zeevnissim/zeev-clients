// Save-as-app (PWA) install button
(function () {
  if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) return;
  if (location.pathname.indexOf('/report/') === 0) {
    var link = document.querySelector('link[rel="manifest"]') || document.createElement('link');
    link.rel = 'manifest';
    link.href = location.pathname.replace(/\/$/, '') + '/manifest.webmanifest';
    document.head.appendChild(link);
  }
  if ('serviceWorker' in navigator && location.hostname.indexOf('vercel.app') >= 0) {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  }
  var deferred = null;
  var btn = document.createElement('button');
  btn.id = 'installAppBtn';
  btn.textContent = '📱 שמור כאפליקציה במסך הבית';
  btn.style.cssText = 'width:auto;position:fixed;bottom:16px;inset-inline-end:16px;z-index:9999;padding:12px 16px;border-radius:999px;border:0;background:#dc2626;color:#fff;font-weight:bold;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);font-size:15px';
  var help = document.createElement('div');
  help.id = 'installHelp';
  help.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(2,6,23,.85);z-index:10000;align-items:center;justify-content:center;padding:16px';
  help.innerHTML = '<div style="background:#1e293b;color:#e2e8f0;border-radius:16px;padding:20px;max-width:420px;width:100%;font-family:Arial,sans-serif" dir="rtl">' +
    '<h2 style="margin-top:0">📱 שמירה כאפליקציה במסך הבית</h2>' +
    '<p><b>אנדרואיד (Chrome):</b> לחץ על תפריט הדפדפן ⋮ בפינה, ובחר "התקן אפליקציה" או "הוסף למסך הבית".</p>' +
    '<p><b>אייפון (Safari):</b> לחץ על כפתור השיתוף ⬆️ בתחתית המסך, ובחר "הוסף למסך הבית".</p>' +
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
  document.body.appendChild(btn);
  document.body.appendChild(help);
  document.getElementById('installHelpClose').onclick = function () { help.style.display = 'none'; };
  help.addEventListener('click', function (e) { if (e.target === help) help.style.display = 'none'; });
})();
