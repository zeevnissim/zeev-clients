// מחיקת לקוח לצמיתות מכרטיס הלקוח: אישור כפול + הקלדת שם הלקוח.
// המחיקה מתבצעת בשרת (D1) וכוללת דיווחים, תוכנית, הודעות ונתונים נלווים.
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function currentClient() {
    try { if (typeof cur === 'function' && cur()) return cur(); } catch (e) {}
    try { return (clients || []).find(function (c) { return c.id === currentId; }) || null; } catch (e) { return null; }
  }
  function closeModal() { var m = document.getElementById('delClientModal'); if (m) m.remove(); }
  function showModal(html) {
    closeModal();
    var m = document.createElement('div');
    m.id = 'delClientModal';
    m.setAttribute('dir', 'rtl');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
    m.innerHTML = '<div style="background:#fff;color:#111;border-radius:16px;max-width:440px;width:100%;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.35);font-family:inherit">' + html + '</div>';
    document.body.appendChild(m);
    return m;
  }
  var btnStyle = 'flex:1;padding:12px;border-radius:10px;border:1px solid #d1d5db;background:#fff;font-weight:700;cursor:pointer;font-size:15px';
  var dangerStyle = 'flex:1;padding:12px;border-radius:10px;border:0;background:#b91c1c;color:#fff;font-weight:800;cursor:pointer;font-size:15px';

  window.delClient = function () {
    var c = currentClient();
    if (!c) { alert('לא נבחר לקוח'); return; }
    var name = (c.name || '').trim();
    // אישור ראשון
    var m = showModal(
      '<div style="font-size:20px;font-weight:800;margin-bottom:10px">⚠️ מחיקת לקוח לצמיתות</div>' +
      '<p style="line-height:1.6;margin:0 0 8px">האם למחוק לצמיתות את הלקוח <b>' + esc(name) + '</b>?</p>' +
      '<p style="line-height:1.6;margin:0 0 18px;color:#b91c1c">המחיקה תסיר מהשרת ומהמסד את כרטיס הלקוח וכל הנתונים שלו: דיווחים, מדידות, תוכנית אימון, תוכנית חדר כושר והודעות. <b>לא ניתן לשחזר.</b></p>' +
      '<div style="display:flex;gap:10px"><button id="delStep1Cancel" style="' + btnStyle + '">ביטול</button>' +
      '<button id="delStep1Next" style="' + dangerStyle + '">המשך למחיקה</button></div>'
    );
    m.querySelector('#delStep1Cancel').onclick = closeModal;
    m.querySelector('#delStep1Next').onclick = function () { step2(c, name); };
  };

  // אישור שני: הקלדת שם הלקוח במדויק
  function step2(c, name) {
    var m = showModal(
      '<div style="font-size:20px;font-weight:800;margin-bottom:10px">אישור אחרון למחיקה</div>' +
      '<p style="line-height:1.6;margin:0 0 12px">כדי לאשר, הקלד את שם הלקוח במדויק: <b>' + esc(name) + '</b></p>' +
      '<input id="delNameInput" type="text" autocomplete="off" placeholder="שם הלקוח" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #d1d5db;border-radius:10px;font-size:16px;margin-bottom:8px">' +
      '<div id="delErr" style="color:#b91c1c;min-height:20px;font-size:14px;margin-bottom:8px"></div>' +
      '<div style="display:flex;gap:10px"><button id="delStep2Cancel" style="' + btnStyle + '">ביטול</button>' +
      '<button id="delFinal" disabled style="' + dangerStyle + ';opacity:.45;cursor:not-allowed">מחיקה לצמיתות</button></div>'
    );
    var input = m.querySelector('#delNameInput');
    var finalBtn = m.querySelector('#delFinal');
    var err = m.querySelector('#delErr');
    input.focus();
    input.addEventListener('input', function () {
      var ok = input.value.trim() === name;
      finalBtn.disabled = !ok;
      finalBtn.style.opacity = ok ? '1' : '.45';
      finalBtn.style.cursor = ok ? 'pointer' : 'not-allowed';
      err.textContent = '';
    });
    m.querySelector('#delStep2Cancel').onclick = closeModal;
    finalBtn.onclick = async function () {
      if (input.value.trim() !== name) { err.textContent = 'השם שהוקלד אינו תואם לשם הלקוח'; return; }
      finalBtn.disabled = true;
      finalBtn.textContent = 'מוחק מהשרת…';
      try {
        var pw = sessionStorage.getItem('coachPw') || '';
        var res = await fetch('/api/coach/delete-client', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Coach': pw },
          body: JSON.stringify({ id: c.id, name: name })
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.ok) throw new Error(data.error || ('שגיאת שרת ' + res.status));
        // הסרה מקומית רק לאחר אישור מחיקה מהשרת/מהמסד
        try { clients = (clients || []).filter(function (x) { return x.id !== c.id; }); } catch (e) {}
        try { if (typeof save === 'function') save(); } catch (e) {}
        try {
          Object.keys(localStorage).forEach(function (k) { if (k.indexOf(c.id) >= 0) localStorage.removeItem(k); });
        } catch (e) {}
        try { currentId = null; } catch (e) {}
        closeModal();
        try { if (typeof back === 'function') back(); } catch (e) {} var detail = document.getElementById('detail'); if (detail) { detail.classList.add('hidden'); detail.style.display = 'none'; }
        var home = document.getElementById('home'); if (home) { home.classList.remove('hidden'); home.style.display = ''; }
        try { if (typeof render === 'function') render(); } catch (e) {}
        try { if (typeof syncNow === 'function') syncNow(); } catch (e) {}
        alert('הלקוח ' + name + ' נמחק לצמיתות מהשרת ומהמסד, כולל דיווחים, תוכנית והודעות.');
      } catch (e) {
        err.textContent = 'המחיקה נכשלה: ' + (e && e.message ? e.message : e) + '. הלקוח לא נמחק.';
        finalBtn.disabled = false;
        finalBtn.textContent = 'מחיקה לצמיתות';
      }
    };
  }

  // שינוי תווית הכפתור הקיים בכרטיס הלקוח
  setInterval(function () {
    document.querySelectorAll('button').forEach(function (b) {
      if ((b.textContent || '').trim() === 'מחיקת מתאמן') b.textContent = '🗑 מחיקת לקוח לצמיתות';
    });
  }, 800);
})();
