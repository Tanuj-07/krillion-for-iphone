// ==UserScript==
// @name         Krillion for iPhone
// @namespace    krillion-for-iphone
// @version      2.0.0
// @description  Unofficial fix for Krillion on iPhone: keeps the question, timer and answer box clear of the keyboard and the bottom ad, and makes faint text readable.
// @match        https://krillion.io/*
// @match        https://www.krillion.io/*
// @run-at       document-end
// @inject-into  content
// @grant        none
// @homepageURL  https://tanuj-07.github.io/krillion-for-iphone/
// ==/UserScript==

// Loads the same fix the bookmark and Shortcut use, fresh each visit, so this
// script never needs updating when the fix changes.
(function () {
  'use strict';
  var s = document.createElement('script');
  s.src = 'https://tanuj-07.github.io/krillion-for-iphone/fix.js?v=' + Date.now();
  (document.body || document.documentElement).appendChild(s);
})();
