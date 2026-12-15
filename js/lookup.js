// Open Library search, made usable for Arabic books. It often stores them in Latin letters
// ("Mawsim al-hijrah") or in both scripts at once, so Arabic typed by the user always wins.
(function () {
  const arabic = s => /\p{Script=Arabic}/u.test(s || '');
  // "عزازيل / Azazeel / Youssef Zidan" -> "عزازيل"
  const arabicPart = s => String(s).split(/[/|=]/).find(arabic).replace(/[\p{Script=Latin}\p{M}'’`]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s.,،:()-]+|[\s.,،:()-]+$/g, '');

  async function find(query) {
    const isbn = Match.isbn13(query), p = new URLSearchParams({ limit: 8, fields: 'title,author_name,author_alternative_name,first_publish_year,cover_i' });
    if (isbn) p.set('isbn', isbn); else p.set('q', query.trim());
    const r = await fetch('https://openlibrary.org/search.json?' + p);
    if (!r.ok) throw new Error(r.status);
    return ((await r.json()).docs || []).map(d => {
      const names = d.author_name || [], alt = d.author_alternative_name || [];
      const title = arabic(d.title) ? arabicPart(d.title) : d.title;
      const ar = arabic(d.title) && [...names, ...alt].find(arabic);
      return { title, author: ar ? arabicPart(ar) : names.slice(0, 2).join(', '), names: [...names, ...alt], year: d.first_publish_year || '', coverId: +d.cover_i || 0 };
    });
  }

  async function picture(coverId) {
    const r = await fetch(`https://covers.openlibrary.org/b/id/${+coverId}-M.jpg`);
    if (!r.ok) throw new Error(r.status);
    return Cover.fromBlob(await r.blob());
  }

  // Is this result surely the user's book? A wrong cover is worse than none.
  function sure(b, d, all) {
    if (!Match.same({ title: b.title }, { title: d.title })) return false;
    if (!b.author) return all.filter(x => Match.same({ title: b.title }, { title: x.title })).length === 1;
    return d.names.some(n => (arabic(n) === arabic(b.author) || (arabic(n) && arabic(b.author))) && Match.same(b, { title: b.title, author: n }));
  }
  async function coverFor(b) {
    const isbn = Match.isbn13(b.isbn), docs = await find(isbn || b.title);
    const d = isbn ? docs.find(x => x.coverId) : docs.find(x => x.coverId && sure(b, x, docs));
    return d ? { ...await picture(d.coverId), year: b.year || d.year } : null;
  }

  window.Lookup = { find, picture, coverFor, arabic };
})();
