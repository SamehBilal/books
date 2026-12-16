// Books from elsewhere: a Goodreads library export (CSV) and the lists of the book-list app (JSON).
// Both give back plain book objects; app.js checks them for duplicates and saves them.
(function (root) {
  // CSV text -> [{column: value}], with quotes, commas and line breaks inside quotes.
  function csv(text) {
    const rows = [[]];
    let cell = '', quoted = false;
    text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',' || c === '\n') { rows.at(-1).push(cell); cell = ''; if (c === '\n') rows.push([]); }
      else cell += c;
    }
    rows.at(-1).push(cell);
    const head = rows.shift().map(h => h.trim());
    return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }

  // Goodreads: My Books > Import and export > Export library.
  const READ = { 'to-read': 'want', 'currently-reading': 'reading', read: 'done' };
  function goodreads(text) {
    const rows = csv(text);
    if (!rows.length || !('Book Id' in rows[0]) || !('Exclusive Shelf' in rows[0])) return null;
    return rows.filter(r => r.Title).map(r => {
      const series = r.Title.match(/^(.*?)\s*\(([^()]*?),?\s*#\s*([\d.]+)\)$/);     // "Title (Series, #2)"
      const isbn = [r.ISBN13, r.ISBN].map(v => String(v || '').replace(/[^\dXx]/g, '')).find(Boolean) || '';
      return {
        shelf: r['Exclusive Shelf'], owned: +r['Owned Copies'] > 0,
        book: {
          title: series ? series[1] : r.Title, series: series ? series[2] : '', volume: series ? series[3] : '', author: (r.Author || '').replace(/\s+/g, ' '), isbn,
          publisher: r.Publisher, year: r['Year Published'] || r['Original Publication Year'], read: READ[r['Exclusive Shelf']] || '', pages: r['Number of Pages'], finished: (r['Date Read'] || '').replace(/\//g, '-'),
          notes: [+r['My Rating'] ? `My rating: ${+r['My Rating']}/5` : '', r['Private Notes']].filter(Boolean).join('\n'),
          added: Date.parse((r['Date Added'] || '').replace(/\//g, '-')) || 0,
        },
      };
    });
  }

  // book-list: lists "fair", "store" and "maybe" are books to buy, "bought" ones are owned.
  const LANG = { ara: 'Arabic', eng: 'English', fre: 'French', ger: 'German', spa: 'Spanish', tur: 'Turkish' };
  function bookList(lists) {
    const out = [];
    for (const k of ['bought', 'fair', 'store', 'maybe']) for (const b of Array.isArray(lists?.[k]) ? lists[k] : []) {
      if (!b?.title) continue;
      const p = b.place || {}, ia = String(b.cover || '').match(/^https:\/\/archive\.org\/services\/img\/([\w.%-]+)$/);
      out.push({
        title: b.title, author: (b.authors || []).join('، '), isbn: b.isbn, publisher: b.publisher, year: b.year, language: LANG[b.lang] || b.lang || '', notes: b.notes, price: b.price,
        ...(k === 'bought' ? { own: 'yes', edition: b.edition } : { own: 'no', buy: true, wantEdition: b.edition, hall: p.hall, stand: (p.sec || '') + (p.num || ''), shop: p.where === 'store' ? p.store : p.pub }),
        added: Date.parse(b.added) || 0,
        covers: +b.coverId ? [`https://covers.openlibrary.org/b/id/${+b.coverId}-M.jpg`] : ia ? [`https://archive.org/cors/${ia[1]}/__ia_thumb.jpg`] : [],
      });
    }
    return out;
  }

  const api = { csv, goodreads, bookList };
  if (typeof module !== 'undefined') module.exports = api; else root.Import = api;
})(this);
