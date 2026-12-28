// Coach-only client category: תוכנית אישית / חדר כושר. Never sent to trainees
// (the trainee API returns only id/name/goal/plan/workouts/measures).
(function () {
  var CATS = ['תוכנית אישית', 'חדר כושר'];
  var filter = 'הכל';
  var seeded = {};
  function catOf(c) { return CATS.indexOf(c && c.category) > -1 ? c.category : ''; }
  function byId(id) { return (window.clients || []).find(function (c) { return String(c.id) === String(id); }); }
  function seed() {
    var changed = false;
    (window.clients || []).forEach(function (c) {
      if (!catOf(c) && !seeded[c.id] && /(חברון|מיכאל)/.test(c.name || '')) {
        c.category = 'תוכנית אישית'; seeded[c.id] = 1; changed = true;
      }
    });
    if (changed && window.save) save();
  }
  function options(sel) {
    return '<option value="">ללא קטגוריה</option>' + CATS.map(function (x) {
      return '<option' + (x === sel ? ' selected' : '') + '>' + x + '</option>';
    }).join('');
  }
  function enhance() {
    seed();
    var list = document.getElementById('list');
    if (!list) return;
    var old = document.getElementById('catTabs'); if (old) old.remove();
    var tabs = document.createElement('div');
    tabs.id = 'catTabs';
    tabs.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:10px 0';
    ['הכל'].concat(CATS).concat(['ללא קטגוריה']).forEach(function (name) {
      var n = (window.clients || []).filter(function (c) {
        return name === 'הכל' ? true : name === 'ללא קטגוריה' ? !catOf(c) : catOf(c) === name;
      }).length;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = name + ' (' + n + ')';
      b.className = filter === name ? '' : 'sec';
      b.onclick = function () { filter = name; render(); };
      tabs.appendChild(b);
    });
    list.parentNode.insertBefore(tabs, list);
    list.querySelectorAll('.client').forEach(function (card) {
      var m = /openClient\('([^']+)'\)/.exec(card.getAttribute('onclick') || '');
      var c = m && byId(m[1]); if (!c) return;
      var cat = catOf(c);
      if (filter !== 'הכל' && (filter === 'ללא קטגוריה' ? cat : cat !== filter)) { card.style.display = 'none'; return; }
      var row = document.createElement('div');
      row.style.cssText = 'margin-top:8px;display:flex;gap:8px;align-items:center';
      row.innerHTML = '<span class="badge">' + (cat || 'ללא קטגוריה') + '</span>' +
        '<label style="font-size:13px">קטגוריה (רק למאמן) <select>' + options(cat) + '</select></label>';
      var sel = row.querySelector('select');
      sel.onclick = function (e) { e.stopPropagation(); };
      sel.onchange = function (e) { e.stopPropagation(); c.category = sel.value; if (window.save) save(); render(); };
      card.appendChild(row);
    });
  }
  function enhanceDetail() {
    var c = window.cur && cur(); if (!c || document.getElementById('dCategory')) return;
    var lvl = document.getElementById('dLevel'); if (!lvl) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = '<label>קטגוריה (רק למאמן)</label><select id="dCategory">' + options(catOf(c)) + '</select>';
    lvl.parentNode.parentNode.appendChild(wrap);
    document.getElementById('dCategory').onchange = function () {
      c.category = this.value; if (window.save) save(); alert('הקטגוריה נשמרה');
    };
  }
  function enhanceForm() {
    var form = document.getElementById('addForm');
    if (!form || document.getElementById('newCategory')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = '<label>קטגוריה (רק למאמן)</label><select id="newCategory">' + options('') + '</select>';
    form.querySelector('.grid').appendChild(wrap);
    form.addEventListener('submit', function () {
      var v = document.getElementById('newCategory').value;
      setTimeout(function () {
        var c = (window.clients || [])[clients.length - 1];
        if (c && v) { c.category = v; if (window.save) save(); render(); }
      }, 0);
    }, true);
  }
  var origRender = window.render;
  if (origRender) window.render = function () { origRender(); enhanceForm(); enhance(); };
  var origDetail = window.renderDetail;
  if (origDetail) window.renderDetail = function () { origDetail(); enhanceDetail(); };
  enhanceForm(); enhance();
})();
