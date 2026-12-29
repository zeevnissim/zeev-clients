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
  function statusOf(w,key){if(key==='swim'&&w.swimming)return w.swimming;if(w[key])return w[key];var labels={strength:['כוח'],posture:['יציבה'],stretch:['מתיחות'],cardio:['ריצה-הליכה','ריצה/הליכה','ריצה','הליכה','אירובי'],swim:['שחייה','שחיה']}[key]||[];var parts=String(w.notes||'').split('|');for(var i=0;i<parts.length;i++){var p=parts[i].trim();for(var j=0;j<labels.length;j++){if(p.indexOf(labels[j]+':')===0)return p.slice(labels[j].length+1).trim();}}return '';} function markOf(v){if(!v)return '<span class="muted">—</span>';var s=String(v);if(s.indexOf('לא בוצע')>=0)return '<span style="color:#f87171;font-weight:800;font-size:18px" title="'+esc2(s)+'">✗</span>';if(s.indexOf('בוצע')>=0){var m=s.match(/\d+\s*\/\s*\d+/);return '<span style="color:#4ade80;font-weight:800;font-size:18px" title="'+esc2(s)+'">✓</span>'+(m?' <small>'+esc2(m[0])+'</small>':'');}return esc2(s);} function notesOf(w){var out=[];String(w.notes||'').split('|').forEach(function(part){var p=part.trim();if(!p)return;if(/^הערה/.test(p)){out.push(p.replace(/^הערה\s*/,'הערה '));return;}if(/^(כוח|יציבה|מתיחות|ריצה-הליכה|ריצה\/הליכה|ריצה|הליכה|אירובי|שחייה|שחיה)\s*:/.test(p))return;out.push(p);});var det=[];if(w.speed!=null&&w.speed!=='')det.push('מהירות '+w.speed);if(w.distance!=null&&w.distance!=='')det.push('מרחק '+w.distance);if(w.duration!=null&&w.duration!=='')det.push('משך '+w.duration);if(w.incline!=null&&w.incline!=='')det.push('שיפוע '+w.incline);if(det.length)out.push('ריצה-הליכה: '+det.join(', '));if(w.type&&String(w.type).indexOf('דיווח')<0&&out.join(' ').indexOf(w.type)<0)out.push(String(w.type));return out;} function fmtDate(d){var p=String(d||'').slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d||'');} function renderReports(){var byKey={},rows=[];clients.forEach(function(c){(c.workouts||[]).forEach(function(w){var key=c.name+'|'+String(w.date||'');var r=byKey[key];if(!r){r={name:c.name,date:w.date,strength:'',posture:'',stretch:'',cardio:'',swim:'',notes:[]};byKey[key]=r;rows.push(r);}['strength','posture','stretch','cardio','swim'].forEach(function(k){var v=statusOf(w,k);if(v)r[k]=v;});notesOf(w).forEach(function(n){if(r.notes.indexOf(n)<0)r.notes.push(n);});});});rows.sort(function(a,b){return String(b.date).localeCompare(String(a.date))||String(a.name).localeCompare(String(b.name),'he');});var h='<div class="card"><h2>✅ דוחות ביצוע</h2><p class="muted">רשימה אחת לפי תאריך. כל שורה היא יחידת אימון אחת או חלק ממנה — כמה נושאים באותה שורה אינם כמה אימונים. ✓ = בוצע, ✗ = לא בוצע, — = לא דווח.</p>';if(!rows.length)h+='<p class="muted">אין עדיין דיווחי ביצוע.</p>';else{h+='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;min-width:760px"><thead><tr>'+['תאריך','מתאמן','כוח','יציבה','מתיחות','ריצה-הליכה','שחייה','הערות'].map(function(x){return '<th style="text-align:right;padding:8px;border-bottom:2px solid #334155;white-space:nowrap">'+x+'</th>';}).join('')+'</tr></thead><tbody>';rows.forEach(function(r){h+='<tr><td style="padding:8px;border-bottom:1px solid #334155;white-space:nowrap">'+esc2(fmtDate(r.date))+'</td><td style="padding:8px;border-bottom:1px solid #334155;white-space:nowrap"><b>'+esc2(r.name)+'</b></td>'+['strength','posture','stretch','cardio','swim'].map(function(k){return '<td style="padding:8px;border-bottom:1px solid #334155;text-align:center">'+markOf(r[k])+'</td>';}).join('')+'<td style="padding:8px;border-bottom:1px solid #334155;min-width:180px;white-space:pre-wrap">'+(r.notes.length?esc2(r.notes.join(' | ')):'<span class="muted">—</span>')+'</td></tr>';});h+='</tbody></table></div>';}panel.innerHTML=h+'</div>';}function renderMetrics() {
    function renderMetrics(){var rows=[];clients.forEach(function (c) { (c.measures || []).forEach(function (m) { rows.push({ name: c.name, m: m }); }); });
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
