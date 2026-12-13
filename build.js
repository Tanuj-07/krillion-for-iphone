// Turns bookmarklet-src.js into bookmarklet.txt (one javascript: link).
// Usage: node build.js
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'bookmarklet-src.js'), 'utf8');
const code = src
  .split('\n')
  .filter((line) => !line.trim().startsWith('//'))
  .join('\n')
  .replace(/\s+/g, ' ')
  .trim();

// Check it still parses before writing
new Function(code);

const link = 'javascript:' + encodeURIComponent(code);
fs.writeFileSync(path.join(__dirname, 'bookmarklet.txt'), link);
console.log(`code ${code.length} chars, link ${link.length} chars -> bookmarklet.txt`);

// Share page: the link goes into the page's textarea
const tpl = fs.readFileSync(path.join(__dirname, 'page-template.html'), 'utf8');
if (/[<&]/.test(link)) throw new Error('link has characters that need HTML escaping');
// docs/ is what GitHub Pages serves
const out = path.join(__dirname, 'docs');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), tpl.replace('{{LINK}}', link));
// Served so the Userscripts app can install it from a .user.js address
fs.copyFileSync(path.join(__dirname, 'krillion-for-iphone.user.js'), path.join(out, 'krillion-for-iphone.user.js'));
console.log('docs/ written');
