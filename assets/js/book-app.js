/* The Book phone app: registers the app's service worker and shows a "Get the app" button.
   Android/Chrome: uses the browser's own install prompt. iPhone/iPad Safari: shows Add to Home Screen steps.
   Hidden when already running as the installed app. */
(function () {
  var ua = navigator.userAgent || '';
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var iosSafari = isIOS && !/CriOS|FxiOS|EdgiOS|GSA\//.test(ua);
  var deferred = null;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/site/book-sw.js', { scope: '/site/' }).catch(function () {}); });
  }
  if (standalone) { document.documentElement.classList.add('in-app'); return; }

  var css = document.createElement('style');
  css.textContent =
    '.getapp{appearance:none;border:2px solid #0A0A0A;background:#FF6B1A;color:#0A0A0A;font:700 12px/1 Outfit,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;min-height:40px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;white-space:nowrap;flex:none}' +
    '@media (max-width:560px){.mast-top.has-app>:first-child{display:none}.mast-top.has-app>:not(.getapp){min-width:0}}' +
    '.getapp img{width:20px;height:20px}' +
    '.appsheet{position:fixed;inset:auto 0 0 0;z-index:10000;background:#FF6B1A;color:#0A0A0A;border-top:3px solid #0A0A0A;padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px));font:500 17px/1.45 Outfit,system-ui,sans-serif;box-shadow:0 -10px 30px rgba(0,0,0,.25)}' +
    '.appsheet h3{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:34px;line-height:.95;margin:0 0 10px}' +
    '.appsheet ol{margin:0;padding-left:22px}.appsheet li{margin:6px 0}' +
    '.appsheet .x{position:absolute;top:10px;right:12px;appearance:none;border:0;background:none;font:700 26px/1 Outfit,sans-serif;cursor:pointer;min-width:44px;min-height:44px}' +
    '.appsheet svg{vertical-align:-4px}';
  document.head.appendChild(css);

  function sheet(title, steps) {
    var s = document.createElement('div'); s.className = 'appsheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', title);
    var h = document.createElement('h3'); h.textContent = title; s.appendChild(h);
    var ol = document.createElement('ol');
    steps.forEach(function (st) { var li = document.createElement('li'); li.innerHTML = st; ol.appendChild(li); });   // fixed strings only
    s.appendChild(ol);
    var x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
    x.onclick = function () { s.remove(); }; s.appendChild(x);
    document.body.appendChild(s); x.focus();
  }
  var SHARE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0A0A0A" stroke-width="2.2" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>';

  function onClick() {
    if (deferred) { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; }); return; }
    if (iosSafari) return sheet('Get The Book on your iPhone', ['Tap the Share button ' + SHARE + ' in Safari’s toolbar.',
      'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>. The orange The Book icon is now on your home screen.']);
    if (isIOS) return sheet('Open this page in Safari', ['On iPhone, apps can only be added from <b>Safari</b>.', 'Copy this page’s link, open it in Safari, then tap Get the app again.']);
    sheet('Get The Book on your phone', ['Open this page in <b>Chrome</b> on your phone.', 'Tap the <b>⋮</b> menu, then <b>Add to Home screen</b> or <b>Install app</b>.', 'Tap <b>Install</b>. The orange The Book icon is now on your home screen.']);
  }

  function mount() {
    var slot = document.querySelector('.mast-top');
    if (!slot || document.querySelector('.getapp')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'getapp';
    b.innerHTML = '<img src="/assets/icons/book/book-192.png" alt="">';
    b.appendChild(document.createTextNode('Get the app'));
    b.onclick = onClick;
    slot.classList.add('has-app'); slot.appendChild(b);
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { var b = document.querySelector('.getapp'); if (b) b.remove(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
