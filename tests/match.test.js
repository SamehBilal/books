// node tests/match.test.js
const test = require('node:test'), assert = require('node:assert');
const M = require('../js/match.js');
const b = (title, author = '', more = {}) => ({ title, author, ...more });

test('search forgives typos, accents, articles and word order', () => {
  const lib = [b('The Left Hand of Darkness', 'Ursula K. Le Guin'), b('Les Misérables', 'Victor Hugo'), b('Dune', 'Frank Herbert')];
  for (const [q, want] of [['left hand darknes', 0], ['miserables', 1], ['le guin', 0], ['herbert dune', 2], ['dun', 2]])
    assert.equal(M.search(lib, q)[0]?.book, lib[want], q);
  assert.equal(M.search(lib, 'neuromancer').length, 0);
});
test('a stray word gives near matches, not a flat no', () => {
  const lib = [b('The Da Vinci Code', 'Dan Brown'), b('Great Expectations', 'Charles Dickens')];
  const r = M.search(lib, 'da vinci code illustrated edition');
  assert.equal(r[0].book, lib[0]);
  assert.ok(r[0].score < M.NEAR);
  assert.ok(M.search(lib, 'da vinci code')[0].score >= M.NEAR);
  assert.equal(M.search(lib, 'the great gatsby').length, 0);
  assert.equal(M.search(lib, 'the').length, 1);
});
test('Arabic spelling variants match', () => {
  const lib = [b('أولاد حارتنا', 'نجيب محفوظ'), b('موسم الهجرة إلى الشمال', 'الطيب صالح')];
  assert.equal(M.search(lib, 'اولاد حارتنا')[0].book, lib[0]);
  assert.equal(M.search(lib, 'موسم الهجره الي الشمال')[0].book, lib[1]);
  assert.equal(M.search(lib, 'محفوظ')[0].book, lib[0]);
});
test('ISBN-10 and ISBN-13 are the same edition', () => {
  assert.equal(M.isbn13('0-441-17271-7'), '9780441172719');
  assert.ok(M.same(b('X', '', { isbn: '0441172717' }), b('Y', '', { isbn: '978-0-441-17271-9' })));
  assert.equal(M.search([b('Dune', '', { isbn: '0441172717' })], '9780441172719').length, 1);
});
test('same book', () => {
  assert.ok(M.same(b('Dune'), b('dune', 'Frank Herbert')));
  assert.ok(M.same(b('Dune: Deluxe Edition', 'F. Herbert'), b('Dune', 'Frank Herbert')));
  assert.ok(M.same(b('The Hobbit'), b('Hobbit, The')));
});
test('not the same book', () => {
  assert.ok(!M.same(b('Dune'), b('Dune Messiah')));
  assert.ok(!M.same(b('Berserk Vol. 1'), b('Berserk Vol. 2')));
  assert.ok(!M.same(b('Berserk', '', { volume: '1' }), b('Berserk', '', { volume: '2' })));
  assert.ok(!M.same(b('Emma', 'Jane Austen'), b('Emma', 'Kaoru Mori')));
  assert.ok(!M.same(b('Star Wars: Thrawn'), b('Star Wars: Bloodline')));
});
test('list lines', () => {
  const p = (s, title, author = '') => assert.deepEqual(M.parseLine(s), { title, author }, s);
  p('أولاد حارتنا - نجيب محفوظ', 'أولاد حارتنا', 'نجيب محفوظ');
  p('١. الأيام / طه حسين', 'الأيام', 'طه حسين');
  p('12- عزازيل تأليف: يوسف زيدان', 'عزازيل', 'يوسف زيدان');
  p('12 - عزازيل', 'عزازيل');
  p('يوتوبيا\tأحمد خالد توفيق', 'يوتوبيا', 'أحمد خالد توفيق');
  p('1984 - جورج أورويل', '1984', 'جورج أورويل');
  p('1984', '1984');
  p('Moby-Dick', 'Moby-Dick');
});
