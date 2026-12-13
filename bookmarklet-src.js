// Krillion for iPhone, bookmarklet version. build.js turns this into a javascript: link.
// Write every statement with a semicolon: the build squashes all whitespace onto one line.
(function () {
  if (location.hostname.indexOf('krillion') === -1) { alert('Open krillion.io first, then tap this bookmark.'); return; }
  if (window.__kfi) { window.__kfi.update(); window.__kfi.toast('Fix already on'); return; }
  var css = `
  @media (max-width: 700px) {
    .ds-subline, .ds-surface-note, .ds-howto summary, .ds-howto ul, .ds-intro-meta, .ds-intro-meta a,
    .ds-card .hint, .ds-prompt-count, .ds-amb, .ds-landed .tsub {
      color: #d4e0f2 !important;
      text-shadow: #050a14 1px 0 0, #050a14 -1px 0 0, #050a14 0 1px 0, #050a14 0 -1px 0, rgba(5,10,20,.8) 0 0 6px !important;
    }
    .ds-tagline {
      text-shadow: #050a14 1px 0 0, #050a14 -1px 0 0, #050a14 0 1px 0, #050a14 0 -1px 0, rgba(77,227,255,.5) 0 0 12px !important;
    }
    .ds-amb .dash { color: rgba(212,224,242,.6) !important; }
    .ds-input::placeholder { color: #a9bbd8 !important; opacity: 1 !important; }
  }
  html.kfi-typing .ds-root {
    top: var(--kfi-top, 0px) !important; bottom: auto !important;
    height: var(--kfi-h, 100%) !important; translate: none !important;
  }
  html.kfi-typing .ds-root .ds-dock { bottom: 0 !important; }
  html.kfi-kb .ds-root { z-index: 2147483000 !important; }
  html.kfi-kb .ds-hud { padding-top: 4px !important; }
  html.kfi-kb .ds-hud .label { font-size: 9px !important; }
  html.kfi-kb .ds-depth-num, html.kfi-kb .ds-score-num { font-size: 20px !important; }
  html.kfi-kb .ds-card {
    translate: 0 var(--kfi-card-shift, 0px) !important;
    padding: 8px 12px !important; animation: none !important;
  }
  html.kfi-kb .ds-card .rnd, html.kfi-kb .ds-card .hint { display: none !important; }
  html.kfi-kb .ds-card .prompt { font-size: clamp(20px, 6.4vw, 28px) !important; margin: 0 !important; }
  html.kfi-kb .ds-mascot, html.kfi-kb .ds-mute, html.kfi-kb .ds-correction,
  html.kfi-kb [class*="SiteMenu-module"][class*="trigger"] { visibility: hidden !important; }
  html.kfi-kb .ds-root .ds-dock { padding-top: 6px !important; padding-bottom: 8px !important; }
  html.kfi-kb .ds-reject { bottom: 76px !important; }
  #kfi-toast {
    position: fixed; left: 50%; top: 12px; transform: translateX(-50%); z-index: 2147483647;
    background: #4de3ff; color: #050a14; font: 600 14px/1.2 system-ui, sans-serif;
    padding: 8px 14px; border-radius: 999px; box-shadow: 0 4px 16px rgba(0,0,0,.4);
    transition: opacity .4s; pointer-events: none;
  }
  `;
  var st = document.createElement('style');
  st.id = 'kfi-style';
  st.textContent = css;
  document.head.appendChild(st);

  var root = document.documentElement;
  var vv = window.visualViewport;
  var closedHeight = 0;
  var cardShift = 0;
  var cardTimer = 0;
  var raf = 0;

  function toast(msg) {
    var t = document.getElementById('kfi-toast');
    if (!t) { t = document.createElement('div'); t.id = 'kfi-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.style.opacity = '0'; }, 1800);
  }
  function typingInGame() {
    var a = document.activeElement;
    return !!(a && a.matches && a.matches('.ds-root .ds-input'));
  }
  function alignCard() {
    var game = document.querySelector('.ds-root');
    var card = game && game.querySelector('.ds-card:not(.gone)');
    if (!card) return;
    var hud = game.querySelector('.ds-hud');
    var gameTop = game.getBoundingClientRect().top;
    var hudBottom = hud ? hud.getBoundingClientRect().bottom - gameTop : 50;
    var natural = card.getBoundingClientRect().top - gameTop - cardShift;
    var shift = Math.round(Math.max(44, hudBottom) + 6 - natural);
    if (shift !== cardShift) { cardShift = shift; root.style.setProperty('--kfi-card-shift', shift + 'px'); }
  }
  function stopCard() {
    clearInterval(cardTimer); cardTimer = 0; cardShift = 0;
    root.style.removeProperty('--kfi-card-shift');
  }
  function apply(top, height, kbOpen) {
    root.style.setProperty('--kfi-top', Math.max(0, top) + 'px');
    root.style.setProperty('--kfi-h', height + 'px');
    root.classList.add('kfi-typing');
    root.classList.toggle('kfi-kb', kbOpen);
    if (kbOpen) { alignCard(); if (!cardTimer) cardTimer = setInterval(alignCard, 200); } else { stopCard(); }
  }
  function clear() {
    stopCard();
    root.classList.remove('kfi-typing', 'kfi-kb');
    root.style.removeProperty('--kfi-top');
    root.style.removeProperty('--kfi-h');
  }
  function update() {
    if (!vv) return;
    var layoutH = document.documentElement.clientHeight;
    if (!typingInGame()) { closedHeight = Math.max(layoutH, vv.height); clear(); return; }
    if (Math.abs(vv.scale - 1) > 0.05) return;
    var kbOpen = Math.max(closedHeight, layoutH) - vv.height > 120;
    apply(vv.offsetTop, vv.height, kbOpen);
  }
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; update(); });
  }
  if (vv) { vv.addEventListener('resize', schedule); vv.addEventListener('scroll', schedule); }
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', function () { closedHeight = 0; schedule(); });
  document.addEventListener('focusin', function () {
    schedule();
    [100, 250, 450, 700].forEach(function (ms) { setTimeout(update, ms); });
  }, true);
  document.addEventListener('focusout', function () { setTimeout(update, 0); }, true);

  window.__kfi = {
    update: update,
    toast: toast,
    fakeKeyboard: function (px) { if (!px) { clear(); return; } apply(0, document.documentElement.clientHeight - px, true); }
  };
  update();
  toast('iPhone fix on');
})();
