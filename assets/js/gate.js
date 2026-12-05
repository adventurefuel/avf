/* Members-only gate while The Book is closed. Load in <head> right after supabase-js.
   Hides the page, sends visitors without an Adventure Fuel team login to /login/, reveals the page for admins.
   Note: this is a static site, so the gate stops people browsing the page — it is not encryption of the HTML. */
(function () {
  var URL_ = 'https://cjixvpcoivfipmgmvomi.supabase.co', KEY_ = 'sb_publishable_r9lGmmPly-_NzXnM0pOUSA_X_7V1pJh';
  var st = document.createElement('style'); st.id = 'afGateHide';
  st.textContent = 'html{visibility:hidden;background:#F3EFE6}';
  document.head.appendChild(st);
  function out() { location.replace('/login/?next=' + encodeURIComponent(location.pathname + location.hash)); }
  function show() { var h = document.getElementById('afGateHide'); if (h) h.remove(); }
  var tok = null;
  try {
    var raw = localStorage.getItem('sb-cjixvpcoivfipmgmvomi-auth-token');
    if (raw) { var j = JSON.parse(raw); tok = j && (j.access_token || (j.currentSession && j.currentSession.access_token)); }
  } catch (e) {}
  if (!tok || !window.supabase) return out();
  var sb = window.supabase.createClient(URL_, KEY_);
  sb.auth.getSession().then(function (r) {
    if (!r.data || !r.data.session) return out();
    return sb.rpc('is_admin').then(function (a) { if (a.data === true) show(); else sb.auth.signOut().finally(out); });
  }).catch(out);
  window.afSignOut = function () { sb.auth.signOut().finally(function () { location.replace('/'); }); };
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.setAttribute('style', 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;gap:8px;align-items:center;background:#0A0A0A;color:#F3EFE6;padding:8px 10px;font:600 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase');
    bar.innerHTML = '<span>Team preview · not public</span><button type="button" style="appearance:none;border:0;background:#FF6B1A;color:#0A0A0A;font:inherit;padding:8px 10px;cursor:pointer">Log out</button>';
    bar.querySelector('button').onclick = function () { window.afSignOut(); };
    document.body.appendChild(bar);
  });
})();
