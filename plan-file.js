/* Coach UI: plan file/image per trainee. Level stays coach-only (not sent to trainee page). */
(function () {
  function pw() { return sessionStorage.getItem('coachPw') || localStorage.getItem('coachPw') || window.coachPw || ''; }
  function curClient() {
    try { if (typeof window.cur === 'function') return window.cur(); } catch (e) {}
    try { return (window.clients || []).find(function (c) { return String(c.id) === String(window.currentId); }); } catch (e) { return null; }
  }
  function api(id, suffix) { return '/api/coach/clients/' + encodeURIComponent(id) + '/plan-file' + (suffix || ''); }
  function headers(json) { var h = { 'X-Coach': pw() }; if (json) h['Content-Type'] = 'application/json'; return h; }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (file.type.indexOf('image/') === 0 && file.type !== 'image/gif') {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, 1600 / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(img.src);
          resolve({ name: file.name.replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg',
                    data: cv.toDataURL('image/jpeg', 0.85).split(',')[1] });
        };
        img.onerror = reject; img.src = URL.createObjectURL(file);
      } else {
        var r = new FileReader();
        r.onload = function () { resolve({ name: file.name, mime: file.type || 'application/octet-stream', data: String(r.result).split(',')[1] }); };
        r.onerror = reject; r.readAsDataURL(file);
      }
    });
  }

  function renderBox() {
    var c = curClient();
    var detail = document.getElementById('detail');
    if (!c || !detail) return;
    var old = document.getElementById('plan-file-box');
    if (old && old.dataset.client === String(c.id)) { if (old.querySelector('img,iframe')) return; if (old.dataset.state === 'ok') return; if (Date.now() - (+old.dataset.tried || 0) < 6000) return; }
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'plan-file-box'; box.dataset.client = String(c.id); box.dataset.tried = Date.now();
    box.style.cssText = 'background:#fff7ed;border:1px solid #fed7aa;border-radius:14px;padding:14px;margin:14px 0;text-align:right';
    box.innerHTML = '<div style="font-weight:800;color:#9a3412;margin-bottom:6px">📎 תוכנית אימון כקובץ / תמונה</div>' +
      '<div id="plan-file-status" style="font-size:14px;color:#475569;margin-bottom:10px">בודק קובץ קיים...</div>' +
      '<div id="plan-file-preview" style="margin-bottom:10px"></div>' +
      '<label style="display:inline-block;background:#b91c1c;color:#fff;padding:10px 16px;border-radius:10px;font-weight:700;cursor:pointer">' +
      'העלה / החלף קובץ תוכנית<input id="plan-file-input" type="file" accept="image/*,.pdf,.doc,.docx,.txt" style="display:none"></label> ' +
      '<button id="plan-file-delete" type="button" style="display:none;background:#fff;color:#b91c1c;border:1px solid #b91c1c;padding:10px 16px;border-radius:10px;font-weight:700;cursor:pointer">מחק קובץ</button>' +
      '<div style="font-size:12px;color:#64748b;margin-top:8px">תמונה, PDF או Word עד כ-8MB. הקובץ יוצג גם אצל המאמן וגם למתאמן הזה בדף הדיווח שלו.</div>';
    var anchor = document.getElementById('plan-link-box');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
    else detail.appendChild(box);

    var status = box.querySelector('#plan-file-status');
    var preview = box.querySelector('#plan-file-preview');
    var del = box.querySelector('#plan-file-delete');
    function refresh() {
      fetch(api(c.id, '/meta'), { headers: headers(false) }).then(function (r) { box.dataset.state = r.ok ? 'ok' : 'err'; return r.json(); }).then(function (m) { if (m && m.name) return m; if (c.token) return fetch('/api/me/plan-file/meta?token=' + encodeURIComponent(c.token)).then(function (r) { return r.json(); }); return m; }).then(function (m) {
        preview.innerHTML = '';
        if (!m || !m.name) { status.textContent = 'אין עדיין קובץ תוכנית למתאמן זה.'; del.style.display = 'none'; return; }
        status.textContent = 'קובץ נוכחי: ' + m.name;
        del.style.display = 'inline-block';
        fetch(api(c.id), { headers: headers(false) }).then(function (r) { return r.blob(); }).then(function (blob) {
          var url = URL.createObjectURL(blob);
          if ((m.mime || '').indexOf('image/') === 0) {
            var img = document.createElement('img'); img.src = url; img.alt = 'תוכנית האימון';
            img.style.cssText = 'max-width:100%;max-height:420px;border-radius:12px;border:1px solid #e5e7eb';
            preview.appendChild(img);
          }
          var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
          a.textContent = 'פתח קובץ תוכנית'; a.style.cssText = 'display:block;margin-top:8px;color:#b91c1c;font-weight:700';
          preview.appendChild(a);
        }).catch(function () {});
      }).catch(function () { status.textContent = 'לא ניתן לבדוק קובץ קיים כרגע.'; });
    }
    box.querySelector('#plan-file-input').addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      if (file.size > 8 * 1024 * 1024) { alert('הקובץ גדול מדי (עד כ-8MB)'); return; }
      status.textContent = 'מעלה קובץ...';
      readFile(file).then(function (payload) {
        return fetch(api(c.id), { method: 'POST', headers: headers(true), body: JSON.stringify(payload) });
      }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'שגיאה'); }); })
      .then(function () { status.textContent = 'הקובץ נשמר ויוצג למתאמן ✔'; refresh(); })
      .catch(function (err) { status.textContent = 'ההעלאה נכשלה: ' + err.message; });
    });
    del.addEventListener('click', function () {
      if (!confirm('למחוק את קובץ התוכנית של המתאמן?')) return;
      fetch(api(c.id), { method: 'DELETE', headers: headers(false) }).then(function () { refresh(); });
    });
    refresh();
  }

  if (typeof window.renderDetail === 'function' && !window.renderDetail.__planFile) {
    var orig = window.renderDetail;
    window.renderDetail = function () { var r = orig.apply(this, arguments); setTimeout(renderBox, 50); return r; };
    window.renderDetail.__planFile = true;
  }
  setInterval(renderBox, 1500);
  setTimeout(renderBox, 800);
})();
