// Coach-only gym builder: muscles tabs -> compact exercise list (machines, dumbbells, Olympic bar).
// Only exercises the coach picks are saved and shown to that client.
(function () {
  var API = 'https://zeev-clients-api.zeev182.workers.dev';
  var M = 'מכונה', D = 'משקולות יד', B = 'מוט אולימפי', C = 'כבל', W = 'משקל גוף';
  var CATALOG = [
    ['חזה', '#e11d48', [['לחיצת חזה במכונה', M], ['פרפר במכונה (Pec Deck)', M], ['לחיצת חזה בשיפוע במכונה', M], ['מקבילים בסיוע', M], ['לחיצת חזה במשקולות יד', D], ['לחיצת חזה בשיפוע במשקולות יד', D], ['פרפר במשקולות יד', D], ['לחיצת חזה במוט אולימפי', B], ['לחיצת חזה בשיפוע במוט אולימפי', B], ['שכיבות סמיכה', W], ['שכיבות סמיכה בשיפוע', W], ['מקבילים במשקל גוף', W]]],
    ['גב', '#2563eb', [['פולי עליון', C], ['חתירה בישיבה בכבל', C], ['חתירה במכונה', M], ['פולאובר בכבל', C], ['חתירה במשקולת יד', D], ['חתירה בשכיבה במשקולות יד', D], ['דדליפט במוט אולימפי', B], ['חתירה במוט אולימפי', B], ['מתח בסיוע', M], ['מתח', W], ['מתח באחיזה צרה', W], ['חתירה הפוכה', W]]],
    ['רגליים', '#059669', [['לחיצת רגליים', M], ['פשיטת ברכיים', M], ['כפיפת ברכיים בישיבה', M], ['הרחקת ירכיים', M], ['קירוב ירכיים', M], ['עליות תאומים במכונה', M], ['סקוואט גביע במשקולת יד', D], ['לאנג׳ים במשקולות יד', D], ['דדליפט רומני במשקולות יד', D], ['סקוואט במוט אולימפי', B], ['דדליפט רומני במוט אולימפי', B], ['היפ טראסט במוט אולימפי', B], ['סקוואט במשקל גוף', W], ['לאנג׳ים במשקל גוף', W], ['גשר ישבן', W], ['עליות תאומים בעמידה', W]]],
    ['כתפיים', '#d97706', [['לחיצת כתפיים במכונה', M], ['הרחקה לצדדים במכונה', M], ['הרחקה לאחור במכונה', M], ['משיכת חבל לפנים', C], ['לחיצת כתפיים במשקולות יד', D], ['הרחקה לצדדים במשקולות יד', D], ['הרחקה לאחור במשקולות יד', D], ['לחיצת כתפיים במוט אולימפי', B], ['חתירה זקופה במוט אולימפי', B], ['שכיבות סמיכה פייק', W], ['עמידת ידיים ליד קיר', W], ['הרחקות Y בשכיבה', W]]],
    ['יד קדמית', '#7c3aed', [['כפיפת מרפקים במכונה', M], ['כפיפות מרפקים בכבל', C], ['כפיפות מרפקים במשקולות יד', D], ['כפיפות בפטישים', D], ['כפיפות מרוכזות במשקולת יד', D], ['כפיפת מרפקים במוט אולימפי', B], ['כפיפת מרפקים במוט EZ', B], ['מתח באחיזה תחתית', W], ['כפיפות מרפקים בטבעות', W]]],
    ['יד אחורית', '#db2777', [['פשיטת מרפקים בכבל', C], ['פשיטה מעל הראש בכבל', C], ['מקבילים במכונה', M], ['פשיטת מרפקים במשקולת יד מעל הראש', D], ['קיקבק במשקולת יד', D], ['לחיצת חזה צרה במוט אולימפי', B], ['פשיטת מרפקים בשכיבה במוט אולימפי', B], ['מקבילים על ספסל', W], ['שכיבות סמיכה צרות', W], ['פשיטות מרפקים על קיר', W]]],
    ['בטן', '#0891b2', [['כפיפות בטן במכונה', M], ['רוטציה במכונה', M], ['הרמת ברכיים בכיסא', M], ['פלאנק', W], ['כפיפות בטן', W], ['הרמת רגליים בשכיבה', W], ['מטפס הרים', W], ['דד באג', W], ['כפיפות בטן עם משקולת יד', D], ['רוטציה רוסית עם משקולת יד', D], ['כפיפות צד במשקולת יד', D]]]
  ];
  function pw() { return sessionStorage.getItem('coachPw') || ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(type, color) {
    var inner = '';
    if (type === D) inner = "<rect x='8' y='20' width='8' height='24' rx='2' fill='" + color + "'/><rect x='18' y='16' width='8' height='32' rx='2' fill='#e2e8f0'/><rect x='26' y='28' width='28' height='8' fill='#94a3b8'/><rect x='54' y='16' width='8' height='32' rx='2' fill='#e2e8f0'/><rect x='64' y='20' width='8' height='24' rx='2' fill='" + color + "'/>";
    else if (type === B) inner = "<rect x='4' y='30' width='72' height='5' fill='#e2e8f0'/><rect x='12' y='12' width='9' height='42' rx='2' fill='" + color + "'/><rect x='23' y='18' width='7' height='30' rx='2' fill='#334155'/><rect x='59' y='12' width='9' height='42' rx='2' fill='" + color + "'/><rect x='50' y='18' width='7' height='30' rx='2' fill='#334155'/>";
    else if (type === W) inner = "<circle cx='40' cy='14' r='7' fill='" + color + "'/><path d='M40 22 L40 40 M22 30 L58 30 M40 40 L28 56 M40 40 L52 56' stroke='#e2e8f0' stroke-width='6' stroke-linecap='round' fill='none'/>";    else inner = "<rect x='10' y='10' width='7' height='46' rx='3' fill='" + color + "'/><rect x='63' y='10' width='7' height='46' rx='3' fill='" + color + "'/><rect x='10' y='8' width='60' height='6' rx='3' fill='#e2e8f0'/><rect x='28' y='40' width='24' height='7' rx='3' fill='#e2e8f0'/><circle cx='40' cy='27' r='8' fill='none' stroke='" + color + "' stroke-width='5'/>";
    else inner = "<rect x='10' y='10' width='7' height='46' rx='3' fill='" + color + "'/><rect x='63' y='10' width='7' height='46' rx='3' fill='" + color + "'/><rect x='10' y='8' width='60' height='6' rx='3' fill='#e2e8f0'/><rect x='28' y='40' width='24' height='7' rx='3' fill='#e2e8f0'/><circle cx='40' cy='27' r='8' fill='none' stroke='" + color + "' stroke-width='5'/>"; var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='80' height='64'><rect width='80' height='64' rx='9' fill='#0f172a'/>" + inner + '</svg>';
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='80' height='64'><rect width='80' height='64' rx='9' fill='#0f172a'/>" + inner + '</svg>'; return '<img alt="" style="width:56px;height:45px;border-radius:8px;flex:none" src="data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '">';
  }
  var panel, clientSel, body, status, active = 0, state = {};
  function currentClient() { return (window.clients || []).find(function (c) { return String(c.id) === String(clientSel.value); }); }
  function syncState() {
    body.querySelectorAll('.gym-row').forEach(function (row) {
      var cb = row.querySelector('.gym-pick');
      state[cb.dataset.muscle + '|' + cb.dataset.ex] = { muscle: cb.dataset.muscle, exercise: cb.dataset.ex, checked: cb.checked,
        sets: Number(row.querySelector('.gym-sets').value) || 3, reps: Number(row.querySelector('.gym-reps').value) || 12,
        weight: row.querySelector('.gym-weight').value === '' ? null : Number(row.querySelector('.gym-weight').value) };
    });
  }
  function render() {
    var counts = CATALOG.map(function (g) { return Object.keys(state).filter(function (k) { return state[k].checked && state[k].muscle === g[0]; }).length; });
    var tabs = CATALOG.map(function (g, i) {
      return '<button type="button" class="gym-mtab" data-i="' + i + '" style="padding:6px 10px;border-radius:999px;' + (i === active ? 'background:' + g[1] + ';color:#fff;' : '') + '">' + esc(g[0]) + (counts[i] ? ' (' + counts[i] + ')' : '') + '</button>';
    }).join('');
    var g = CATALOG[active];
    var rows = g[2].map(function (ex) {
      var it = state[g[0] + '|' + ex[0]] || {};
      return '<div class="gym-row" style="display:flex;align-items:center;gap:8px;padding:5px 6px;border-top:1px solid #e5e7eb">' + icon(ex[1], g[1]) +
        '<label style="flex:1;min-width:150px;display:flex;gap:6px;align-items:center"><input type="checkbox" class="gym-pick" data-muscle="' + esc(g[0]) + '" data-ex="' + esc(ex[0]) + '"' + (it.checked ? ' checked' : '') + '> <span><b>' + esc(ex[0]) + '</b> <small class="muted">' + esc(ex[1]) + '</small></span></label>' +
        '<label style="font-size:12px">סטים <input type="number" min="1" class="gym-sets" style="width:52px" value="' + esc(it.sets || 3) + '"></label>' +
        '<label style="font-size:12px">חזרות <input type="number" min="1" class="gym-reps" style="width:56px" value="' + esc(it.reps || 12) + '"></label>' +
        '<label style="font-size:12px">ק״ג <input type="number" min="0" step="0.5" class="gym-weight" style="width:62px" value="' + esc(it.weight == null ? '' : it.weight) + '"></label></div>';
    }).join('');
    body.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">' + tabs + '</div><div>' + rows + '</div>';
    body.querySelectorAll('.gym-mtab').forEach(function (b) { b.onclick = function () { syncState(); active = Number(b.dataset.i); render(); }; });
    body.querySelectorAll('.gym-pick').forEach(function (cb) { cb.onchange = function () { syncState(); render(); }; });
  }
  function load() {
    var c = currentClient(); state = {};
    if (!c) { render(); return; }
    status.textContent = 'טוען תוכנית של ' + c.name + '...';
    fetch(API + '/api/coach/clients/' + encodeURIComponent(c.id) + '/gym', { headers: { 'X-Coach': pw() } })
      .then(function (r) { return r.json(); })
      .then(function (d) { (d.items || []).forEach(function (it) { state[it.muscle + '|' + it.exercise] = Object.assign({ checked: true }, it); }); render(); status.textContent = (d.items || []).length ? 'נטענה תוכנית קיימת ל' + c.name : 'אין עדיין תוכנית ל' + c.name + ' — בחר תרגילים ושמור'; })
      .catch(function () { render(); status.textContent = 'שגיאת טעינה'; });
  }
  function save() {
    var c = currentClient(); if (!c) { alert('בחר לקוח'); return; }
    syncState();
    var items = Object.keys(state).filter(function (k) { return state[k].checked; }).map(function (k) { var it = state[k]; return { muscle: it.muscle, exercise: it.exercise, sets: it.sets, reps: it.reps, weight: it.weight }; });
    status.textContent = 'שומר...';
    fetch(API + '/api/coach/clients/' + encodeURIComponent(c.id) + '/gym', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Coach': pw() }, body: JSON.stringify({ items: items }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { status.textContent = d.ok ? 'נשמר ל' + c.name + ': ' + items.length + ' תרגילים נבחרים. רק הם מופיעים אצל הלקוח.' : 'שגיאת שמירה'; })
      .catch(function () { status.textContent = 'שגיאת שמירה'; });
  }
  function renderPickList() { var box = panel && panel.querySelector('#gymPickList'); if (!box) return; var gymClients = (window.clients || []).filter(function (c) { return c.category === 'חדר כושר'; }); box.innerHTML = '<h3>לקוחות חדר כושר — בחר לקוח לבניית תוכנית</h3>' + (gymClients.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' + gymClients.map(function (c) { return '<button type="button" class="gym-client-pick" data-id="' + esc(c.id) + '">👤 ' + esc(c.name) + '</button>'; }).join('') + '</div>' : '<p class="muted">אין עדיין לקוחות שהוגדרו חדר כושר. סמן קטגוריה חדר כושר ללקוח ברשימת המתאמנים.</p>'); box.querySelectorAll('.gym-client-pick').forEach(function (b) { b.onclick = function () { clientSel.value = b.dataset.id; load(); status.textContent = 'בונה תוכנית ל' + b.textContent.replace('👤 ', '') + ' — בחר תרגילים לפי שרירים ושמור'; body.scrollIntoView({ behavior: 'smooth' }); }; }); } function openGymBuilder() { build(); if (!panel) { alert('טוען מאגר תרגילים, נסה שוב בעוד רגע'); return; } document.body.appendChild(panel); panel.style.cssText = 'display:block;position:fixed;inset:0;z-index:99999;overflow:auto;background:#fff;color:#111;padding:16px;margin:0'; if (!panel.querySelector('#gymCloseBtn')) { var cb = document.createElement('button'); cb.type = 'button'; cb.id = 'gymCloseBtn'; cb.textContent = '✕ סגור'; cb.style.cssText = 'float:left;background:#dc2626;color:#fff;font-weight:800;padding:8px 14px'; cb.onclick = function () { panel.style.display = 'none'; }; panel.prepend(cb); } renderPickList(); if (window.currentId && clientSel) clientSel.value = window.currentId; render(); load(); panel.scrollTop = 0; } window.openGymBuilder = openGymBuilder; function injectBuildBtn() { document.querySelectorAll('button').forEach(function (b) { var t = (b.textContent || '').trim(); if ((t.indexOf('שמירת תוכנית') > -1 || t.indexOf('שמירת התוכנית') > -1) && !b.dataset.gymBuild) { b.dataset.gymBuild = '1'; var nb = document.createElement('button'); nb.type = 'button'; nb.id = 'gymBuildBtn'; nb.textContent = '🏋️ בניית תוכנית'; nb.style.cssText = 'background:#dc2626;color:#fff;font-weight:800;margin-inline-start:8px'; nb.onclick = openGymBuilder; b.after(nb); } }); } function build() {
    function build() { var tabs = document.getElementById('coachTabs');
    if (!tabs || document.getElementById('gymTabBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'gymTabBtn'; btn.type = 'button'; btn.dataset.tab = 'gym'; btn.textContent = '🏋️ חדר כושר — טיפול בלקוחות'; btn.style.cssText = 'background:#dc2626;color:#fff;font-weight:800;border:2px solid #fff;box-shadow:0 0 0 2px #dc2626';
    tabs.insertBefore(btn, tabs.children[1] || null);
    panel = document.createElement('section');
    panel.id = 'gymPanel'; panel.className = 'card'; panel.style.display = 'none';
    panel.innerHTML = '<h2>🏋️ חדר כושר — בניית תוכנית לפי שרירים</h2>' +
      '<p class="muted">מכונות, משקולות יד, מוט אולימפי ומשקל גוף. בחר לקוח, עבור בין שרירים, סמן רק את התרגילים עבורו והגדר סטים, חזרות ומשקל.</p>' +
      '<div id="gymPickList"></div><label>לקוח <select id="gymClient"></select></label> <button type="button" id="gymSave">שמור תוכנית ללקוח</button>' +
      '<p id="gymStatus" class="muted"></p><div id="gymBody"></div>';
    tabs.after(panel);
    clientSel = panel.querySelector('#gymClient'); body = panel.querySelector('#gymBody'); status = panel.querySelector('#gymStatus');
    panel.querySelector('#gymSave').onclick = save;
    clientSel.onchange = load; tabs.addEventListener('click', function (e) { if (e.target !== btn && panel) panel.style.display = 'none'; });
    btn.onclick = function () {
      var show = panel.style.display === 'none';
      panel.style.display = show ? 'block' : 'none'; ['home','detail','coachTabPanel'].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = show ? 'none' : ''; }); if (!show) { var home = document.getElementById('home'); if (home) home.style.display = ''; }
      if (show) {
        var list = (window.clients || []).slice().sort(function (a, b) { return (b.category === 'חדר כושר') - (a.category === 'חדר כושר'); });
        clientSel.innerHTML = list.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.category ? ' · ' + esc(c.category) : '') + '</option>'; }).join('');
        if (window.curId) clientSel.value = window.curId;
        renderPickList(); load(); panel.scrollIntoView({ behavior: 'smooth' });
      }
    };
  }
  setInterval(function () { try { injectBuildBtn(); } catch (e) {} try { build(); } catch (e) {} }, 1000);
  build();
})();
