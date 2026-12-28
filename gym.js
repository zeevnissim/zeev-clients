// Coach-only gym program builder: muscles -> machine exercises -> sets/reps/weight.
// Saved per client on the server; the trainee sees the infographic + done/not-done list.
(function () {
  var API = 'https://zeev-clients-api.zeev182.workers.dev';
  var CATALOG = [
    ['חזה', '#e11d48', ['לחיצת חזה במכונה', 'פרפר במכונה (Pec Deck)', 'לחיצת חזה בשיפוע במכונה', 'מקבילים בסיוע']],
    ['גב', '#2563eb', ['פולי עליון', 'חתירה בישיבה בכבל', 'חתירה במכונה', 'פולאובר בכבל']],
    ['רגליים', '#059669', ['לחיצת רגליים', 'פשיטת ברכיים', 'כפיפת ברכיים בישיבה', 'הרחקת ירכיים', 'קירוב ירכיים', 'עליות תאומים במכונה']],
    ['כתפיים', '#d97706', ['לחיצת כתפיים במכונה', 'הרחקה לצדדים במכונה', 'הרחקה לאחור במכונה', 'משיכת חבל לפנים']],
    ['יד קדמית', '#7c3aed', ['כפיפת מרפקים במכונה', 'כפיפות מרפקים בכבל', 'כפיפות בפטישים']],
    ['יד אחורית', '#db2777', ['פשיטת מרפקים בכבל', 'פשיטה מעל הראש בכבל', 'מקבילים במכונה']],
    ['בטן', '#0891b2', ['כפיפות בטן במכונה', 'רוטציה במכונה', 'הרמת ברכיים בכיסא', 'פלאנק']]
  ];
  function pw() { return sessionStorage.getItem('coachPw') || ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function machineImg(name, color) {
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='110'><rect width='160' height='110' rx='12' fill='#0f172a'/>" +
      "<rect x='18' y='18' width='10' height='74' rx='4' fill='" + color + "'/><rect x='132' y='18' width='10' height='74' rx='4' fill='" + color + "'/>" +
      "<rect x='18' y='14' width='124' height='8' rx='4' fill='#e2e8f0'/><rect x='58' y='62' width='44' height='10' rx='5' fill='#e2e8f0'/>" +
      "<rect x='74' y='72' width='12' height='22' fill='#94a3b8'/><circle cx='80' cy='44' r='13' fill='none' stroke='" + color + "' stroke-width='6'/>" +
      "<rect x='34' y='30' width='16' height='34' rx='3' fill='#334155'/><rect x='110' y='30' width='16' height='34' rx='3' fill='#334155'/>" +
      "<text x='80' y='106' font-size='10' fill='#fff' text-anchor='middle' font-family='Arial'>GYM</text></svg>";
    return '<img alt="' + esc(name) + '" style="width:100%;height:86px;object-fit:cover;border-radius:10px" src="data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '">';
  }
  var panel, clientSel, body, status;
  function currentClient() { return (window.clients || []).find(function (c) { return String(c.id) === String(clientSel.value); }); }
  function renderCatalog(saved) {
    var map = {};
    (saved || []).forEach(function (it) { map[it.muscle + '|' + it.exercise] = it; });
    body.innerHTML = CATALOG.map(function (g) {
      var cards = g[2].map(function (ex) {
        var it = map[g[0] + '|' + ex] || {};
        return '<div class="card" style="padding:10px">' + machineImg(ex, g[1]) +
          '<label style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" class="gym-pick" data-muscle="' + esc(g[0]) + '" data-ex="' + esc(ex) + '"' + (it.exercise ? ' checked' : '') + '> <b>' + esc(ex) + '</b></label>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px">' +
          '<label>סטים<input type="number" min="1" class="gym-sets" value="' + esc(it.sets || 3) + '"></label>' +
          '<label>חזרות<input type="number" min="1" class="gym-reps" value="' + esc(it.reps || 12) + '"></label>' +
          '<label>משקל ק״ג<input type="number" min="0" step="0.5" class="gym-weight" value="' + esc(it.weight || '') + '"></label></div></div>';
      }).join('');
      return '<h3 style="color:' + g[1] + ';margin:18px 0 8px">' + esc(g[0]) + '</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px">' + cards + '</div>';
    }).join('');
  }
  function load() {
    var c = currentClient(); if (!c) { renderCatalog([]); return; }
    status.textContent = 'טוען תוכנית של ' + c.name + '...';
    fetch(API + '/api/coach/clients/' + encodeURIComponent(c.id) + '/gym', { headers: { 'X-Coach': pw() } })
      .then(function (r) { return r.json(); })
      .then(function (d) { renderCatalog(d.items || []); status.textContent = (d.items || []).length ? 'נטענה תוכנית קיימת ל' + c.name : 'אין עדיין תוכנית ל' + c.name + ' — בחר תרגילים ושמור'; })
      .catch(function () { renderCatalog([]); status.textContent = 'שגיאת טעינה'; });
  }
  function save() {
    var c = currentClient(); if (!c) { alert('בחר לקוח'); return; }
    var items = [];
    body.querySelectorAll('.gym-pick:checked').forEach(function (cb) {
      var card = cb.closest('.card');
      items.push({ muscle: cb.dataset.muscle, exercise: cb.dataset.ex,
        sets: Number(card.querySelector('.gym-sets').value) || 3,
        reps: Number(card.querySelector('.gym-reps').value) || 12,
        weight: card.querySelector('.gym-weight').value === '' ? null : Number(card.querySelector('.gym-weight').value) });
    });
    status.textContent = 'שומר...';
    fetch(API + '/api/coach/clients/' + encodeURIComponent(c.id) + '/gym', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Coach': pw() }, body: JSON.stringify({ items: items })
    }).then(function (r) { return r.json(); }).then(function (d) {
      status.textContent = d.ok ? 'נשמר ל' + c.name + ': ' + items.length + ' תרגילים. האינפוגרפיקה ורשימת הביצוע מופיעות אצל הלקוח.' : 'שגיאת שמירה';
    }).catch(function () { status.textContent = 'שגיאת שמירה'; });
  }
  function build() {
    var tabs = document.getElementById('coachTabs');
    if (!tabs || document.getElementById('gymTabBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'gymTabBtn'; btn.type = 'button'; btn.textContent = '🏋️ חדר כושר';
    tabs.appendChild(btn);
    panel = document.createElement('section');
    panel.id = 'gymPanel'; panel.className = 'card'; panel.style.display = 'none';
    panel.innerHTML = '<h2>🏋️ חדר כושר — בניית תוכנית לפי שרירים</h2>' +
      '<p class="muted">בחר לקוח, סמן תרגילים בכל שריר והגדר סטים, חזרות ומשקל. בשמירה התוכנית מופיעה אצל הלקוח כאינפוגרפיקה בריבוע התוכנית שלי, עם רשימת בוצע / לא בוצע.</p>' +
      '<label>לקוח <select id="gymClient"></select></label> <button type="button" id="gymSave">שמור תוכנית ללקוח</button>' +
      '<p id="gymStatus" class="muted"></p><div id="gymBody"></div>';
    var main = document.querySelector('main') || document.body;
    main.appendChild(panel);
    clientSel = panel.querySelector('#gymClient'); body = panel.querySelector('#gymBody'); status = panel.querySelector('#gymStatus');
    panel.querySelector('#gymSave').onclick = save;
    clientSel.onchange = load;
    btn.onclick = function () {
      var show = panel.style.display === 'none';
      panel.style.display = show ? 'block' : 'none';
      if (show) {
        var list = (window.clients || []).slice().sort(function (a, b) {
          return (b.category === 'חדר כושר') - (a.category === 'חדר כושר');
        });
        clientSel.innerHTML = list.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.category ? ' · ' + esc(c.category) : '') + '</option>'; }).join('');
        if (window.curId) clientSel.value = window.curId;
        load();
        panel.scrollIntoView({ behavior: 'smooth' });
      }
    };
  }
  var iv = setInterval(function () { build(); if (document.getElementById('gymTabBtn')) clearInterval(iv); }, 500);
  setTimeout(function () { clearInterval(iv); }, 30000);
})();
