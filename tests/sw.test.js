// The service worker's version must match its files, or visitors keep the old page. Fix with: node tests/sw.test.js --stamp
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..');
const file = path.join(root, 'sw.js'), text = fs.readFileSync(file, 'utf8');
const files = [...text.matchAll(/^  '([^']+)',\r?$/gm)].map(m => m[1]), h = crypto.createHash('sha256');
// Everything the app saves for offline besides the files above: covers, fonts, pictures and icons.
const list = path.join(root, 'assets/offline.json'), walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(x => x.isDirectory() ? walk(d + '/' + x.name) : d + '/' + x.name);
const art = JSON.stringify(walk('assets').filter(f => /\.(woff2|webp|png|jpg|svg)$/.test(f) && !f.startsWith('assets/screenshots/')), null, 1) + '\n';
if (process.argv.includes('--stamp')) fs.writeFileSync(list, art);
// Line endings differ between computers, so they don't count.
for (const f of [...files.map(f => path.join(root, f))]) h.update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
h.update(text.replace(/\r\n/g, '\n').replace(/VERSION = '\w*'/, ''));
const want = h.digest('hex').slice(0, 10), now = text.match(/VERSION = '(\w*)'/)[1];
if (process.argv.includes('--stamp')) { fs.writeFileSync(file, text.replace(/VERSION = '\w*'/, `VERSION = '${want}'`)); console.log('stamped', want); }
else {
  const test = require('node:test'), assert = require('node:assert');
  test('sw.js version matches its files', () => assert.equal(now, want));
  test('assets/offline.json lists every picture and font', () => assert.equal(fs.readFileSync(list, 'utf8').replace(/\r\n/g, '\n'), art));
  test('the manifest points at real files', () => {
    const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
    for (const x of [...m.icons, ...m.screenshots, ...m.shortcuts.flatMap(s => s.icons)]) assert.ok(fs.existsSync(path.join(root, x.src)), x.src);
  });
  test('the share picture and icons in the page are real files', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), at = 'https://samehbilal.github.io/books/';
    const found = [...html.matchAll(/(?:property="og:image" content|rel="apple-touch-icon"[^>]* href)="([^"]+)"/g)].map(m => m[1].replace(at, ''));
    assert.equal(found.length, 2);
    for (const f of found) assert.ok(fs.existsSync(path.join(root, f)), f);
  });
  test('every page script and stylesheet is kept for offline', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    for (const m of html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) assert.ok(files.includes(m[1]), m[1]);
  });
}
