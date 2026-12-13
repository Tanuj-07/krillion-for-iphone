// Builds the GitHub Pages site in docs/.
// Usage: node build.js
//
// docs/fix.js            the fix itself (bookmarklet-src.js). Bookmarks and the
//                        Shortcut load it fresh on every tap, so pushing a new
//                        fix.js updates everyone at once.
// docs/index.html        share page (page-template.html + the short link)
// docs/make-shortcut.html  steps for building the iPhone Shortcut once
// bookmarklet-full.txt   self-contained bookmark (no network), kept as a backup
const fs = require('fs');
const path = require('path');

const SITE = 'https://tanuj-07.github.io/krillion-for-iphone/';
const FIX_URL = SITE + 'fix.js';
const out = path.join(__dirname, 'docs');
fs.mkdirSync(out, { recursive: true });

const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(out, f), s);
const noHtml = (name, s) => { if (/[<&]/.test(s)) throw new Error(name + ' needs HTML escaping'); return s; };

// 1. The fix, served as a file
const src = read('bookmarklet-src.js');
new Function(src); // must parse
write('fix.js', src);

// 2. Short bookmark: loads the latest fix.js (Date.now() skips any cached copy)
const loader = `(function(){var s=document.createElement('script');s.src='${FIX_URL}?v='+Date.now();document.body.appendChild(s)})()`;
new Function(loader);
const shortLink = 'javascript:' + loader;

// 3. Shortcut code for "Run JavaScript on Web Page" (must call completion)
const shortcutCode = `var s=document.createElement('script');s.src='${FIX_URL}?v='+Date.now();document.body.appendChild(s);completion(true);`;

// 4. Backup: the whole fix in one bookmark, works without the site
const squashed = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n').replace(/\s+/g, ' ').trim();
new Function(squashed);
fs.writeFileSync(path.join(__dirname, 'bookmarklet-full.txt'), 'javascript:' + encodeURIComponent(squashed));

// 5. Pages. The Shortcut button only shows once shortcut-url.txt has the iCloud link.
let shortcutUrl = '';
try { shortcutUrl = read('shortcut-url.txt').trim(); } catch (e) { /* not made yet */ }
if (shortcutUrl && !/^https:\/\/www\.icloud\.com\/shortcuts\/[A-Za-z0-9]+$/.test(shortcutUrl)) {
  throw new Error('shortcut-url.txt should be an https://www.icloud.com/shortcuts/... link');
}

write('index.html', read('page-template.html')
  .replace('{{LINK}}', noHtml('link', shortLink))
  .replace('{{SHORTCUT_URL}}', shortcutUrl)
  .replace('{{SHORTCUT_HIDDEN}}', shortcutUrl ? '' : 'hidden'));
write('make-shortcut.html', read('make-shortcut-template.html')
  .replace('{{SHORTCUT_CODE}}', noHtml('shortcut code', shortcutCode)));

// Userscripts app installs from a .user.js address
fs.copyFileSync(path.join(__dirname, 'krillion-for-iphone.user.js'), path.join(out, 'krillion-for-iphone.user.js'));

// Old builds
for (const f of ['bookmarklet.txt']) { try { fs.unlinkSync(path.join(__dirname, f)); } catch (e) {} }

console.log(`short link ${shortLink.length} chars, shortcut ${shortcutUrl ? 'on' : 'not made yet'} -> docs/`);
