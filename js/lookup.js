// Book details and covers from two open catalogues.
// Open Library: translations, older books, anything in English. It often stores Arabic books in Latin
//   letters ("Mawsim al-hijrah") or in both scripts at once, so Arabic typed by the user always wins.
// Internet Archive (Arabic only): the Bibliotheca Alexandrina's records and many Arabic covers. Only the
//   record and the cover thumbnail are used. Its titles are messy, so they are cleaned and merged here.
//   Adapted from the search in the book-list app.
(function () {
  const arabic = s => /\p{Script=Arabic}/u.test(s || '');
  const trim = s => s.replace(/\s+/g, ' ').replace(/^[\s.,،:()[\]\-–—|]+|[\s.,،:()[\]\-–—|]+$/g, '');
  // "عزازيل / Azazeel / Youssef Zidan" -> "عزازيل"
  const arabicPart = s => trim(String(s).split(/[/|=]/).find(arabic).replace(/[\p{Script=Latin}\p{M}'’`]+/gu, ' '));
  const one = x => Array.isArray(x) ? x[0] : x;

  async function json(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }

  // ---------- Open Library ----------
  async function openLibrary(query, isbn) {
    const p = new URLSearchParams({ limit: 8, fields: 'title,author_name,author_alternative_name,first_publish_year,cover_i' });
    if (isbn) p.set('isbn', isbn); else p.set('q', query.trim());
    return ((await json('https://openlibrary.org/search.json?' + p)).docs || []).map(d => {
      const names = d.author_name || [], alt = d.author_alternative_name || [];
      const title = arabic(d.title) ? arabicPart(d.title) : d.title;
      const ar = arabic(d.title) && [...names, ...alt].find(arabic);
      return { title, author: ar ? arabicPart(ar) : names.slice(0, 2).join(', '), names: [...names, ...alt], year: d.first_publish_year < new Date().getFullYear() ? d.first_publish_year : '', publisher: '',
        covers: d.cover_i ? [`https://covers.openlibrary.org/b/id/${+d.cover_i}-M.jpg`] : [], rank: 2 };
    });
  }

  // ---------- Internet Archive ----------
  // Catalogues often drop the hamza, so each word is asked for both ways, in the title or the author.
  const ways = w => { const plain = w.replace(/[أإآ]/g, 'ا').replace(/ى$/, 'ي'); return plain === w ? w : `(${w} OR ${plain})`; };
  async function archive(query, isbn) {
    const words = query.replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim().split(' ').filter(w => w.length > 1);
    if (!isbn && !words.length) return [];
    const q = (isbn ? `isbn:${isbn}` : words.map(w => `(title:${ways(w)} OR creator:${ways(w)})`).join(' AND ')) + ' AND mediatype:texts';
    const p = new URLSearchParams({ q, rows: 40, output: 'json' });
    ['identifier', 'title', 'creator', 'publisher', 'date'].forEach(f => p.append('fl[]', f));
    return ((await json('https://archive.org/advancedsearch.php?' + p)).response?.docs || []).map(d => record(d)).filter(Boolean);
  }
  // «توفيق، احمد خالد.» -> «احمد خالد توفيق»
  function person(s) {
    s = trim(String(s || '').replace(/["“”]/g, '').replace(/\(?\d{4}\s*-\s*(\d{4})?\)?/g, ''));
    const m = s.match(/^([^،,]+)[،,]\s*([^،,]+)/);
    return m ? `${m[2]} ${m[1]}` : s;
  }
  const JUNK = /www|\.(com|net|org)|pdf|7z|\d{4,}|موقع|مكتبة|تحميل|مسموع|رواياتي|نسخ[ةه]|كتب\b|مجموعة|قراءة في|ملخص/i;
  const GENRE = /\s+-\s+(قصص|قصة|رواية|روايه|مقالات|شعر|ديوان|مسرحية|سيرة|خواطر|نصوص|دراسة|دراسات)\.?$/;
  let writers;
  function record(d) {
    const library = /^AAlexandrina-/.test(d.identifier);
    // «424530 - ساق البامبو - رواية», «شاشة 1 الأيام طه حسين», «ساق البامبو #عصير الكتب»
    let title = trim(String(one(d.title) || '').replace(/_/g, ' ').replace(/#.*$/, '').replace(/^\d{4,}\s*-?\s*/, '').replace(GENRE, ''));
    let author = [].concat(d.creator || []).map(person).find(arabic) || '';
    if (author) author = arabicPart(author);
    if (library && arabic(title)) title = arabicPart(title);
    if (!library) {
      title = trim(title.replace(/^(شاشة\s*)?\d{1,2}\s+(?=\D)/, '').replace(/^(رواية|كتاب|ديوان)\s+(?=\S)/, ''));
      if (JUNK.test(author) || !author.includes(' ')) author = '';
      // An upload's title usually carries the author: «أحمد مراد الفيل الأزرق». Take out any writer we know.
      writers ||= [...new Set(KNOWN.map(k => k.author).filter(a => a.includes(' ')))].map(a => [a, Match.norm(a)]);
      const t = ` ${Match.norm(title)} `, w = [[author, Match.norm(author)], ...writers].find(([, n]) => n && t.includes(` ${n} `));
      if (w && t.trim() !== w[1]) {
        const bare = title.split(/\s+/), size = w[1].split(' ').length;
        const at = bare.findIndex((_, i) => Match.norm(bare.slice(i, i + size).join(' ')) === w[1]);
        if (at >= 0) { bare.splice(at, size); title = trim(bare.join(' ')); author = w[0]; }
      }
    }
    if (!library) {
      title = trim(title.replace(/(\s+(ل|لـ|ـ|للدكتور|للكاتبة?|تأليف|بقلم|د|كتاب|رواية|سيرة ذاتية))+$/, ''));
      if (/\p{Script=Latin}|\.\./u.test(title) || writers.some(([, n]) => n === Match.norm(title))) return null;
    }
    if (!arabic(title) || Match.norm(title).length < 2 || JUNK.test(title)) return null;
    const publisher = trim(String(one(d.publisher) || ''));
    return { title, author, names: author ? [author] : [], year: library ? (String(one(d.date) || '').match(/\d{4}/) || [''])[0] : '', publisher: arabic(publisher) ? publisher : '',
      covers: [`https://archive.org/cors/${encodeURIComponent(d.identifier)}/__ia_thumb.jpg`], rank: library ? 3 : author ? 1 : 0 };
  }

  // ---------- Both together ----------
  // Best records first; the same book from elsewhere only fills the gaps.
  function merge(docs) {
    const out = [];
    for (const d of [...docs].sort((a, b) => b.rank - a.rank)) {
      const twin = out.find(x => arabic(x.title) === arabic(d.title) && (Match.same(x, d) || (Match.same({ title: x.title }, { title: d.title }) && d.names.some(n => Match.same(x, { title: d.title, author: n })))));
      if (!twin) { out.push({ ...d }); continue; }
      for (const k of ['author', 'year', 'publisher']) twin[k] = twin[k] || d[k];
      twin.names = [...twin.names, ...d.names];
      twin.covers = [...twin.covers, ...d.covers];
    }
    return out;
  }
  async function find(query) {
    const isbn = Match.isbn13(query), ar = arabic(query);
    const got = await Promise.allSettled([openLibrary(query, isbn), ...(ar || isbn ? [archive(query, isbn)] : [])]);
    if (got.every(r => r.status === 'rejected')) throw got[0].reason;
    const docs = got.flatMap(r => r.value || []);
    if (!ar) return isbn ? merge(docs) : docs;
    const fit = d => Match.score(d, query) + d.rank / 20;
    return merge(docs).sort((a, b) => fit(b) - fit(a)).slice(0, 12);
  }

  // The first cover that really loads, shrunk and kept, so it also shows offline.
  async function picture(covers) {
    let why;
    for (const url of [].concat(covers).slice(0, 4)) {
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error(r.status);
        return await Cover.fromBlob(await r.blob());
      } catch (e) { why = e; }
    }
    throw why || new Error('no cover');
  }

  // Is this result surely the user's book? A wrong cover is worse than none.
  function sure(b, d, all) {
    if (!Match.same({ title: b.title }, { title: d.title })) return false;
    if (!b.author) return all.filter(x => Match.same({ title: b.title }, { title: x.title })).length === 1;
    return d.names.some(n => arabic(n) === arabic(b.author) && Match.same(b, { title: b.title, author: n }));
  }
  async function coverFor(b) {
    const isbn = Match.isbn13(b.isbn);
    let docs = isbn ? await find(isbn) : [], d = docs.find(x => x.covers.length);
    if (!d) { docs = await find(b.title); d = docs.find(x => x.covers.length && sure(b, x, docs)); }
    if (!d && arabic(b.author)) { docs = await find(`${b.title} ${b.author}`); d = docs.find(x => x.covers.length && sure(b, x, docs)); }
    if (!d) return null;
    const pic = await picture(d.covers).catch(() => null);
    return pic && { ...pic, year: b.year || d.year };
  }

  window.Lookup = { find, picture, coverFor, arabic };
})();
