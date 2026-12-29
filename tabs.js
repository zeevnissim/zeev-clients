// Coach tabs: clients list / performance reports / metrics
(function () {
  var main = document.querySelector('main');
  var home = document.getElementById('home');
  var detail = document.getElementById('detail');
  if (!main || !home || document.getElementById('coachTabs')) return;
  var bar = document.createElement('div');
  bar.id = 'coachTabs';
  bar.style.cssText = 'display:flex;gap:8px;margin:14px 0;flex-wrap:wrap';
  var tabs = [['list', '👥 רשימת מתאמנים'], ['reports', '✅ דוחות ביצוע'], ['metrics', '📏 מדדים']];
  var panel = document.createElement('section');
  panel.id = 'coachTabPanel'; panel.style.display = 'none';
  function esc2(x) { return typeof esc === 'function' ? esc(x) : String(x == null ? '' : x); }
  function reportText(w) {
    if (w.notes && w.notes.indexOf('הערה') >= 0) { return esc2(w.notes).split(' | ').join('<br>'); }    if (w.cardio || w.strength || w.stretch || w.posture || w.swimming) {
      var p = [];
      p.push('🏃 אירובי: ' + (w.cardio ? w.cardio + (w.speed != null ? ' · מהירות ' + w.speed : '') + (w.distance != null ? ' · מרחק ' + w.distance + ' מטר' : '') + (w.incline != null ? ' · שיפוע ' + w.incline : '') + (w.duration != null ? ' · זמן ' + w.duration + ' דק׳' : '') : '—'));
      p.push('🏋️ כוח: ' + (w.strength || '—'));
      p.push('🧘 מתיחות: ' + (w.stretch || '—'));
      p.push('🧍 יציבה: ' + (w.posture || '—'));
      return p.join('<br>');
    }
    return esc2((w.type || '') + (w.notes ? ' · ' + w.notes : ''));
  }
  function renderReports() {
    var rows = [];
    clients.forEach(function (c) { (c.workouts || []).forEach(function (w) { rows.push({ name: c.name, w: w }); }); });
    rows.sort(function (a, b) { return String(b.w.date).localeCompare(String(a.w.date)); });
    var h = '<div class="card"><h2>✅ דוחות ביצוע</h2>';
    if (!rows.length) h += '<p class="muted">אין עדיין דיווחי ביצוע.</p>';
    rows.forEach(function (r) {
      h += '<div style="border-top:1px solid #334155;padding:10px 0"><b>' + esc2(r.name) + '</b> <span class="muted">' + esc2(r.w.date) + '</span><div>' + reportText(r.w) + '</div></div>';
    });
    panel.innerHTML = h + '</div>';
  }
  function renderMetrics() {
    var rows = [];
    clients.forEach(function (c) { (c.measures || []).forEach(function (m) { rows.push({ name: c.name, m: m }); }); });
    rows.sort(function (a, b) { return String(b.m.date).localeCompare(String(a.m.date)); });
    var h = '<div class="card"><h2>📏 מדדים</h2>';
    if (!rows.length) h += '<p class="muted">אין עדיין מדידות.</p>';
    else {
      h += '<div style="overflow-x:auto"><table><tr><th>מתאמן</th><th>תאריך</th><th>משקל</th><th>% שומן</th><th>מותן</th><th>חזה</th><th>ירכיים</th><th>זרוע</th><th>ירך</th></tr>';
      rows.forEach(function (r) {
        var m = r.m, v = function (x) { return x == null ? '—' : x; };
        h += '<tr><td>' + esc2(r.name) + '</td><td>' + esc2(m.date) + '</td><td>' + v(m.weight) + '</td><td>' + v(m.fat) + '</td><td>' + v(m.waist) + '</td><td>' + v(m.chest) + '</td><td>' + v(m.hips) + '</td><td>' + v(m.arm) + '</td><td>' + v(m.thigh) + '</td></tr>';
      });
      h += '</table></div>';
    }
    panel.innerHTML = h + '</div>';
  }
  function select(id) {
    Array.prototype.forEach.call(bar.children, function (b) {
      var on = b.dataset.tab === id;
      b.style.background = on ? '#0284c7' : '#1e293b';
      b.style.color = '#fff';
    });
    if (id === 'list') {
      panel.style.display = 'none';
      if (detail && !detail.classList.contains('hidden') && currentId) { home.style.display = 'none'; detail.style.display = ''; }
      else { home.classList.remove('hidden'); home.style.display = ''; if (detail) { detail.classList.add('hidden'); detail.style.display = ''; } }
    } else {
      home.style.display = 'none';
      if (detail) detail.style.display = 'none';
      panel.style.display = '';
      if (id === 'reports') renderReports(); else renderMetrics();
    }
  }
  tabs.forEach(function (t) {
    var b = document.createElement('button');
    b.textContent = t[1]; b.dataset.tab = t[0];
    b.style.cssText = 'flex:1;padding:12px;border:1px solid #334155;border-radius:12px;background:#1e293b;color:#fff;font-weight:bold;cursor:pointer';
    b.onclick = function () { select(t[0]); };
    bar.appendChild(b);
  });
  main.insertBefore(panel, main.firstChild);
  main.insertBefore(bar, main.firstChild);
  select('list');
})();
