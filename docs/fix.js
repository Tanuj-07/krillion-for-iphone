// Krillion for iPhone: the fix. Served as docs/fix.js; the bookmark, Shortcut and
// userscript all load it. build.js also squashes it into bookmarklet-full.txt, so
// write every statement with a semicolon.
//
// Diagnostics: open krillion.io/#kfidebug, then run the fix. A panel of live
// numbers appears at the top; a screenshot of it shows what the phone is doing.
(function () {
  var VERSION = '5';
  if (location.hostname.indexOf('krillion') === -1) { alert('Open krillion.io first, then tap this again.'); return; }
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

  /* Not typing: keep the bottom of the game clear of the ad and Safari's toolbar */
  html.kfi-lift:not(.kfi-typing) .ds-root { bottom: var(--kfi-bottom) !important; }

  /* Typing: pinned to the visible area above the keyboard (and above anything covering it) */
  html.kfi-typing .ds-root {
    top: var(--kfi-top, 0px) !important; bottom: auto !important;
    height: var(--kfi-h, 100%) !important; translate: none !important;
  }
  html.kfi-typing .ds-root .ds-dock { bottom: 0 !important; }

  /* Glide size changes (keyboard height arriving, ads hiding) instead of snapping.
     The question card is moved frame by frame from script (see cardLoop). */
  html.kfi-typing .ds-root { transition: height .26s cubic-bezier(.25,.8,.25,1) !important; }
  html.kfi-typing .ds-card .prompt { transition: font-size .22s ease !important; }
  .ds-card { translate: 0 var(--kfi-card-shift, 0px) !important; }
  @media (prefers-reduced-motion: reduce) {
    html.kfi-typing .ds-root, html.kfi-typing .ds-card .prompt { transition: none !important; }
  }

  /* Keyboard up: hide the ad (and anything else marked as covering the game) until it closes.
     Hidden, not removed, so nothing reloads; taps go through to the game. */
  html.kfi-noad #fixed_container_bottom, html.kfi-noad #fixed_container_bottom *,
  html.kfi-noad .adhesion_wrapper, html.kfi-noad .adhesion_wrapper *,
  html.kfi-noad .kr-ad-adhesion-preview, html.kfi-noad .kr-ad-adhesion-preview *,
  html.kfi-noad [data-kfi-hidden], html.kfi-noad [data-kfi-hidden] * {
    visibility: hidden !important; opacity: 0 !important; pointer-events: none !important;
  }

  /* Keyboard up: compact layout */
  html.kfi-kb .ds-hud { padding-top: 4px !important; }
  html.kfi-kb .ds-hud .label { font-size: 9px !important; }
  html.kfi-kb .ds-depth-num, html.kfi-kb .ds-score-num { font-size: 20px !important; }
  html.kfi-kb .ds-card { padding: 8px 12px !important; }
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
  #kfi-debug {
    position: fixed; left: 4px; right: 4px; top: 40%; z-index: 2147483647; pointer-events: none;
    background: rgba(0,0,0,.72); color: #7CFC9A; font: 10px/1.3 ui-monospace, Menlo, monospace;
    padding: 6px 8px; border-radius: 6px; white-space: pre-wrap;
  }
  `;
  var st = document.createElement('style');
  st.id = 'kfi-style';
  st.textContent = css;
  document.head.appendChild(st);

  var html = document.documentElement;
  var vv = window.visualViewport;
  var closedHeight = 0;
  var raf = 0;
  var info = {};
  var debug = /kfidebug/.test(location.hash);

  function toast(msg) {
    var t = document.getElementById('kfi-toast');
    if (!t) { t = document.createElement('div'); t.id = 'kfi-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.style.opacity = '0'; }, 1800);
  }
  function game() { return document.querySelector('.ds-root'); }
  function typingInGame() {
    var a = document.activeElement;
    return !!(a && a.matches && a.matches('.ds-root .ds-input'));
  }

  // Is the point covered by something that isn't the game (an ad, a banner)?
  function covered(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el || el === html || el === document.body) return false;
    if (el.closest('.ds-root') || el.closest('#kfi-toast') || el.closest('#kfi-debug')) return false;
    return true;
  }
  // How many pixels up from bottomY are covered by non-game things (checked across the width)
  function coverAbove(bottomY) {
    var w = html.clientWidth;
    var worst = 0;
    [0.06, 0.25, 0.5, 0.75, 0.94].forEach(function (fx) {
      for (var d = 2; d <= 180; d += 4) {
        if (covered(w * fx, bottomY - d)) worst = Math.max(worst, d + 2);
      }
    });
    return worst;
  }
  // The game's own bottom inset (the site reserves space for its ad with --kr-ad-bottom)
  function siteBottom() {
    var g = game();
    if (!g || !g.parentElement || !g.parentElement.matches('.kr-ad-layout')) return 0;
    return parseFloat(getComputedStyle(html).getPropertyValue('--kr-ad-bottom')) || 0;
  }

  // The question card scrolls with the ocean, and the ocean shifts whenever the game
  // changes size. So every frame: find where the card would naturally be, and place it
  // part of the way (cardP, eased) towards its spot under the depth/score bar. cardP
  // runs 0 -> 1 over 260 ms when the keyboard comes up and back to 0 when it goes.
  var CARD_MS = 260;
  var cardP = 0;
  var cardTarget = 0;
  var cardRaf = 0;
  var cardLast = 0;
  function cardLoop(ts) {
    cardRaf = 0;
    var dt = cardLast ? Math.min(ts - cardLast, 50) : 16;
    cardLast = ts;
    var step = dt / CARD_MS;
    if (cardP < cardTarget) cardP = Math.min(cardTarget, cardP + step);
    else if (cardP > cardTarget) cardP = Math.max(cardTarget, cardP - step);
    var g = game();
    var card = g && g.querySelector('.ds-card:not(.gone)');
    if (card) {
      var hud = g.querySelector('.ds-hud');
      var gameTop = g.getBoundingClientRect().top;
      var hudBottom = hud ? hud.getBoundingClientRect().bottom - gameTop : 50;
      var applied = parseFloat((getComputedStyle(card).translate || '').split(' ')[1]) || 0;
      var natural = card.getBoundingClientRect().top - gameTop - applied;
      var want = Math.max(44, hudBottom) + 6;
      var eased = 1 - Math.pow(1 - cardP, 3);
      setVar('--kfi-card-shift', (want - natural) * eased);
    }
    if (cardTarget > 0 || cardP > 0) { cardRaf = requestAnimationFrame(cardLoop); }
    else { cardLast = 0; html.style.removeProperty('--kfi-card-shift'); }
  }
  function cardTo(target) {
    cardTarget = target;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) cardP = target;
    if (!cardRaf && (cardTarget > 0 || cardP > 0)) { cardLast = 0; cardRaf = requestAnimationFrame(cardLoop); }
  }
  function setVar(name, px) {
    var v = Math.round(px) + 'px';
    if (html.style.getPropertyValue(name) !== v) html.style.setProperty(name, v);
  }

  // Mark whatever covers the bottom of the visible game (an ad from any network) so
  // the kfi-noad style hides it. The outermost fixed box is marked, never the game.
  function hideCoverers(bottomY) {
    var w = html.clientWidth;
    var g = game();
    [0.06, 0.25, 0.5, 0.75, 0.94].forEach(function (fx) {
      for (var d = 2; d <= 180; d += 8) {
        var el = document.elementFromPoint(w * fx, bottomY - d);
        if (!el || el === html || el === document.body || el.closest('.ds-root, #kfi-toast, #kfi-debug')) continue;
        var box = el;
        for (var p = el; p && p !== document.body; p = p.parentElement) {
          var pos = getComputedStyle(p).position;
          if (pos === 'fixed' || pos === 'sticky') box = p;
        }
        if (box !== html && box !== document.body && !(g && box.contains(g))) box.setAttribute('data-kfi-hidden', '');
      }
    });
  }
  function unhideAll() {
    html.classList.remove('kfi-noad');
    document.querySelectorAll('[data-kfi-hidden]').forEach(function (e) { e.removeAttribute('data-kfi-hidden'); });
  }

  // Typing: game = visible area (top/height). With the keyboard up, ads covering it are
  // hidden; anything still covering it after that is kept clear by shrinking the game.
  var exitTimer = 0;
  function applyTyping(top, height, kbOpen) {
    clearTimeout(exitTimer);
    exitTimer = 0;
    if (kbOpen) {
      html.classList.add('kfi-noad');
      hideCoverers(top + height);
    } else {
      unhideAll();
    }
    var cover = coverAbove(top + height);
    info.cover = cover;
    var g = game();
    if (!html.classList.contains('kfi-typing') && g) {
      // Start from the game's current size so the change glides
      setVar('--kfi-top', Math.max(0, top));
      setVar('--kfi-h', g.getBoundingClientRect().height);
      html.classList.add('kfi-typing');
      void g.offsetHeight;
    }
    setVar('--kfi-top', Math.max(0, top));
    setVar('--kfi-h', height - cover);
    html.classList.add('kfi-typing');
    html.classList.toggle('kfi-kb', kbOpen);
    cardTo(kbOpen ? 1 : 0);
  }
  function clearTyping() {
    cardTo(0);
    unhideAll();
    if (!html.classList.contains('kfi-typing')) return;
    html.classList.remove('kfi-kb');
    if (exitTimer) return;
    // Glide back down to the normal size, then hand the layout back to the site
    var bottom = siteBottom() + (info.lift > 2 ? info.lift : 0);
    setVar('--kfi-h', html.clientHeight - bottom);
    exitTimer = setTimeout(function () {
      exitTimer = 0;
      html.classList.remove('kfi-typing');
      html.style.removeProperty('--kfi-top');
      html.style.removeProperty('--kfi-h');
      update();
    }, 280);
  }

  // Not typing: raise the game's bottom above Safari's toolbar and any ad covering it
  function applyLift(layoutH) {
    var base = siteBottom();
    var baseBottom = layoutH - base;
    var visibleBottom = vv ? vv.offsetTop + vv.height : layoutH;
    var hidden = Math.max(0, baseBottom - visibleBottom);
    var cover = coverAbove(Math.min(baseBottom, visibleBottom));
    var lift = hidden + cover;
    info.base = base; info.hidden = hidden; info.cover = cover; info.lift = lift;
    if (lift > 2) { setVar('--kfi-bottom', base + lift); html.classList.add('kfi-lift'); }
    else { html.classList.remove('kfi-lift'); html.style.removeProperty('--kfi-bottom'); }
  }

  // Testing on a computer: pretend a keyboard this tall is up
  var fakeKb = 0;

  // Smooth start: iPhone only reports the keyboard once it has finished rising, and in
  // the meantime Safari slides the page up so the answer box clears it. So as soon as a
  // finger touches the answer box, switch to the keyboard layout using the keyboard height
  // seen last time. The answer box is then already above the keyboard and Safari has no
  // reason to slide anything; the real height corrects it with a short glide.
  var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var predictUntil = 0;
  function kbGuess() {
    var v = 0;
    try { v = +localStorage.getItem('kfi-kb') || 0; } catch (e) { v = 0; }
    return v > 120 ? v : Math.round(html.clientHeight * 0.45);
  }
  function rememberKb(px) {
    try { localStorage.setItem('kfi-kb', String(Math.round(px))); } catch (e) { return; }
  }
  function predict() {
    // Krillion focuses the answer box by itself at each prompt, but on iPhone that opens
    // no keyboard, so "focused" doesn't mean the keyboard is up. Only skip when it is.
    if (!coarse || !game() || info.kb || Date.now() < predictUntil) return;
    predictUntil = Date.now() + 1200;
    info.predicted = true;
    applyTyping(0, html.clientHeight - kbGuess(), true);
    showDebug();
  }
  document.addEventListener('touchstart', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('.ds-root .ds-input')) predict();
  }, { capture: true, passive: true });

  function update() {
    var layoutH = html.clientHeight;
    var predicting = Date.now() < predictUntil;
    info.typing = typingInGame() || fakeKb > 0;
    if (!vv || !info.typing) {
      // Finger is down on the answer box and focus is about to arrive: keep the layout
      if (predicting) { showDebug(); return; }
      if (vv) closedHeight = Math.max(layoutH, vv.height);
      info.predicted = false;
      clearTyping();
      if (game()) applyLift(layoutH);
      showDebug();
      return;
    }
    if (fakeKb) {
      info.kb = true;
      applyTyping(0, layoutH - fakeKb, true);
    } else {
      if (Math.abs(vv.scale - 1) > 0.05) { showDebug(); return; }
      var base = Math.max(closedHeight, layoutH);
      info.kb = base - vv.height > 120;
      if (info.kb) {
        predictUntil = 0;
        info.predicted = false;
        rememberKb(layoutH - vv.height);
        applyTyping(vv.offsetTop, vv.height, true);
      } else if (!predicting) {
        // No keyboard after all (or a hardware keyboard): back to normal
        info.predicted = false;
        applyTyping(vv.offsetTop, vv.height, false);
      }
      // else: keyboard still rising, keep the predicted layout
    }
    showDebug();
  }

  function rect(sel) {
    var e = document.querySelector(sel);
    if (!e) return '-';
    var r = e.getBoundingClientRect();
    return Math.round(r.top) + '..' + Math.round(r.bottom);
  }
  function showDebug() {
    if (!debug) return;
    var d = document.getElementById('kfi-debug');
    if (!d) { d = document.createElement('div'); d.id = 'kfi-debug'; document.body.appendChild(d); }
    // Sit in the empty space between the question and the answer box
    var y = vv ? vv.offsetTop + vv.height * 0.36 : 280;
    var cardNow = document.querySelector('.ds-card:not(.gone)');
    if (info.typing && cardNow) y = cardNow.getBoundingClientRect().bottom + 4;
    d.style.top = Math.round(y) + 'px';
    var g = game();
    var ios = (navigator.userAgent.match(/OS (\d+[_\d]*) like Mac/) || [])[1] || '?';
    var adEl = document.getElementById('fixed_container_bottom');
    d.textContent =
      'fix v' + VERSION + '  iOS ' + ios.replace(/_/g, '.') + '  ' + (/CriOS/.test(navigator.userAgent) ? 'Chrome' : 'Safari?') + '\n' +
      'inner ' + innerWidth + 'x' + innerHeight + '  client ' + html.clientWidth + 'x' + html.clientHeight + '  scrollY ' + Math.round(scrollY) + '\n' +
      'vv h ' + (vv ? Math.round(vv.height) + ' top ' + Math.round(vv.offsetTop) + ' scale ' + vv.scale.toFixed(2) : 'none') + '  closedH ' + closedHeight + '\n' +
      'typing ' + !!info.typing + '  kb ' + !!info.kb + '  pred ' + !!info.predicted + '/' + kbGuess() + '  phase ' + (g ? g.dataset.phase : '-') +
      '  adsHidden ' + html.classList.contains('kfi-noad') + '/' + document.querySelectorAll('[data-kfi-hidden]').length + '\n' +
      'siteAd ' + info.base + '  hidden ' + info.hidden + '  cover ' + info.cover + '  lift ' + info.lift + '\n' +
      'game ' + rect('.ds-root') + '  dock ' + rect('.ds-dock') + '  input ' + rect('.ds-input') + '\n' +
      'card ' + rect('.ds-card') + '  adBox ' + rect('#fixed_container_bottom') + ' z ' + (adEl ? getComputedStyle(adEl).zIndex : '-');
  }

  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; update(); });
  }
  if (vv) { vv.addEventListener('resize', schedule); vv.addEventListener('scroll', schedule); }
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('orientationchange', function () { closedHeight = 0; schedule(); });
  document.addEventListener('focusin', function () {
    schedule();
    [100, 250, 450, 700, 1000].forEach(function (ms) { setTimeout(update, ms); });
  }, true);
  document.addEventListener('focusout', function () { setTimeout(update, 0); }, true);
  // Ads load and resize late; re-check twice a second
  setInterval(update, 500);

  window.__kfi = {
    version: VERSION,
    update: update,
    toast: toast,
    debug: function (on) { debug = on !== false; if (!debug) { var d = document.getElementById('kfi-debug'); if (d) d.remove(); } update(); },
    fakeKeyboard: function (px) { fakeKb = px || 0; update(); }
  };
  update();
  toast('iPhone fix on');
})();
