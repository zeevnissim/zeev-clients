// Save-as-app (PWA) install button - Android Chrome + iPhone Safari
// Report page: small, static button next to the logo at the top.
// No animation, no interval/observer re-asserting position (that made
// the red button jump and overlap the blue "send report" button).
(function () {
  if (window.__installAppLoaded3) return; window.__installAppLoaded3 = true;
  var isReport = location.pathname.indexOf('/report/') === 0;
  var appTitle = isReport ? 'הדיווח שלי' : 'מעקב מתאמנים';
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
  btn.type = 'button';
  btn.textContent = isReport ? '📱 התקנה' : '📱 שמור כאפליקציה במסך הבית';
  btn.title = 'שמור כאפליקציה במסך הבית';
  btn.style.cssText = isReport
    ? 'position:static;display:inline-block;vertical-align:middle;width:auto;margin-inline-start:8px;padding:6px 10px;border:0;border-radius:999px;background:#dc2626;color:#fff;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;animation:none;transition:none;box-shadow:none'
    : 'width:auto;position:fixed;bottom:16px;inset-inline-end:16px;z-index:9999;padding:10px 16px;border:0;border-radius:999px;background:#dc2626;color:#fff;font-size:15px;font-weight:700;cursor:pointer;animation:none;transition:none;box-shadow:0 4px 16px rgba(0,0,0,.35)';
  var help = document.createElement('div');
  help.id = 'installHelp';
  help.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(2,6,23,.85);z-index:10000;align-items:center;justify-content:center;padding:20px';
  var steps = isIOS
    ? '<p><b>אייפון (Safari):</b></p>' +
      '<p>1️⃣ לחץ על כפתור השיתוף ⬆️ בתחתית המסך</p>' +
      '<p>2️⃣ בחר <b>"הוסף למסך הבית"</b></p>' +
      '<p>3️⃣ לחץ <b>"הוסף"</b> — האפליקציה תופיע במסך הבית ותיפתח ישר לדף שלך.</p>'
    : '<p><b>אנדרואיד (Chrome):</b> לחץ על תפריט הדפדפן ⋮ בפינה, ובחר "התקן אפליקציה" או "הוסף למסך הבית".</p>' +
      '<p><b>אייפון (Safari):</b> לחץ על כפתור השיתוף ⬆️ בתחתית המסך, ובחר "הוסף למסך הבית".</p>';
  help.innerHTML = '<div style="background:#1e293b;color:#e2e8f0;border-radius:16px;padding:20px;max-width:420px;width:100%;font-family:system-ui,Arial,sans-serif;line-height:1.6">' +
    '<h2 style="margin-top:0">📱 שמירה כאפליקציה במסך הבית</h2>' + steps +
    '<p>אחרי השמירה, האפליקציה תיפתח מהאייקון במסך הבית ותוביל ישר לדף שלך.</p>' +
    '<button id="installHelpClose" style="width:100%;padding:12px;border:0;border-radius:12px;background:#dc2626;color:#fff;font-size:16px;font-weight:700;cursor:pointer">הבנתי</button></div>';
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
  function mount() {
    if (document.getElementById('installAppBtn')) return;
    document.body.appendChild(help);
    var close = document.getElementById('installHelpClose');
    if (close) close.onclick = function () { help.style.display = 'none'; };
    help.onclick = function (e) { if (e.target === help) help.style.display = 'none'; };
    if (isReport) {
      var logo = document.querySelector('.wrap img') || document.querySelector('img[alt*="ZEEV"]');
      if (logo && logo.parentNode) {
        logo.style.cssText += ';display:inline-block;vertical-align:middle;margin:0'; logo.parentNode.style.textAlign = 'center';
        logo.parentNode.insertBefore(btn, logo.nextSibling);
        return;
      }
      var wrap = document.querySelector('.wrap');
      if (wrap) { wrap.insertBefore(btn, wrap.firstChild); return; }
    }
    document.body.appendChild(btn);
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
