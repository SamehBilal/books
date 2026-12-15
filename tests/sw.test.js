// The service worker's version must match its files, or visitors keep the old page. Fix with: node tests/sw.test.js --stamp
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..');
const file = path.join(root, 'sw.js'), text = fs.readFileSync(file, 'utf8');
const files = [...text.matchAll(/^  '([^']+)',\r?$/gm)].map(m => m[1]), h = crypto.createHash('sha256');
// Line endings differ between computers, so they don't count.
for (const f of [...files.map(f => path.join(root, f))]) h.update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
h.update(text.replace(/\r\n/g, '\n').replace(/VERSION = '\w*'/, ''));
const want = h.digest('hex').slice(0, 10), now = text.match(/VERSION = '(\w*)'/)[1];
if (process.argv.includes('--stamp')) { fs.writeFileSync(file, text.replace(/VERSION = '\w*'/, `VERSION = '${want}'`)); console.log('stamped', want); }
else {
  const test = require('node:test'), assert = require('node:assert');
  test('sw.js version matches its files', () => assert.equal(now, want));
  test('every page script and stylesheet is kept for offline', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    for (const m of html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) assert.ok(files.includes(m[1]), m[1]);
  });
}
