// node tests/import.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const I = require('../js/import.js');

test('Goodreads export', () => {
  const rows = I.goodreads('﻿Book Id,Title,Author,ISBN,ISBN13,My Rating,Publisher,Year Published,Date Added,Exclusive Shelf,Private Notes,Owned Copies\r\n' +
    '1,"يوتوبيا",أحمد  خالد توفيق,"=""9774266307""","=""9789774266300""",4,دار ميريت,2008,2020/05/01,read,"a ""quoted"", note\nsecond line",1\r\n' +
    '2,"Dune Messiah (Dune, #2)",Frank Herbert,"=""""","=""""",0,,,2021/01/02,to-read,,0\r\n');
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].owned, rows[0].book.isbn, rows[0].book.author, rows[0].book.read], [true, '9789774266300', 'أحمد خالد توفيق', 'done']);
  assert.equal(rows[0].book.notes, 'My rating: 4/5\na "quoted", note\nsecond line');
  assert.deepEqual([rows[1].book.title, rows[1].book.series, rows[1].book.volume, rows[1].book.read, rows[1].book.isbn], ['Dune Messiah', 'Dune', '2', 'want', '']);
  assert.equal(I.goodreads('a,b\n1,2'), null);
});

test('book-list export', () => {
  const b = I.bookList({ fair: [{ title: 'عزازيل', authors: ['يوسف زيدان'], edition: 'الخامسة', place: { where: 'fair', hall: '2', sec: 'B', num: '14', pub: 'الشروق' }, coverId: 5 }],
    bought: [{ title: 'نبض', cover: 'https://archive.org/services/img/abc_1' }], maybe: [null, {}] });
  assert.equal(b.length, 2);
  assert.deepEqual([b[0].own, b[0].covers[0]], ['yes', 'https://archive.org/cors/abc_1/__ia_thumb.jpg']);
  assert.deepEqual([b[1].buy, b[1].hall, b[1].stand, b[1].shop, b[1].wantEdition], [true, '2', 'B14', 'الشروق', 'الخامسة']);
});

// A file missing from this list would make the installed app break offline.
test('the offline copy holds every file the page uses', () => {
  const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
  const listed = [...read('sw.js').match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  listed.filter(f => f !== './').forEach(f => assert.ok(fs.existsSync(path.join(root, f)), f));
  const html = [...read('index.html').matchAll(/(?:src|href)="((?:js|css|assets)\/[^"]+|manifest[^"]+)"/g)].map(m => m[1]);
  const used = html.flatMap(f => [f, ...(f.endsWith('.css') ? [...read(f).replace(/url\("data:[^"]*"\)/g, "").matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => m[1]).filter(u => !/^(data:|#|https?:)/.test(u)).map(u => path.posix.join(path.posix.dirname(f), u)) : [])]);
  used.forEach(f => assert.ok(listed.includes(f), 'not in sw.js: ' + f));
});
