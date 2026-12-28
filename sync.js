// Coach site <-> Cloudflare API sync. Coach password is entered by the coach
// and kept only in sessionStorage; it is never in this public code.
(function () {
  var API = 'https://zeev-clients-api.zeev182.workers.dev';
  var snapshot = null; // last server state (for deletion detection)
  var syncing = false, pending = false;
  function pw() { return sessionStorage.getItem('coachPw') || ''; }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = { 'Content-Type': 'application/json', 'X-Coach': pw() };
    return fetch(API + path, opts).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || 'שגיאת שרת');
        return d;
      });
    });
  }
  // server shape -> site shape (level/target/renewal, fat)
  function toLocal(c) {
    return {
      id: c.id, name: c.name, phone: c.phone, goal: c.goal, level: c.age || 'מתחיל',
      target: +c.height || 3, renewal: c.startWeight || '', plan: c.plan || '', category: c.category || '', token: c.token, slug: c.slug || '',
      workouts: c.workouts || [],
      measures: (c.measures || []).map(function (m) {
        return { id: m.id, date: m.date, weight: m.weight, fat: m.bodyfat, waist: m.waist, chest: m.chest, hips: m.hips, arm: m.arm, thigh: m.thigh, source: m.source };
      }),
    };
  }
  function toServer(c) {
    return {
      id: String(c.id), name: c.name, phone: c.phone, goal: c.goal, age: c.level || '',
      height: String(c.target || 3), startWeight: c.renewal || '', plan: c.plan || '', category: c.category || '', token: c.token || '', slug: c.slug || '',
      workouts: c.workouts || [],
      measures: (c.measures || []).map(function (m) {
        return { id: m.id, date: m.date, weight: m.weight, bodyfat: m.fat, waist: m.waist, chest: m.chest, hips: m.hips, arm: m.arm, thigh: m.thigh, source: m.source };
      }),
    };
  }
  function ids(list, key) {
    var out = [];
    (list || []).forEach(function (c) { (c[key] || []).forEach(function (x) { out.push(String(x.id)); }); });
    return out;
  }
  function applyServer(serverClients, openNewId) {
    snapshot = serverClients;
    clients = serverClients.map(toLocal);
    localStorage.setItem('zeevClientsV1', JSON.stringify(clients));
    render();
    if (openNewId) { openClient(openNewId); }
    else if (currentId && clients.some(function (c) { return String(c.id) === String(currentId); })) { renderDetail(); }
  }
  function sync() {
    if (!pw()) return;
    if (syncing) { pending = true; return; }
    syncing = true;
    var before = clients.filter(function (c) { return !c.token; }).map(function (c) { return String(c.id); });
    var localIds = clients.map(function (c) { return String(c.id); });
    var deleted = { clients: [], workouts: [], measures: [] };
    if (snapshot) {
      deleted.clients = snapshot.map(function (c) { return String(c.id); }).filter(function (id) { return localIds.indexOf(id) < 0; });
      var lw = ids(clients, 'workouts'), lm = ids(clients, 'measures');
      deleted.workouts = ids(snapshot, 'workouts').filter(function (id) { return lw.indexOf(id) < 0; });
      deleted.measures = ids(snapshot, 'measures').filter(function (id) { return lm.indexOf(id) < 0; });
    }
    api('/api/coach/clients', { method: 'PUT', body: JSON.stringify({ clients: clients.map(toServer), deleted: deleted }) })
      .then(function (d) {
        var fresh = d.clients.filter(function (c) { return before.indexOf(String(c.id)) >= 0; })[0];
        applyServer(d.clients, fresh ? fresh.id : null);
        if (fresh) alert('נוצר קישור אישי סודי למתאמן ✅ אפשר לשלוח אותו בוואטסאפ מהכרטיס שלו.');
      })
      .catch(function (e) { console.warn('sync', e); })
      .then(function () { syncing = false; if (pending) { pending = false; sync(); } });
  }
  var origSave = save;
  save = function () { origSave(); clearTimeout(save._t); save._t = setTimeout(sync, 400); };
  function waPhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('972') === 0) return d;
    if (d.indexOf('0') === 0) return '972' + d.slice(1);
    return d;
  }
  var origDetail = renderDetail;
  renderDetail = function () {
    origDetail();
    var c = cur();
    if (!c) return;
    var box = document.getElementById('detail');
    if (!box || document.getElementById('personalLinkCard')) return;
    var card = document.createElement('div');
    card.className = 'card'; card.id = 'personalLinkCard';
    if (!c.token) {
      card.innerHTML = '<h2>🔗 קישור אישי לדיווח</h2><p class="muted">יוצר קישור סודי…</p>';
      box.insertBefore(card, box.children[1] || null);
      sync();
      return;
    }
    var link = c.slug ? 'https://zeev-clients.vercel.app/report/' + c.slug : API + '/t/' + c.token;
    var msg = 'היי ' + c.name + ' 👋 ברוך הבא! זה הקישור האישי והסודי שלך לדיווח אימונים ומדידות ולצפייה בתוכנית ובהתקדמות שלך: ' + link + ' שמור אותו רק לעצמך 🙏';
    var phone = waPhone(c.phone);
    card.innerHTML = '<h2>🔗 קישור אישי סודי לדיווח</h2>' +
      '<p class="muted">רק ' + esc(c.name) + ' רואה ומדווח דרך הקישור הזה. הדיווחים יופיעו כאן בכרטיס אוטומטית.</p>' +
      '<p style="word-break:break-all" dir="ltr">' + link + '</p>' +
      '<p><button class="sec" id="copyLinkBtn">📋 העתק קישור</button> ' +
      (phone ? '<a href="https://wa.me/' + phone + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener"><button class="green">💬 שלח בוואטסאפ למתאמן</button></a>'
             : '<span class="muted">הוסף מספר טלפון כדי לשלוח בוואטסאפ</span>') + '</p>';
    box.insertBefore(card, box.children[1] || null);
    document.getElementById('copyLinkBtn').onclick = function () {
      navigator.clipboard.writeText(link).then(function () { alert('הקישור הועתק ✅'); });
    };
  };
  function refreshBtn() {
    if (document.getElementById('refreshReports')) return;
    var b = document.createElement('button');
    b.id = 'refreshReports'; b.textContent = '🔄 רענן דיווחי מתאמנים';
    b.style.cssText = 'position:fixed;bottom:16px;inset-inline-start:16px;z-index:50;padding:12px 16px;border-radius:999px;border:0;background:#0284c7;color:#fff;font-weight:bold;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    b.onclick = function () {
      api('/api/coach/clients').then(function (d) { applyServer(d.clients); alert('הדיווחים עודכנו מהשרת ✅'); })
        .catch(function (e) { alert(e.message); });
    };
    document.body.appendChild(b);
  }
  function loadFromServer() {
    return api('/api/coach/clients').then(function (d) { document.documentElement.classList.add('coach-authed'); var g = document.getElementById('coachLogin'); if (g) g.remove();
      refreshBtn();
      if (!d.clients.length && clients.length) { snapshot = []; sync(); }
      else { applyServer(d.clients); if (clients.some(function (c) { return !c.slug; })) sync(); }
    });
  }
  function loginOverlay() { document.documentElement.classList.remove('coach-authed');
    var o = document.createElement('div');
    o.id = 'coachLogin';
    o.style.cssText = 'position:fixed;inset:0;background:#020617;z-index:100;display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = '<div class="card" style="max-width:380px;width:100%"><h2><img src="https://zeev-sport.vercel.app/logo-red.jpg?v=20261227" alt="ZEEV NISSIM personal trainer" style="width:100%;max-width:300px;display:block;margin:0 auto 10px;border-radius:12px;background:#fff">🔒 כניסת מאמן</h2>' +
      '<p class="muted">הנתונים נשמרים בשרת ומוגנים בסיסמה שלך בלבד.</p>' +
      '<label>סיסמת מאמן</label><input type="password" id="coachPwInput" autocomplete="current-password">' +
      '<p><button class="green" id="coachPwBtn" style="width:100%">כניסה</button></p>' +
      '<p class="muted" id="coachPwErr"></p></div>';
    document.body.appendChild(o);
    function go() {
      var v = document.getElementById('coachPwInput').value;
      fetch(API + '/api/coach/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: v }) })
        .then(function (r) { if (!r.ok) throw new Error('סיסמה שגויה'); return r.json(); })
        .then(function () {
          sessionStorage.setItem('coachPw', v);
          document.getElementById('coachPwErr').textContent = 'טוען…';
          return loadFromServer();
        })
        .catch(function (e) { document.getElementById('coachPwErr').textContent = e.message; });
    }
    document.getElementById('coachPwBtn').onclick = go;
    document.getElementById('coachPwInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    document.getElementById('coachPwInput').focus();
  }
  if (pw()) {
    loadFromServer().catch(function () { sessionStorage.removeItem('coachPw'); loginOverlay(); });
  } else {
    loginOverlay();
  }
})();
