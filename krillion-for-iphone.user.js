// ==UserScript==
// @name         Krillion for iPhone
// @namespace    krillion-for-iphone
// @version      1.0.0
// @description  Fixes Krillion's layout on iPhone: keeps the prompt, timer and answer box on screen while the keyboard is open, and makes faint text readable.
// @match        https://krillion.io/*
// @match        https://www.krillion.io/*
// @run-at       document-start
// @inject-into  content
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // ---------- 1. Styles ----------
  // "kfi-typing": the answer box has focus  -> game is pinned to the visible area
  // "kfi-kb":     the on-screen keyboard is up -> compact layout so everything fits
  const css = `
  /* Readability on small screens (no keyboard needed) */
  @media (max-width: 700px) {
    .ds-subline,
    .ds-surface-note,
    .ds-howto summary,
    .ds-howto ul,
    .ds-intro-meta,
    .ds-intro-meta a,
    .ds-card .hint,
    .ds-prompt-count,
    .ds-amb,
    .ds-landed .tsub {
      color: #d4e0f2 !important;
      text-shadow: #050a14 1px 0 0, #050a14 -1px 0 0, #050a14 0 1px 0, #050a14 0 -1px 0,
                   rgba(5, 10, 20, 0.8) 0 0 6px !important;
    }
    .ds-tagline {
      text-shadow: #050a14 1px 0 0, #050a14 -1px 0 0, #050a14 0 1px 0, #050a14 0 -1px 0,
                   rgba(77, 227, 255, 0.5) 0 0 12px !important;
    }
    .ds-amb .dash { color: rgba(212, 224, 242, 0.6) !important; }
    .ds-input::placeholder { color: #a9bbd8 !important; opacity: 1 !important; }
  }

  /* Pinned to the part of the screen you can see */
  html.kfi-typing .ds-root {
    top: var(--kfi-top, 0px) !important;
    bottom: auto !important;
    height: var(--kfi-h, 100%) !important;
    translate: none !important;
  }
  html.kfi-typing .ds-root .ds-dock { bottom: 0 !important; }

  /* Keyboard is up: compact layout */
  html.kfi-kb .ds-root { z-index: 2147483000 !important; }
  html.kfi-kb .ds-hud { padding-top: 4px !important; }
  html.kfi-kb .ds-hud .label { font-size: 9px !important; }
  html.kfi-kb .ds-depth-num,
  html.kfi-kb .ds-score-num { font-size: 20px !important; }
  html.kfi-kb .ds-card {
    translate: 0 var(--kfi-card-shift, 0px) !important;
    padding: 8px 12px !important;
    animation: none !important;
  }
  html.kfi-kb .ds-card .rnd,
  html.kfi-kb .ds-card .hint { display: none !important; }
  html.kfi-kb .ds-card .prompt {
    font-size: clamp(20px, 6.4vw, 28px) !important;
    margin: 0 !important;
  }
  html.kfi-kb .ds-mascot,
  html.kfi-kb .ds-mute,
  html.kfi-kb .ds-correction,
  html.kfi-kb [class*="SiteMenu-module"][class*="trigger"] { visibility: hidden !important; }
  html.kfi-kb .ds-root .ds-dock {
    padding-top: 6px !important;
    padding-bottom: 8px !important;
  }
  html.kfi-kb .ds-reject { bottom: 76px !important; }
  `;

  function addStyle() {
    if (document.getElementById('kfi-style')) return;
    const s = document.createElement('style');
    s.id = 'kfi-style';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  addStyle();
  document.addEventListener('DOMContentLoaded', addStyle);

  // ---------- 2. Keyboard handling ----------
  const root = document.documentElement;
  const vv = window.visualViewport;
  let closedHeight = 0;

  function typingInGame() {
    const a = document.activeElement;
    return !!(a && a.matches && a.matches('.ds-root .ds-input'));
  }

  // The prompt card scrolls with the ocean, so measure it and slide it to
  // just under the depth/score bar.
  let cardShift = 0;
  let cardTimer = 0;
  function alignCard() {
    const game = document.querySelector('.ds-root');
    const card = game && game.querySelector('.ds-card:not(.gone)');
    if (!card) return;
    const hud = game.querySelector('.ds-hud');
    const gameTop = game.getBoundingClientRect().top;
    const hudBottom = hud ? hud.getBoundingClientRect().bottom - gameTop : 50;
    const natural = card.getBoundingClientRect().top - gameTop - cardShift;
    const want = Math.max(44, hudBottom) + 6;
    const shift = Math.round(want - natural);
    if (shift !== cardShift) {
      cardShift = shift;
      root.style.setProperty('--kfi-card-shift', shift + 'px');
    }
  }

  // top/height = the visible area; kbOpen = keyboard is covering part of the screen
  function apply(top, height, kbOpen) {
    root.style.setProperty('--kfi-top', Math.max(0, top) + 'px');
    root.style.setProperty('--kfi-h', height + 'px');
    root.classList.add('kfi-typing');
    root.classList.toggle('kfi-kb', kbOpen);
    if (kbOpen) {
      alignCard();
      if (!cardTimer) cardTimer = setInterval(alignCard, 200);
    } else {
      stopCard();
    }
  }

  function stopCard() {
    clearInterval(cardTimer);
    cardTimer = 0;
    cardShift = 0;
    root.style.removeProperty('--kfi-card-shift');
  }

  function clear() {
    stopCard();
    root.classList.remove('kfi-typing', 'kfi-kb');
    root.style.removeProperty('--kfi-top');
    root.style.removeProperty('--kfi-h');
  }

  function update() {
    if (!vv) return;
    const layoutH = document.documentElement.clientHeight;
    if (!typingInGame()) {
      closedHeight = Math.max(layoutH, vv.height);
      clear();
      return;
    }
    if (Math.abs(vv.scale - 1) > 0.05) return; // user pinch-zoomed: leave it alone
    const base = Math.max(closedHeight, layoutH);
    const kbOpen = base - vv.height > 120;
    // offsetTop follows iOS scrolling the page when the keyboard opens
    apply(vv.offsetTop, vv.height, kbOpen);
  }

  let raf = 0;
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; update(); });
  }

  if (vv) {
    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', () => { closedHeight = 0; schedule(); });
  document.addEventListener('focusin', schedule, true);
  document.addEventListener('focusout', () => setTimeout(update, 0), true);
  // The keyboard animates in over ~300 ms; re-check a few times after focus
  document.addEventListener('focusin', () => {
    [100, 250, 450, 700].forEach((ms) => setTimeout(update, ms));
  }, true);

  // For testing in a desktop browser: KFI.fakeKeyboard(330) / KFI.fakeKeyboard(0)
  window.KFI = {
    update,
    fakeKeyboard(px) {
      if (!px) { clear(); return; }
      const h = document.documentElement.clientHeight - px;
      apply(0, h, true);
    },
  };
})();
