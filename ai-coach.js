// Coach-only AI tools: workout-plan infographic + posture analysis infographic.
// Loaded only on the coach page (index.html), never on trainee report pages.
// The section stays hidden until the coach login overlay is gone.
(function () {
  var POSTURE = [
    ['לורדוזיס (קשת מותנית מוגברת)', 'מקרבי הירך, זוקפי הגב התחתון', 'בטן עמוקה, ישבן (גלוטאוס)', 'חיזוק ליבה וישבן, מתיחת מקרבי ירך, הטיית אגן לאחור'],
    ['קיפוזיס (גב עליון מעוגל)', 'חזה, כתף קדמית, צוואר קדמי', 'גב עליון, מקרבי שכמות, זוקפי גב', 'חתירות, פתיחת חזה, הארכת גב עליון'],
    ['סקוליוזיס (עקמת צידית)', 'צד אחד של הגו והאגן (לפי כיוון העקמת)', 'הצד הנגדי של הגו והליבה', 'עבודה חד-צדדית מאוזנת, ליבה אנטי-רוטציה, מעקב מקצועי'],
    ['כתפיים מעוגלות קדימה', 'חזה גדול/קטן, כתף קדמית', 'מקרבי שכמות, מסובבי כתף חיצוניים', 'חתירה, פייס-פול, מתיחת חזה בדלת'],
    ['ראש קדמי (Forward Head)', 'צוואר קדמי-צידי, טרפז עליון', 'מכופפי צוואר עמוקים, מקרבי שכמות', 'צ׳ין-טאק, חיזוק צוואר עמוק, הפסקות מסך'],
    ['אגן מוטה קדימה', 'מקרבי ירך, זוקפי גב תחתון', 'בטן, ישבן, המסטרינג', 'גשר ישבן, מתיחת מקרבי ירך, ליבה'],
    ['אגן מוטה אחורה', 'המסטרינג, בטן, ישבן', 'מקרבי ירך, זוקפי גב', 'חיזוק מקרבי ירך וזוקפים, מוביליות אגן'],
    ['ברכיים פנימה (ולגוס)', 'מקרבי ירך, סובב פנימי', 'ישבן צידי (גלוטאוס מדיוס), סובבים חיצוניים', 'הרחקת ירך, סקוואט עם גומייה, שליטת ברך'],
    ['ברכיים החוצה (וארוס)', 'מרחיקי ירך, רצועה צידית (ITB)', 'מקרבי ירך, שרירי שוק פנימיים', 'קירוב ירך, איזון עומס כף רגל'],
    ['כף רגל שטוחה', 'שוק צידית, מקרבי קרסול', 'קשת כף רגל, שוק אחורית-פנימית, ישבן צידי', 'חיזוק קשת, עמידה על רגל אחת, גלוטאוס'],
    ['קשת כף רגל גבוהה', 'שרירי כף רגל, שוק אחורית', 'מייצבי קרסול, שוק קדמית', 'מוביליות קרסול, איזון, הנעלה מתאימה'],
    ['חוסר איזון שרירי כללי', 'קבוצות דומיננטיות (לפי בדיקה)', 'קבוצות חלשות/מעוכבות (לפי בדיקה)', 'אימון סימטרי, חד-צדדי, מעקב עומסים'],
    ['שכמות בולטות (כנפיים)', 'חזה קטן, כתף קדמית', 'סראטוס קדמי, טרפז תחתון', 'פוש-אפ פלוס, חיזוק סראטוס'],
    ['ברכיים נעולות לאחור (היפר-אקסטנציה)', 'ארבע-ראשי, שוק אחורית', 'המסטרינג, ישבן, ליבה', 'שליטת ברך רכה, חיזוק אחורי ירך'],
    ['אי-סימטריה בכתפיים/אגן', 'צד גבוה/דומיננטי', 'צד נמוך/חלש', 'עבודה חד-צדדית, בדיקת הרגלי נשיאה וישיבה'],
    ['הסטת אגן צידית (Hip Shift)', 'מקרבי ירך בצד אחד, גב צידי', 'ישבן צידי בצד הנגדי, ליבה', 'סקוואט מבוקר, חיזוק גלוטאוס חד-צדדי'],
    ['מוביליות קרסול מוגבלת', 'שוק אחורית (סולאוס/גסטרו)', 'שוק קדמית, מייצבי קרסול', 'מתיחת שוק, דורסיפלקשן לקיר, הגבהת עקב זמנית'],
    ['נוקשות גב עליון (טורקלית)', 'חזה, גב עליון שטחי', 'זוקפי גב עליון, מקרבי שכמות', 'רוטציות טורקליות, פתיחת חזה על גליל']
  ];
  function el(tag, css, html) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var cardCss = 'background:#1e293b;border:1px solid #334155;border-radius:16px;padding:16px;margin:16px 0;color:#e2e8f0';
  var btnCss = 'padding:12px 16px;border:0;border-radius:12px;background:#dc2626;color:#fff;font-weight:bold;cursor:pointer;margin:6px 0 6px 8px;width:auto';
  var inputCss = 'width:100%;padding:10px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#e2e8f0;margin:6px 0;box-sizing:border-box;font-family:Arial,sans-serif';
  var wrap = el('section', '', '');
  wrap.id = 'aiCoachTools';
  wrap.style.display = 'none';
  // ---- 1) Plan infographic ----
  var planCard = el('div', cardCss);
  planCard.innerHTML = '<h2 style="margin-top:0">🤖 עבודה עם AI — תוכנית לאינפוגרפיקה (רק למאמן)</h2>' +
    '<p>רשום תוכנית אימון בטקסט חופשי (שורה לכל תרגיל), וה-AI יעצב אותה כאינפוגרפיקה עם הלוגו שלך — להורדה, לשיתוף, ולצירוף כחומר למתאמן אם תבחר.</p>';
  var planName = el('input', inputCss); planName.placeholder = 'שם המתאמן (למשל: מתאמן בדיקה)';
  var planTitle = el('input', inputCss); planTitle.placeholder = 'כותרת התוכנית (למשל: תוכנית כוח — שבוע 1)';
  var planText = el('textarea', inputCss + ';min-height:150px');
  planText.placeholder = 'דוגמה:\nסקוואט 4x8\nלחיצת חזה 3x10\nחתירה 3x12\nריצה 20 דקות\nפלאנק 3x45 שניות';
  var planBtn = el('button', btnCss, '✨ הפק אינפוגרפיקה');
  var planOut = el('div', 'margin-top:10px');
  var planClear = el('button', btnCss + ';background:#475569', '🧹 נקה'); planClear.onclick = function () { clearAll(); }; planCard.append(planName, planTitle, planText, planBtn, planClear, planOut);
  // ---- 2) Posture analysis ----
  var postCard = el('div', cardCss);
  postCard.innerHTML = '<h2 style="margin-top:0">🧍 יציבה — ניתוח תנועתי ואיזון (רק למאמן)</h2>' +
    '<p>סמן את כל ליקויי היציבה שזיהית, וה-AI יציג ניתוח: איפה חזק/מקוצר (להאריך), איפה חלש (לחזק ולקצר), ודגשי אימון — כאינפוגרפיקה.</p>';
  var postName = el('input', inputCss); postName.placeholder = 'שם המתאמן';
  var checks = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin:10px 0');
  POSTURE.forEach(function (p, i) {
    var lab = el('label', 'background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px;cursor:pointer;display:flex;gap:8px;align-items:center');
    lab.innerHTML = '<input type="checkbox" class="postureCheck" value="' + i + '" style="width:auto"> <span>' + esc(p[0]) + '</span>';
    checks.appendChild(lab);
  });
  var postBtn = el('button', btnCss + ';display:none;width:100%;font-size:18px', '✨ הפק — נתח יציבה והפק אינפוגרפיקה'); postBtn.id = 'postureGenerateBtn'; function syncPostBtn(){ var any = checks.querySelectorAll('.postureCheck:checked').length > 0; postBtn.style.display = any ? 'block' : 'none'; } checks.addEventListener('change', syncPostBtn);
  var postOut = el('div', 'margin-top:10px');
  var postClear = el('button', btnCss + ';background:#475569', '🧹 נקה'); postClear.onclick = function () { clearAll(); }; postCard.append(postName, checks, postBtn, postClear, postOut);
  wrap.append(planCard, postCard);
  var home = document.getElementById('home') || document.querySelector('main');
  var mainEl = document.querySelector('main'); if (mainEl) mainEl.appendChild(wrap); var aiOpen = false; var aiTab = null; function clearAll() { planName.value = ''; planTitle.value = ''; planText.value = ''; postName.value = ''; planOut.innerHTML = ''; postOut.innerHTML = ''; document.querySelectorAll('.postureCheck').forEach(function (c) { c.checked = false; }); } function ensureAiTab() { if (aiTab && document.body.contains(aiTab)) return; var navBtns = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function (b) { return /רשימת מתאמנים|דוחות ביצוע|מדדים/.test(b.textContent); }); if (!navBtns.length) return; aiTab = el('button', '', '🤖 AI'); aiTab.id = 'aiTabBtn'; aiTab.className = navBtns[0].className; aiTab.style.cssText = navBtns[0].style.cssText; aiTab.onclick = function () { aiOpen = true; var h = document.getElementById('home'); if (h) h.style.display = 'none'; var d = document.getElementById('detail'); if (d) d.style.display = 'none'; wrap.style.display = ''; window.scrollTo(0, 0); }; navBtns[navBtns.length - 1].after(aiTab); navBtns.forEach(function (b) { b.addEventListener('click', function () { aiOpen = false; wrap.style.display = 'none'; var h = document.getElementById('home'); if (h) h.style.display = ''; }); }); }
  // Show only after coach login: hide while the login overlay is visible.
  setInterval(function () {
    var locked = false;
    document.querySelectorAll('div,h2').forEach(function (n) {
      if (n.textContent && n.textContent.indexOf('כניסת מאמן') >= 0 && n.offsetParent !== null) locked = true;
    });
    ensureAiTab(); if (aiTab) aiTab.style.display = locked ? 'none' : ''; wrap.style.display = (!locked && aiOpen) ? '' : 'none';
  }, 600);
  // ---- Infographic renderer (canvas PNG with logo) ----
  function drawInfographic(title, subtitle, blocks, footer) {
    return new Promise(function (resolve) {
      var W = 1080, pad = 64;
      var lines = [];
      blocks.forEach(function (b) { lines.push({ h: b.h }); b.items.forEach(function (t) { lines.push({ t: t }); }); });
      var H = Math.max(900, 360 + lines.length * 58 + 140);
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d');
      x.fillStyle = '#0f172a'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#dc2626'; x.fillRect(0, 0, W, 14);
      x.direction = 'rtl'; x.textAlign = 'right';
      function finish() {
        x.fillStyle = '#f8fafc'; x.font = 'bold 54px Arial';
        wrapText(x, title, W - pad, 120, W - pad * 2 - 190, 64);
        x.fillStyle = '#fca5a5'; x.font = '34px Arial';
        if (subtitle) x.fillText(subtitle, W - pad, 215);
        var y = 300;
        blocks.forEach(function (b) {
          x.fillStyle = '#1e293b'; roundRect(x, pad, y - 44, W - pad * 2, 56 + b.items.length * 54, 18); x.fill();
          x.fillStyle = '#38bdf8'; x.font = 'bold 36px Arial'; x.fillText(b.h, W - pad - 24, y);
          y += 54;
          x.fillStyle = '#e2e8f0'; x.font = '32px Arial';
          b.items.forEach(function (t) { y = wrapText(x, '• ' + t, W - pad - 24, y, W - pad * 2 - 48, 42) + 12; });
          y += 34;
        });
        x.fillStyle = '#94a3b8'; x.font = '24px Arial';
        wrapText(x, footer, W - pad, H - 56, W - pad * 2, 30);
        c.toBlob(function (blob) { resolve({ canvas: c, blob: blob }); }, 'image/png');
      }
      var img = new Image();
      img.onload = function () { x.save(); roundRect(x, pad, 48, 160, 160, 24); x.clip(); x.drawImage(img, pad, 48, 160, 160); x.restore(); finish(); };
      img.onerror = finish;
      img.src = '/apple-touch-icon.png?v=20261227';
    });
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function wrapText(x, text, right, y, maxW, lh) {
    var words = String(text).split(' '), line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (x.measureText(test).width > maxW && line) { x.fillText(line, right, y); y += lh; line = w; } else line = test;
    });
    if (line) { x.fillText(line, right, y); y += lh; }
    return y;
  }
  function showResult(out, result, filename, note) {
    var url = URL.createObjectURL(result.blob);
    out.innerHTML = '';
    var img = el('img', 'max-width:100%;border-radius:14px;border:1px solid #334155'); img.src = url; img.alt = 'אינפוגרפיקה';
    var dl = el('button', btnCss, '⬇️ הורד אינפוגרפיקה');
    dl.onclick = function () { var a = document.createElement('a'); a.href = url; a.download = filename; a.click(); };
    var sh = el('button', btnCss + ';background:#0284c7', '📤 שתף');
    sh.onclick = function () {
      var f = new File([result.blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: filename });
      else dl.click();
    };
    out.append(img, el('br'), dl, sh, el('p', 'color:#94a3b8', esc(note)));
  }
  function iconFor(line) {
    if (/ריצ|הליכ|אירוב|אופני|שחי/.test(line)) return '🏃';
    if (/מתיח|יוגה|מוביל/.test(line)) return '🧘';
    if (/בטן|פלאנק|ליבה/.test(line)) return '🔥';
    if (/רגל|סקוואט|דדליפט|לאנג/.test(line)) return '🦵';
    return '🏋️';
  }
  planBtn.onclick = function () {
    var rows = planText.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!rows.length) { planOut.innerHTML = '<p>רשום קודם תוכנית בטקסט חופשי.</p>'; return; }
    var sets = 0;
    rows.forEach(function (r) { var m = r.match(/(\d+)\s*[xX×]/); if (m) sets += Number(m[1]); });
    var blocks = [
      { h: '📋 התוכנית', items: rows.map(function (r) { return iconFor(r) + ' ' + r; }) },
      { h: '🎯 סיכום AI', items: ['סך הכול ' + rows.length + ' תרגילים' + (sets ? ', כ-' + sets + ' סטים' : ''), 'חימום 5–10 דקות לפני, מתיחות בסיום', 'מנוחה 60–90 שניות בין סטים, טכניקה לפני משקל'] }
    ];
    drawInfographic(planTitle.value.trim() || 'תוכנית אימון', planName.value.trim() ? 'עבור: ' + planName.value.trim() : 'זאב ניסים — מאמן אישי', blocks, 'זאב ניסים · תוכנית אישית · בהצלחה! 💪')
      .then(function (r) { showResult(planOut, r, 'workout-plan.png', 'אפשר להוריד/לשתף, ולצרף כחומר למתאמן מכרטיס המתאמן אם תבחר.'); });
  };
  postBtn.onclick = function () {
    var sel = Array.prototype.slice.call(document.querySelectorAll('.postureCheck:checked')).map(function (c) { return POSTURE[Number(c.value)]; });
    if (!sel.length) { postOut.innerHTML = '<p>סמן לפחות ליקוי יציבה אחד.</p>'; return; }
    function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
    var blocks = [
      { h: '🧍 ממצאים שסומנו', items: sel.map(function (p) { return p[0]; }) },
      { h: '💪 חזק / מקוצר — להאריך ולשחרר', items: uniq(sel.map(function (p) { return p[1]; })) },
      { h: '🎯 חלש / מוארך — לחזק ולקצר', items: uniq(sel.map(function (p) { return p[2]; })) },
      { h: '🏋️ דגשי אימון ואיזון', items: uniq(sel.map(function (p) { return p[3]; })) }
    ];
    drawInfographic('ניתוח יציבה ואיזון', postName.value.trim() ? 'עבור: ' + postName.value.trim() : 'לשימוש המאמן', blocks, 'עזרה למאמן בלבד — לא אבחנה רפואית. במקרה של כאב או חשד רפואי יש להפנות לאיש מקצוע רפואי.')
      .then(function (r) { showResult(postOut, r, 'posture-analysis.png', 'לשימוש המאמן בלבד. עזרה למאמן — לא אבחנה רפואית.'); });
  };
})();
