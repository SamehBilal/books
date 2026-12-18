// Search results: every match for what was typed, on a full page like Reports. The matches are counted by
// category (which list, reading, author, series, topic, publisher, language, how close the match is), each with
// its share of the whole. Pressing a bar keeps only those books in the list below.
(function () {
  const $ = id => document.getElementById(id), esc = Cover.esc, { bi } = App;
  const num = n => Math.round(n).toLocaleString('en'), books = n => `${num(n)} ${n === 1 ? 'book' : 'books'}`;
  const pct = (n, all) => all ? Math.round(n / all * 100) : 0;
  const ar = t => `<span lang="ar" class="ar">${t}</span>`;
  const first = s => (s || '').split(/[،,]/)[0].trim();
  let q = '', only = null, all = false;

  // The one list a book is counted under, in this order.
  const have = App.have;
  const LISTS = [
    ['fix', 'Better copy', b => have(b) && App.needs(b).length > 0],
    ['go', 'Let go', b => have(b) && b.letgo],
    ['have', 'I have', have],
    ['buy', 'To buy', b => b.buy],
    ['ask', 'Not marked yet', b => b.own === 'ask'],
    ['gone', 'Had it', b => b.own === 'gone'],
    ['not', 'Not mine', () => true],
  ];
  const listOf = b => LISTS.find(l => l[2](b));
  // How close a match is, from Match's score: the whole title or the ISBN, every word, or only some.
  const STRENGTH = [['exact', 'Exact match', s => s >= 1.5], ['good', 'All the words', s => s >= Match.NEAR], ['near', 'Some of the words', () => true]];
  const strength = h => STRENGTH.find(x => x[2](h.score));
  const READ = [['done', 'Finished'], ['reading', 'Reading'], ['want', 'Want to read'], ['', 'No plans yet']];
  App.AR['Had it'] = 'كان عندي'; App.AR['Not mine'] = 'ليس عندي';

  // Each category: a name, and the value a book has in it.
  const DIMS = [
    { k: 'list', en: 'Where they are', ar: 'أين هي', of: h => listOf(h.book)[1], order: LISTS.map(l => l[1]) },
    { k: 'read', en: 'Reading', ar: 'القراءة', of: h => READ.find(r => r[0] === (h.book.read || ''))?.[1] || 'No plans yet', order: READ.map(r => r[1]) },
    { k: 'match', en: 'How close the match is', ar: 'مدى التطابق', of: h => strength(h)[1], order: STRENGTH.map(s => s[1]) },
    { k: 'author', en: 'Authors', ar: 'المؤلفون', of: h => first(h.book.author) },
    { k: 'series', en: 'Series', ar: 'السلاسل', of: h => h.book.series },
    { k: 'topic', en: 'Topics', ar: 'الموضوعات', of: h => h.book.topic },
    { k: 'publisher', en: 'Publishers', ar: 'دور النشر', of: h => h.book.publisher },
    { k: 'lang', en: 'Languages', ar: 'اللغات', of: h => Store.language(h.book) },
  ];
  // The values of one category, biggest first (or in their own order), the long tail folded into one row.
  function groups(d, hits) {
    const m = new Map();
    for (const h of hits) {
      const label = d.of(h);
      if (!label) continue;
      const k = Match.norm(label) || label;
      if (!m.has(k)) m.set(k, { key: k, label, hits: [] });
      m.get(k).hits.push(h);
    }
    const rows = [...m.values()].sort(d.order ? (a, b) => d.order.indexOf(a.label) - d.order.indexOf(b.label) : (a, b) => b.hits.length - a.hits.length);
    if (d.order || rows.length <= 8) return rows;
    const tail = rows.slice(7);
    return [...rows.slice(0, 7), { key: '\u0000rest', label: `${num(tail.length)} others`, hits: tail.flatMap(r => r.hits), rest: tail.map(r => r.key) }];
  }
  const inRow = (d, r) => h => { const v = d.of(h), k = v && (Match.norm(v) || v); return r.rest ? r.rest.includes(k) : k === r.key; };

  function card(d, hits) {
    const rows = groups(d, hits), missing = hits.length - rows.reduce((s, r) => s + r.hits.length, 0);
    if (!rows.length || (rows.length === 1 && !missing && !d.order)) return '';
    return `<section class="rp-card"><h3>${d.en} ${ar(d.ar)}</h3>${missing ? `<p class="rp-note">${books(missing)} with none written.</p>` : ''}
      <div class="rp-bars">${rows.map(r => {
        const n = r.hits.length, p = pct(n, hits.length), on = only && only.d === d.k && only.key === r.key;
        return `<button type="button" class="rp-row" data-dim="${d.k}" data-key="${esc(r.key)}" aria-pressed="${!!on}" aria-label="${esc(`${r.label}: ${books(n)}, ${p}%`)}">
          <span class="rp-l"><bdi>${esc(r.label)}</bdi></span><b>${num(n)} <small>${p}%</small></b>
          <span class="rp-t"><i class="rk1" style="width:${(n / hits.length * 100).toFixed(2)}%"></i></span></button>`;
      }).join('')}</div></section>`;
  }

  function draw() {
    const out = $('srOut');
    if (!q) { out.innerHTML = '<p class="rp-none">Type a title, an author or an ISBN.</p>'; return; }
    const { hits, kind, head } = App.judge(q);
    if (!hits.length) {
      out.innerHTML = `<p class="verdict none sr-verdict">${head}</p><p class="rp-none">Nothing on any of your lists matches <span dir="auto">“${esc(q)}”</span></p>
        <div class="acts sr-add"><button class="btn" data-act="add" data-as="buy" data-q>Add to buy list</button><button class="btn" data-act="add" data-as="own" data-q>Add as a book I have</button></div>`;
      return;
    }
    const d = only && DIMS.find(x => x.k === only.d), row = d && groups(d, hits).find(r => r.key === only.key);
    if (only && !row) only = null;
    const shown = row ? hits.filter(inRow(d, row)) : hits;
    const owned = hits.filter(h => have(h.book)).length, buy = hits.filter(h => listOf(h.book)[0] === 'buy').length, done = hits.filter(h => h.book.read === 'done').length;
    const authors = new Set(hits.map(h => first(h.book.author)).filter(Boolean)).size, pages = hits.reduce((s, h) => s + Store.pages(h.book), 0);
    const exact = hits.filter(h => strength(h)[0] === 'exact').length, series = new Set(hits.map(h => h.book.series).filter(Boolean)).size;
    const tile = (n, en, a, more = '') => `<div class="rp-tile"><b>${n}</b><span>${en} ${ar(a)}</span>${more ? `<small>${more}</small>` : ''}</div>`;
    // The share of each list, as one bar cut in parts.
    const parts = groups(DIMS[0], hits), cls = ['rk1', 'rk2', 'rk3', 'rk4'];
    const whole = `<div class="rp-whole">${parts.map((r, i) => `<button type="button" class="${cls[Math.min(i, 3)]}" style="flex-grow:${r.hits.length}" data-dim="list" data-key="${esc(r.key)}" aria-label="${esc(`${r.label}: ${books(r.hits.length)}, ${pct(r.hits.length, hits.length)}%`)}"></button>`).join('')}</div>
      <p class="rp-key">${parts.map((r, i) => `<span><i class="${cls[Math.min(i, 3)]}"></i>${bi(r.label)} <b>${num(r.hits.length)}</b> ${pct(r.hits.length, hits.length)}%</span>`).join('')}</p>`;

    // The books themselves, under the list they are on.
    const lim = all ? Infinity : 60;
    let left = lim;
    const lists = LISTS.map(([k, label]) => ({ k, label, hits: shown.filter(h => listOf(h.book)[0] === k) })).filter(g => g.hits.length);
    const item = h => {
      const b = h.book, ed = App.edition(b);
      return `<li><button type="button" data-act="look" data-id="${b.id}"><span class="mini">${Cover.html(b)}</span>
        <span class="sr-t"><b dir="auto">${App.name(b)}</b><span dir="auto">${esc(b.author)}</span>${ed ? `<em dir="auto">${esc(ed)}</em>` : ''}<em>${esc(App.status(b))}</em></span>
        <span class="sr-m" aria-label="${pct(Math.min(h.score, 1), 1)}% match"><b>${pct(Math.min(h.score, 1), 1)}%</b><i><i style="width:${pct(Math.min(h.score, 1), 1)}%"></i></i></span></button></li>`;
    };
    const list = lists.map(g => {
      const take = g.hits.slice(0, Math.max(0, left));
      left -= take.length;
      return take.length ? `<section class="sr-group"><h3>${bi(g.label)} <span>${num(g.hits.length)} · ${pct(g.hits.length, shown.length)}%</span></h3><ul>${take.map(item).join('')}</ul></section>` : '';
    }).join('');

    out.innerHTML = `<p class="verdict ${kind} sr-verdict">${head}</p>
      <div class="rp-top">
        <div class="rp-hero"><b>${num(hits.length)}</b><p>${hits.length === 1 ? 'match' : 'matches'} ${ar('نتيجة')}<span class="sr-q" dir="auto">${esc(q)}</span></p>
          <div class="rp-meter" role="img" aria-label="${owned} of ${hits.length} you have"><i style="width:${(owned / hits.length * 100).toFixed(2)}%"></i></div><small>You have ${num(owned)} of ${num(hits.length)}, ${pct(owned, hits.length)}%</small></div>
        <div class="rp-tiles">
          ${tile(`${pct(owned, hits.length)}%`, 'you have', 'عندك', books(owned))}
          ${tile(`${pct(buy, hits.length)}%`, 'on your buy list', 'للشراء', books(buy))}
          ${tile(`${pct(done, hits.length)}%`, 'finished', 'قرأتها', books(done))}
          ${tile(num(authors), authors === 1 ? 'author' : 'authors', 'مؤلفون')}
          ${tile(num(pages), 'pages together', 'صفحة معًا')}
          ${exact ? tile(`${pct(exact, hits.length)}%`, exact === 1 ? 'exact match' : 'exact matches', 'تطابق تام', books(exact)) : tile(num(series), series === 1 ? 'series' : 'series', 'سلاسل')}
        </div></div>
      <section class="rp-card wide"><h3>Share of each list ${ar('نصيب كل قائمة')}</h3>${whole}</section>
      <div class="rp-grid">${DIMS.slice(1).map(x => card(x, hits)).join('')}</div>
      <div class="sr-books" id="srBooks">
        <div class="sr-head"><h3>${row ? `<bdi>${esc(row.label)}</bdi>` : 'Every match'} <span>${books(shown.length)}${row ? `, ${pct(shown.length, hits.length)}% of ${num(hits.length)}` : ''}</span></h3>
          ${row ? `<button type="button" class="btn small" data-clear>Show every match / ${ar('اعرض الكل')}</button>` : ''}</div>
        ${list}
        ${shown.length > lim ? `<div class="acts"><button type="button" class="btn cobalt" data-more>${bi('Show all')} <span>(${shown.length})</span></button></div>` : ''}
      </div>`;
  }

  $('srOut').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.dim) {
      only = only && only.d === b.dataset.dim && only.key === b.dataset.key ? null : { d: b.dataset.dim, key: b.dataset.key };
      all = false; draw();
      $('srBooks').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } else if ('clear' in b.dataset) { only = null; draw(); }
    else if ('more' in b.dataset) { all = true; draw(); }
  });
  // The add buttons take the words typed here.
  $('srOut').addEventListener('click', e => { if (e.target.closest('[data-q]')) { $('q').value = q; $('results').close(); } }, true);
  let wait;
  $('srQ').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => { q = $('srQ').value.trim(); only = null; all = false; $('q').value = q; draw(); }, 150); });
  addEventListener('drawn', () => { if ($('results').open) { const at = $('srBody').scrollTop; draw(); $('srBody').scrollTop = at; } });

  window.Results = {
    open(text) {
      q = text; only = null; all = false;
      $('srQ').value = q;
      draw();
      if (!$('results').open) $('results').showModal();
      $('srBody').scrollTop = 0;
      if (!q) $('srQ').focus();
    },
  };
})();
