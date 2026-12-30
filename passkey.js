// כפתור כניסה בטביעת אצבע / Passkey במסך כניסת המאמן. הסיסמה נשארת כגיבוי.
(function () {
  function b64uToBuf(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }
  function bufToB64u(buf) {
    var bytes = new Uint8Array(buf), s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function msg(t) { var m = document.getElementById('coachGateMsg'); if (m) m.textContent = t; }
  function api(path, body, pw) {
    var headers = { 'Content-Type': 'application/json' };
    if (pw) headers['x-coach'] = pw;
    return fetch(path, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.error || ('שגיאה ' + r.status));
        return d;
      });
    });
  }
  function supported() {
    if (!window.PublicKeyCredential || !navigator.credentials) { msg('המכשיר או הדפדפן אינם תומכים ב-Passkey. אפשר להיכנס עם הסיסמה.'); return false; }
    return true;
  }
  function login() {
    if (!supported()) return;
    msg('ממתין לטביעת אצבע…');
    api('/api/passkey/login/options').then(function (o) {
      o.challenge = b64uToBuf(o.challenge);
      o.allowCredentials = (o.allowCredentials || []).map(function (c) { return { type: c.type, id: b64uToBuf(c.id) }; });
      return navigator.credentials.get({ publicKey: o });
    }).then(function (cred) {
      return api('/api/passkey/login/verify', {
        id: cred.id,
        response: {
          clientDataJSON: bufToB64u(cred.response.clientDataJSON),
          authenticatorData: bufToB64u(cred.response.authenticatorData),
          signature: bufToB64u(cred.response.signature)
        }
      });
    }).then(function (d) {
      sessionStorage.setItem('coachPw', d.password);
      location.reload();
    }).catch(function (e) { msg(e.message || 'הכניסה בטביעת אצבע נכשלה. אפשר להיכנס עם הסיסמה.'); });
  }
  function register() {
    if (!supported()) return;
    var input = document.getElementById('coachGatePw');
    var pw = input ? input.value.trim() : '';
    if (!pw) { msg('להפעלת Passkey: הזן תחילה את סיסמת המאמן, ואז לחץ שוב על הפעלת Passkey.'); if (input) input.focus(); return; }
    msg('ממתין לטביעת אצבע להפעלת Passkey…');
    api('/api/passkey/register/options', {}, pw).then(function (o) {
      o.challenge = b64uToBuf(o.challenge);
      o.user.id = b64uToBuf(o.user.id);
      o.excludeCredentials = (o.excludeCredentials || []).map(function (c) { return { type: c.type, id: b64uToBuf(c.id) }; });
      return navigator.credentials.create({ publicKey: o });
    }).then(function (cred) {
      return api('/api/passkey/register/verify', {
        id: cred.id,
        response: {
          clientDataJSON: bufToB64u(cred.response.clientDataJSON),
          attestationObject: bufToB64u(cred.response.attestationObject)
        }
      }, pw);
    }).then(function () {
      sessionStorage.setItem('coachPw', pw);
      location.reload();
    }).catch(function (e) { msg(e.message || 'הפעלת ה-Passkey נכשלה.'); });
  }
  function inject() {
    var form = document.getElementById('coachGateForm');
    if (!form || document.getElementById('passkeyLoginBtn')) return !!form;
    var loginBtn = document.createElement('button');
    loginBtn.type = 'button';
    loginBtn.id = 'passkeyLoginBtn';
    loginBtn.textContent = '👆 כניסה בטביעת אצבע / Passkey';
    loginBtn.style.cssText = 'width:100%;padding:12px;margin-top:10px;border-radius:10px;border:1px solid #555;background:#1f1f1f;color:#fff;font-size:16px;cursor:pointer';
    loginBtn.onclick = login;
    var regBtn = document.createElement('button');
    regBtn.type = 'button';
    regBtn.id = 'passkeyRegisterBtn';
    regBtn.textContent = 'הפעלת Passkey במכשיר זה (לאחר הזנת סיסמה)';
    regBtn.style.cssText = 'width:100%;padding:8px;margin-top:8px;border:none;background:none;color:#9db4ff;font-size:14px;cursor:pointer;text-decoration:underline';
    regBtn.onclick = register;
    var m = document.getElementById('coachGateMsg');
    if (m) { form.insertBefore(loginBtn, m); form.insertBefore(regBtn, m); }
    else { form.appendChild(loginBtn); form.appendChild(regBtn); }
    return true;
  }
  if (!inject()) {
    var tries = 0;
    var t = setInterval(function () { if (inject() || ++tries > 50) clearInterval(t); }, 200);
  }
})();
