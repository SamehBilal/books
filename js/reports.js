// Reports: what is read, what is left and what the library is made of. Everything is counted from the books on the spot.
// Every bar opens the list of books behind it.
(function () {
  const $ = id => document.getElementById(id), esc = Cover.esc, { bi, look } = App;
  const num = n => Math.round(n).toLocaleString('en'), books = n => `${num(n)} ${n === 1 ? 'book' : 'books'}`, pgs = n => `${num(n)} ${n === 1 ? 'page' : 'pages'}`;
  const read = b => b.read === 'done', P = b => Store.pages(b), sum = list => list.reduce((s, b) => s + P(b), 0);
  const ar = t => `<span lang="ar" class="ar">${t}</span>`;
  const SCOPES = [['own', 'I have', App.have], ['buy', 'To buy', b => !App.have(b) && b.buy], ['ask', 'Not marked yet', b => b.own === 'ask'], ['all', 'All', () => true]];
  let scope = 'own', tables = false, picks = [], shown = null;
  App.AR['Not marked yet'] = 'غير محددة';
  // Each thing that opens a list keeps its books here, by number.
  const pick = (title, list) => picks.push({ title, ids: list.map(b => b.id) }) - 1;

  // ---------- Grouping ----------
  // Books by some value, biggest group first. Spellings that only differ in hamza and the like count as one.
  function group(list, of) {
    const m = new Map();
    for (const b of list) {
      const label = of(b);
      if (!label) continue;
      const k = Match.norm(label) || label;
      if (!m.has(k)) m.set(k, { label, books: [] });
      m.get(k).books.push(b);
    }
    return [...m.values()].sort((a, b) => b.books.length - a.books.length);
  }
  // The longest part of a list, and one last row for all the others.
  function top(rows, n, rest) {
    if (rows.length <= n + 1) return rows;
    const tail = rows.slice(n);
    return [...rows.slice(0, n), { label: `${num(tail.length)} other ${rest}`, books: tail.flatMap(r => r.books), other: true }];
  }
  const first = s => s.split(/[،,]/)[0].trim();
  const language = Store.language;
  const dayN = n => `${num(n)} ${n === 1 ? 'day' : 'days'}`;
  const ymd = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  // ---------- Drawing ----------
  const card = (c, body) => `<section class="rp-card ${c.wide ? 'wide' : ''}"><h3>${c.en} ${ar(c.ar)}</h3>${c.note ? `<p class="rp-note">${c.note}</p>` : ''}${body}</section>`;
  const table = (head, rows) => `<table><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => i ? `<td class="n">${v}</td>` : `<th scope="row"><bdi>${esc(v)}</bdi></th>`).join('')}</tr>`).join('')}</tbody></table>`;
  const key = items => `<p class="rp-key">${items.map(([cls, t]) => `<span><i class="${cls}"></i>${t}</span>`).join('')}</p>`;

  // Bars lying down. r.n is the length (number of books if not given); r.done splits the bar in two.
  function bars(c) {
    const rows = c.rows.filter(r => (r.n ?? r.books.length) > 0);
    if (!rows.length) return '';
    const n = r => r.n ?? r.books.length, unit = c.unit || books, max = Math.max(...rows.map(n)), split = !!c.split;
    if (tables) return card(c, table(split ? [c.of || 'Name', ...c.split, 'Together'] : [c.of || 'Name', c.head || (c.unit === pgs ? 'Pages' : 'Books')], rows.map(r => split ? [r.label, num(r.done), num(n(r) - r.done), num(n(r))] : [r.label, num(n(r))])));
    return card(c, (split ? key([['rk1', c.split[0]], ['rk3', c.split[1]]]) : '') + `<div class="rp-bars">${rows.map(r => {
      const tip = `${r.label}\n${split ? `${c.split[0]}: ${unit(r.done)}\n${c.split[1]}: ${unit(n(r) - r.done)}` : unit(n(r)) + (r.more ? `\n${r.more}` : '')}`;
      const w = v => (v / (c.full ? n(r) : max) * 100).toFixed(2) + '%';
      return `<button type="button" class="rp-row" ${r.id ? `data-book="${r.id}"` : `data-pick="${pick(r.label, r.books)}"`} data-rtip="${esc(tip)}" aria-label="${esc(tip.replace(/\n/g, ', '))}">
        <span class="rp-l"><bdi>${esc(r.label)}</bdi></span><b>${c.show ? c.show(r) : num(n(r))}</b>
        <span class="rp-t">${split ? `${r.done ? `<i class="rk1" style="width:${w(r.done)}"></i>` : ''}${n(r) > r.done ? `<i class="rk3" style="width:${w(n(r) - r.done)}"></i>` : ''}` : `<i class="${r.other ? 'rk3' : 'rk1'}" style="width:${w(n(r))}"></i>`}</span></button>`;
    }).join('')}</div>`);
  }
  // Columns standing up, for things with an order: lengths, years, months.
  function cols(c) {
    if (!c.rows.some(r => (r.n ?? r.books.length) > 0)) return '';
    const n = r => r.n ?? r.books.length, unit = c.unit || books, max = Math.max(...c.rows.map(n));
    if (tables) return card(c, table([c.of, c.head || (c.unit === pgs ? 'Pages' : 'Books')], c.rows.map(r => [r.label, num(n(r))])));
    return card(c, `<div class="rp-cols ${c.rows.length > 12 ? 'many' : ''}">${c.rows.map(r => `<button type="button" ${n(r) ? '' : 'disabled'} data-pick="${pick(`${c.of} ${r.label}`, r.books)}" data-rtip="${esc(`${c.of} ${r.label}\n${unit(n(r))}`)}" aria-label="${esc(`${c.of} ${r.label}, ${unit(n(r))}`)}">
      <span class="rp-c"><b>${n(r) ? num(n(r)) : ''}</b><i style="height:${(n(r) / max * 150).toFixed(1)}px"></i></span><small>${esc(r.short || r.label)}</small></button>`).join('')}</div>`);
  }
  // One bar that is the whole, cut in parts.
  function whole(c) {
    const all = c.rows.reduce((s, r) => s + r.books.length, 0), rows = c.rows.filter(r => r.books.length);
    if (!all) return '';
    if (tables) return card(c, table([c.of, 'Books', 'Share'], c.rows.map(r => [r.label, num(r.books.length), (r.books.length / all * 100).toFixed(1) + '%'])));
    return card(c, `<div class="rp-whole">${rows.map(r => `<button type="button" class="${r.cls}" style="flex-grow:${r.books.length}" data-pick="${pick(r.label, r.books)}" data-rtip="${esc(`${r.label}\n${books(r.books.length)}, ${(r.books.length / all * 100).toFixed(1)}%`)}" aria-label="${esc(`${r.label}: ${books(r.books.length)}`)}"></button>`).join('')}</div>
      <p class="rp-key">${c.rows.map(r => `<span><i class="${r.cls}"></i>${bi(r.label)} <b>${num(r.books.length)}</b></span>`).join('')}</p>`);
  }
  const tile = (n, en, arabic, more = '') => `<div class="rp-tile"><b>${n}</b><span>${en} ${ar(arabic)}</span>${more ? `<small>${more}</small>` : ''}</div>`;

  // "6 years and 2 months"
  function span(days) {
    if (days < 60) return `${num(Math.ceil(days))} ${Math.ceil(days) === 1 ? 'day' : 'days'}`;
    const m = Math.round(days / 30.44), y = Math.floor(m / 12), r = m % 12, part = (n, w) => n ? `${n} ${w}${n === 1 ? '' : 's'}` : '';
    return [part(y, 'year'), part(r, 'month')].filter(Boolean).join(' and ');
  }
  const pace = () => +localStorage.getItem('my-pace') || 30;
  const months = () => Array.from({ length: 12 }, (x, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return d; });

  function draw() {
    const every = App.books(), list = every.filter(SCOPES.find(s => s[0] === scope)[2]);
    const done = list.filter(read), left = list.filter(b => !read(b)), sized = list.filter(P), blank = left.filter(b => !P(b)), pagesLeft = sum(left), pagesDone = sum(done);
    const byLength = [...sized].sort((a, b) => P(b) - P(a)), leftLong = byLength.filter(b => !read(b));
    picks = [];
    const bookRow = b => ({ label: b.title + (b.volume ? ` ${b.volume}` : ''), n: P(b), id: b.id, books: [b], more: b.author });
    const series = group(list, b => b.series).filter(s => s.books.length > 1), withDone = (s, f) => ({ ...s, n: f(s.books), done: f(s.books.filter(read)) });
    const out = [];

    // The lengths, a hundred pages at a time; the long tail is one column.
    const LONG = 7, lengths = Array.from({ length: LONG + 1 }, (x, i) => ({ label: i === LONG ? `${i}00 or more` : i ? `${i}00 to ${i}99` : 'under 100', short: i === LONG ? `${i}00+` : i ? `${i}00` : '<100', books: sized.filter(b => Math.min(LONG, Math.floor(P(b) / 100)) === i) }));
    // The years the copies were printed; five at a time when they reach far back.
    const dated = list.map(b => [b, +(b.year.match(/(?:1[89]|20)\d\d/) || [0])[0]]).filter(x => x[1]);
    const ys = dated.map(x => x[1]), from = Math.min(...ys), to = Math.max(...ys), step = to - from > 18 ? 5 : 1, start = Math.floor(from / step) * step;
    const years = ys.length ? Array.from({ length: Math.floor((to - start) / step) + 1 }, (x, i) => start + i * step).map(y => ({ label: step > 1 ? `${y} to ${y + step - 1}` : String(y), short: step > 1 ? String(y) : `’${String(y).slice(2)}`, books: dated.filter(x => x[1] >= y && x[1] < y + step).map(x => x[0]) })) : [];
    const ended = every.filter(b => b.finished), ms = months().map(d => {
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { label: d.toLocaleString('en', { month: 'long', year: 'numeric' }), short: d.toLocaleString('en', { month: 'short' }), books: ended.filter(b => b.finished.startsWith(k)) };
    });
    const buying = every.filter(SCOPES[1][2]), priced = buying.filter(b => parseFloat(b.price) > 0);
    const sets = group(every.filter(b => !b.sample), b => b.series).filter(s => s.books.length > 2).map(s => ({ ...s, n: s.books.length, done: s.books.filter(App.have).length })).filter(s => s.done).sort((a, b) => b.done / b.n - a.done / a.n || b.n - a.n);
    const states = [['Finished', 'rk1', read], ['Reading', 'rk2', b => b.read === 'reading'], ['Want to read', 'rk3', b => b.read === 'want'], ['No plans yet', 'rk4', b => !b.read]].map(([label, cls, f]) => ({ label, cls, books: list.filter(f) }));
    App.AR['No plans yet'] = 'بلا خطة بعد';

    out.push(whole({ en: 'Where the reading stands', ar: 'حال القراءة', of: 'Reading', rows: states, wide: true }));
    // ---------- Reading now, and how the reading goes day by day ----------
    const now = list.filter(b => b.read === 'reading'), daily = new Map(), when = new Map();
    for (const b of every) for (const [d, n] of Store.daily(b)) { daily.set(d, (daily.get(d) || 0) + n); when.set(d, [...(when.get(d) || []), b]); }
    const lastDays = k => Array.from({ length: k }, (x, i) => { const d = new Date(); d.setDate(d.getDate() - k + 1 + i); return d; });
    const recent = lastDays(30).map(d => { const k = ymd(d); return { label: d.toLocaleDateString('en', { day: 'numeric', month: 'long' }), short: String(d.getDate()), n: daily.get(k) || 0, books: when.get(k) || [] }; });
    const inDays = k => lastDays(k).reduce((s, d) => s + (daily.get(ymd(d)) || 0), 0);
    let streak = 0;
    for (let d = new Date(), first = true; ; d.setDate(d.getDate() - 1), first = false) { if (daily.get(ymd(d))) streak++; else if (!first) break; }
    const timed = every.filter(b => b.read === 'done' && b.started && b.finished).sort((a, b) => b.finished.localeCompare(a.finished));
    const took = b => App.days(b.started, b.finished);
    if (now.length || daily.size || timed.length) {
      out.push(card({ en: 'Reading now', ar: 'أقرأ الآن', wide: true, note: now.length ? 'Type the page you reached on the book, under To read, and the bars and days below follow.' : 'Start a book from To read, then type the page you reach as you go.' },
        `<div class="rp-tiles rp-now">${tile(num(now.length), now.length === 1 ? 'book being read' : 'books being read', 'أقرؤها الآن')}
          ${tile(num(inDays(7)), 'pages in the last 7 days', 'صفحات آخر أسبوع')}
          ${tile(num(inDays(30)), 'pages in the last 30 days', 'صفحات آخر شهر', `${num(inDays(30) / 30)} a day on average`)}
          ${tile(dayN(streak), 'reading in a row', 'أيام متتالية')}
          ${timed.length ? tile(dayN(timed.reduce((s, b) => s + took(b), 0) / timed.length), 'to finish a book, on average', 'متوسط مدة الكتاب', `over ${books(timed.length)}`) : ''}</div>`));
      if (now.length) out.push(bars({ en: 'How far along each book is', ar: 'أين وصلت في كل كتاب', of: 'Book', unit: pgs, wide: true, split: ['Read', 'Left'], full: true,
        note: now.some(b => !P(b)) ? `${books(now.filter(b => !P(b)).length)} without a page count ${now.filter(b => !P(b)).length === 1 ? 'is' : 'are'} left out.` : '',
        show: r => `${Math.round(r.done / r.n * 100)}%`, rows: now.filter(P).map(b => ({ ...bookRow(b), done: Math.min(P(b), +b.at || 0) })).sort((a, b) => b.done / b.n - a.done / a.n) }));
      if (daily.size) out.push(cols({ en: 'Pages read each day', ar: 'صفحات كل يوم', of: 'On', unit: pgs, wide: true, note: 'The last 30 days, from the pages you type in as you read.', rows: recent }));
      if (timed.length) out.push(bars({ en: 'Days each book took', ar: 'كم يومًا أخذ كل كتاب', of: 'Book', unit: dayN, head: 'Days', note: 'The last ten finished with a start date.', rows: timed.slice(0, 10).map(b => ({ ...bookRow(b), n: took(b) })) }));
    }
    if (!tables && list.length) out.push(card({ en: 'Every book, one square each', ar: 'كل كتاب مربع', note: 'Dark squares are finished. Press one to open the book.', wide: true },
      `<div class="rp-map" role="img" aria-label="${done.length} of ${list.length} squares are dark">${[...list].sort((a, b) => (b.series ? 1 : 0) - (a.series ? 1 : 0) || a.series.localeCompare(b.series) || (+a.volume || 0) - (+b.volume || 0) || a.title.localeCompare(b.title)).map(b => `<button type="button" tabindex="-1" class="${read(b) ? 'rk1' : b.read === 'reading' ? 'rk2' : b.read === 'want' ? 'rk3' : 'rk4'}" data-book="${b.id}" data-rtip="${esc(`${b.title}${b.volume ? ` ${b.volume}` : ''}\n${[b.author, P(b) && pgs(P(b))].filter(Boolean).join(', ')}`)}"></button>`).join('')}</div>`));
    const cards = [
      bars({ en: 'Series: finished and left', ar: 'السلاسل: قرأت وبقي', of: 'Series', split: ['Finished', 'Left'], rows: top(series, 10, 'series').map(s => withDone(s, l => l.length)) }),
      bars({ en: 'Pages left in each series', ar: 'صفحات باقية في كل سلسلة', of: 'Series', unit: pgs, rows: top(series.map(s => { const l = s.books.filter(b => !read(b)); return { label: s.label, books: l, n: sum(l) }; }).filter(s => s.n).sort((a, b) => b.n - a.n), 10, 'series').map(s => ({ ...s, n: sum(s.books) })) }),
      cols({ en: 'How long the books are', ar: 'أطوال الكتب', of: 'Pages:', note: `Number of books by page count${sized.length < list.length ? `, for the ${num(sized.length)} with one` : ''}.`, rows: sized.length ? lengths : [] }),
      bars({ en: 'Longest books left', ar: 'أطول ما بقي', of: 'Book', unit: pgs, rows: leftLong.slice(0, 10).map(bookRow) }),
      bars({ en: 'Shortest books left', ar: 'أقصر ما بقي', of: 'Book', unit: pgs, note: 'Good for a free evening.', rows: leftLong.slice(-10).reverse().map(bookRow) }),
      done.some(P) ? bars({ en: 'Finished, by length', ar: 'ما قرأته حسب الطول', of: 'Book', unit: pgs, rows: byLength.filter(read).slice(0, 10).map(bookRow) }) : '',
      bars({ en: 'Authors with the most books', ar: 'أكثر المؤلفين كتبًا', of: 'Author', split: ['Finished', 'Left'], rows: group(list, b => first(b.author)).slice(0, 10).map(s => withDone(s, l => l.length)) }),
      bars({ en: 'Authors with the most pages', ar: 'أكثر المؤلفين صفحات', of: 'Author', unit: pgs, rows: group(list, b => first(b.author)).map(s => ({ ...s, n: sum(s.books) })).sort((a, b) => b.n - a.n).slice(0, 10) }),
      bars({ en: 'Translators', ar: 'المترجمون', of: 'Translator', rows: group(list, b => first(b.translator)).slice(0, 10) }),
      bars({ en: 'Publishers', ar: 'دور النشر', of: 'Publisher', note: list.some(b => !b.publisher) ? `${num(list.filter(b => !b.publisher).length)} have no publisher written.` : '', rows: group(list, b => b.publisher).slice(0, 10) }),
      bars({ en: 'Topics', ar: 'الموضوعات', of: 'Topic', note: list.some(b => !b.topic) ? `${num(list.filter(b => !b.topic).length)} have no topic written.` : '', rows: top(group(list, b => b.topic), 10, 'topics') }),
      cols({ en: 'Year of the edition', ar: 'سنة الطبعة', of: 'Printed in', note: `For the ${num(dated.length)} with a year.`, rows: years }),
      bars({ en: 'Average length by series', ar: 'متوسط الطول في السلسلة', of: 'Series', unit: pgs, rows: series.map(s => { const l = s.books.filter(P); return { ...s, n: l.length ? sum(l) / l.length : 0 }; }).sort((a, b) => b.n - a.n).slice(0, 10) }),
      group(list, language).length > 1 ? bars({ en: 'Languages', ar: 'اللغات', of: 'Language', rows: group(list, language) }) : '',
      ended.length ? cols({ en: 'Books finished each month', ar: 'ما أنهيته كل شهر', of: 'In', note: 'The last twelve months.', rows: ms }) : card({ en: 'Books finished each month', ar: 'ما أنهيته كل شهر' }, `<p class="rp-note">From now on, a book you mark as finished gets that day’s date and shows here. For one you finished before, choose Edit and fill in “Finished on”.</p>`),
      ended.some(P) ? cols({ en: 'Pages finished each month', ar: 'صفحات كل شهر', of: 'In', unit: pgs, rows: ms.map(m => ({ ...m, n: sum(m.books) })) }) : '',
      bars({ en: 'How complete each series is', ar: 'اكتمال السلاسل', of: 'Series', note: 'Counting the books on any of your lists.', split: ['I have', 'Missing'], full: true, show: r => `${num(r.done)} of ${num(r.n)}`, rows: sets.slice(0, 12) }),
      bars({ en: 'All your lists', ar: 'كل القوائم', of: 'List', rows: [...SCOPES.slice(0, 3).map(([, label, f]) => ({ label, books: every.filter(f) })), { label: 'Others', books: every.filter(b => !SCOPES.slice(0, 3).some(s => s[2](b))) }] }),
      bars({ en: 'To buy: how much you want it', ar: 'للشراء: درجة الرغبة', of: 'Level', note: priced.length ? `The ${num(priced.length)} with a price cost EGP ${num(priced.reduce((s, b) => s + parseFloat(b.price), 0))}.` : '', rows: App.LEVELS.map(([v, label]) => ({ label, books: buying.filter(b => b.level === v) })) }),
      bars({ en: 'Copies that need something', ar: 'نسخ تحتاج شيئًا', of: 'What', rows: [['Need the original', 'original'], ['Different edition', 'newEdition'], ['Need a new copy', 'fresh'], ['To let go', 'letgo'], ['Lent out', 'lentTo']].map(([label, k]) => ({ label, books: every.filter(b => App.have(b) && b[k]) })) }),
    ];
    const per = pace(), days = pagesLeft / per, longest = byLength[0];
    const speed = `<label>at <select id="rpPace" aria-label="Pages a day">${[10, 20, 30, 50, 75, 100, 150].map(n => `<option value="${n}"${n === per ? ' selected' : ''}>${n} pages a day</option>`).join('')}</select></label>`;
    $('rpBody').innerHTML = `<div class="rp-tools"><div class="chips" role="group" aria-label="Which books">${SCOPES.map(([k, l]) => `<button type="button" class="chip" data-scope="${k}" aria-pressed="${k === scope}">${bi(l)}</button>`).join('')}</div>
        <button type="button" class="btn" id="rpTables" aria-pressed="${tables}">${tables ? 'Show charts' : 'Show numbers'} / ${ar(tables ? 'رسوم' : 'أرقام')}</button></div>
      ${!list.length ? '<p class="rp-none">No books on this list yet.</p>' : `<div class="rp-top">
        <div class="rp-hero"><b>${num(left.length)}</b><p>${left.length === 1 ? 'book' : 'books'} still to read<br>${ar('كتابًا لم أقرأها بعد')}</p>
          <div class="rp-meter" role="img" aria-label="${done.length} of ${list.length} finished"><i style="width:${(done.length / list.length * 100).toFixed(2)}%"></i></div><small>${num(done.length)} of ${num(list.length)} finished, ${(done.length / list.length * 100).toFixed(1)}%</small></div>
        <div class="rp-tiles">
          ${tile(num(pagesLeft), 'pages still to read', 'صفحة باقية', blank.length ? `<button type="button" class="rp-more" data-pick="${pick('Left to read, without a page count', blank)}">Not counting ${books(blank.length)} without a page count</button>` : '')}
          ${tile(num(done.length), done.length === 1 ? 'book finished' : 'books finished', 'كتب أنهيتها')}
          ${tile(num(pagesDone), 'pages read', 'صفحة قرأتها')}
          ${tile(num(list.length), list.length === 1 ? 'book in all' : 'books in all', 'كتابًا إجمالًا', `${pgs(sum(list))} together`)}
          ${tile(sized.length ? num(sum(sized) / sized.length) : '–', 'pages in an average book', 'متوسط الصفحات')}
          ${longest ? tile(num(P(longest)), 'pages in the longest', 'أطول كتاب', `<button type="button" class="rp-more" data-book="${longest.id}"><bdi>${esc(longest.title)}</bdi></button>`) : ''}
        </div></div>
      ${pagesLeft ? `<p class="rp-time"><span>Reading all that is left takes <b id="rpSpan">${span(days)}</b></span> ${speed}</p>` : ''}
      ${out.join('')}<div class="rp-grid">${cards.join('')}</div>
      <p class="rp-note rp-end">Page counts come from Goodreads, Abjjad and shops, and your copy may be another printing. To correct one, open the book, choose Edit and change Pages.</p>`}`;
    if ($('rpList').open) drawList();
  }
  // Redrawn in place: same scroll, and the keyboard stays on the same control.
  function redraw() {
    const body = $('rpBody'), at = body.scrollTop, f = body.contains(document.activeElement) ? [...body.querySelectorAll('button, select')].indexOf(document.activeElement) : -1;
    draw();
    body.scrollTop = at;
    if (f >= 0) body.querySelectorAll('button, select')[f]?.focus({ preventScroll: true });
  }

  // ---------- The books behind a bar ----------
  function drawList() {
    const all = new Map(App.books().map(b => [b.id, b])), list = shown.ids.map(id => all.get(id)).filter(Boolean);
    // Books of one series stand in their order.
    if (list.every(b => b.series && b.series === list[0].series)) list.sort((a, b) => (parseFloat(a.volume) || 0) - (parseFloat(b.volume) || 0));
    $('rpl-h').innerHTML = `<bdi>${esc(shown.title)}</bdi> <small>${books(list.length)}${sum(list) ? `, ${pgs(sum(list))}` : ''}</small>`;
    $('rpRows').innerHTML = list.map(b => `<li><button type="button" data-book="${b.id}">${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : '<i></i>'}<span><b><bdi>${esc(b.title)}${b.volume ? ` (${esc(b.volume)})` : ''}</bdi></b><small><bdi>${esc(b.author)}</bdi></small></span><em>${[read(b) && 'Finished', P(b) && pgs(P(b))].filter(Boolean).join('<br>')}</em></button></li>`).join('');
  }

  for (const box of [$('reports'), $('rpList')]) box.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    hide();
    if (b.dataset.scope) { scope = b.dataset.scope; redraw(); }
    else if (b.id === 'rpTables') { tables = !tables; redraw(); }
    else if (b.dataset.book) look(b.dataset.book);
    else if (b.dataset.pick) { shown = picks[b.dataset.pick]; drawList(); $('rpList').showModal(); $('rpList').querySelector('.sheet-body').scrollTop = 0; }
  });
  $('reports').addEventListener('change', e => { if (e.target.id === 'rpPace') { localStorage.setItem('my-pace', e.target.value); redraw(); } });

  // ---------- The small label that follows the pointer ----------
  const tip = document.createElement('div');
  tip.className = 'rp-tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  $('reports').append(tip);
  const hide = () => { tip.hidden = true; };
  function label(el, x, y) {
    const [head, ...rest] = el.dataset.rtip.split('\n');
    tip.innerHTML = `<b><bdi>${esc(head)}</bdi></b>${rest.map(r => `<span><bdi>${esc(r)}</bdi></span>`).join('')}`;
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px';
    tip.style.top = (y + 18 + h > innerHeight ? y - h - 12 : y + 18) + 'px';
  }
  $('reports').addEventListener('pointermove', e => { const el = e.pointerType !== 'touch' && e.target.closest('[data-rtip]'); if (el) label(el, e.clientX, e.clientY); else hide(); });
  $('reports').addEventListener('pointerleave', hide);
  $('reports').addEventListener('focusin', e => { if (e.target.matches('[data-rtip]:focus-visible')) { const r = e.target.getBoundingClientRect(); label(e.target, r.left, r.bottom - 12); } else hide(); });
  $('rpBody').addEventListener('scroll', hide, { passive: true });

  addEventListener('drawn', () => { if ($('reports').open) redraw(); });
  window.Reports = { open() { if ($('reports').open) return; draw(); $('reports').showModal(); $('rpBody').scrollTop = 0; } };
})();
