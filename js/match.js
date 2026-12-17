// Title matching: forgiving search, and "is this the same book?" for spotting duplicates.
// Works for English and Arabic. No DOM here, so tests/match.test.js can run it in node.
(function (root) {
  const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'to']);

  function norm(s) {
    return String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
      .replace(/ـ/g, '').replace(/[ٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function tokens(s) {
    const all = norm(s).split(' ').filter(Boolean).map(t => (t.length > 4 && t.startsWith('ال') ? t.slice(2) : t));
    const kept = all.filter(t => !STOP.has(t));
    return kept.length ? kept : all;
  }

  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = row;
    }
    return prev[b.length];
  }

  const isNum = t => /^\d+$/.test(t);

  // How well one typed word fits one stored word, 0 to 1. Numbers must be exact or a prefix.
  function wordScore(q, t) {
    if (q === t) return 1;
    if (q.length >= 2 && t.startsWith(q)) return 0.9;
    if (isNum(q) || isNum(t)) return 0;
    if (q.length >= 4 && t.length >= 4 && distance(q, t, 1) <= 1) return 0.75;
    if (q.length >= 7 && distance(q, t, 2) <= 2) return 0.65;
    if (q.length >= 4 && t.includes(q)) return 0.6;
    return 0;
  }

  // ISBN-10 and ISBN-13 of one edition compare equal.
  function isbn13(s) {
    const d = String(s || '').replace(/[\s-]/g, '').toUpperCase();
    if (/^97[89]\d{10}$/.test(d)) return d;
    if (!/^\d{9}[\dX]$/.test(d)) return '';
    const core = '978' + d.slice(0, 9);
    const sum = [...core].reduce((n, c, i) => n + c * (i % 2 ? 3 : 1), 0);
    return core + (10 - sum % 10) % 10;
  }

  function score(book, query) {
    const isbn = isbn13(query);
    if (isbn) return isbn13(book.isbn) === isbn ? 3 : 0;
    const qs = tokens(query);
    if (!qs.length) return 0;
    const title = STOP.has(qs[0]) ? norm(book.title).split(' ') : tokens(book.title);
    const other = tokens([book.author, book.translator, book.series, book.volume, book.publisher, book.topic, book.isbn].filter(Boolean).join(' '));
    let sum = 0, found = 0, inTitle = false;
    for (const q of qs) {
      const t1 = Math.max(0, ...title.map(t => wordScore(q, t)));
      const best = Math.max(t1, ...other.map(t => wordScore(q, t) * 0.8));
      if (best) found++;
      if (t1) inTitle = true;
      sum += best;
    }
    // Some words missing: a near match, scored under 0.5, so the page never says a flat "no".
    if (found < qs.length) return inTitle && found / qs.length >= 0.6 ? sum / qs.length / 2 : 0;
    const nt = norm(book.title), nq = norm(query);
    return sum / qs.length + (nt === nq ? 1 : nt.startsWith(nq) ? 0.3 : 0);
  }

  const NEAR = 0.5;
  function search(books, query) {
    return books.map(book => ({ book, score: score(book, query) })).filter((r, i, all) => r.score > 0 && (r.score >= NEAR || !all.some(x => x.score >= NEAR)))
      .sort((a, b) => b.score - a.score || a.book.title.localeCompare(b.book.title));
  }

  const mainTitle = s => String(s || '').split(/[:(–—]/)[0];
  const covers = (a, b) => a.every(x => b.some(y => x === y || (x.length >= 4 && !isNum(x) && !isNum(y) && distance(x, y, 1) <= 1)));
  const sameWords = (a, b) => a.length > 0 && b.length > 0 && covers(a, b) && covers(b, a);

  // Same work, whatever the edition: equal ISBN, or the same title by a compatible author.
  function same(a, b) {
    const ia = isbn13(a.isbn), ib = isbn13(b.isbn);
    if (ia && ia === ib) return true;
    const ta = tokens(a.title), tb = tokens(b.title);
    const nums = (t, v) => [...t.filter(isNum), ...tokens(v)].sort().join();
    const na = nums(ta, a.volume), nb = nums(tb, b.volume);
    if (na && nb && na !== nb) return false;
    // The comic made from a novel is another book.
    const comic = x => /مصوره|كوميكس/.test(norm(x.title));
    if (comic(a) !== comic(b)) return false;
    const full = sameWords(ta, tb);
    const ma = tokens(mainTitle(a.title)), mb = tokens(mainTitle(b.title));
    // "Dune" and "Dune: Deluxe Edition" are one book; two different subtitles are not.
    const oneHasSubtitle = norm(mainTitle(a.title)) === norm(a.title) || norm(mainTitle(b.title)) === norm(b.title);
    if (!full && !(oneHasSubtitle && sameWords(ma, mb))) return false;
    const aa = tokens(a.author), ab = tokens(b.author);
    if (!aa.length || !ab.length) return true;
    // One shared first name is not enough (إبراهيم أحمد عيسى is not أحمد خالد توفيق): two shared words, or the same last name.
    const near = (x, y) => x.length > 1 && wordScore(x, y) >= 0.65;
    const shared = aa.filter(x => ab.some(y => near(x, y))).length;
    return shared >= Math.min(2, aa.length, ab.length) || near(aa[aa.length - 1], ab[ab.length - 1]);
  }

  // Editions of one work, found fast: books are sorted into boxes by their main title once, then compared inside the box.
  function editions(books) {
    const key = b => tokens(mainTitle(b.title)).sort().join(' '), box = new Map();
    books.forEach(b => { const k = key(b); box.has(k) ? box.get(k).push(b) : box.set(k, [b]); });
    return b => (box.get(key(b)) || []).filter(x => x !== b && x.id !== b.id && same(x, b));
  }

  // "3. أولاد حارتنا - نجيب محفوظ" -> title and author. Also takes / | tabs (from Excel) and "تأليف".
  function parseLine(line) {
    const s = String(line).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()
      .replace(/^(?:[-*•]\s+|[\d٠-٩]{1,3}\s*[.)]\s*(?=\D)|[\d٠-٩]{1,3}\s*[-–]\s+)/, '').trim();
    const m = s.match(/^(.+?)(?:\s+[-–—|/]\s+|\s*\t+\s*|\s*[،,]?\s+تأليف\s*:?\s+)(.+)$/);
    return { title: (m ? m[1] : s).trim(), author: m ? m[2].replace(/\s*\t+\s*/g, ' ').trim() : '' };
  }

  const api = { parseLine, norm, tokens, isbn13, NEAR, score, search, same, editions };
  if (typeof module !== 'undefined') module.exports = api; else root.Match = api;
})(this);
