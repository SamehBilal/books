(function () {
  const $ = id => document.getElementById(id), esc = Cover.esc;
  let books = [], libFilter = 'all', fixFilter = 'all', fixPick = null, rowSize = 0, buyFilter = 'all', libSeries = '', libAll = false, buyAll = false, readAll = false;
  const byId = id => books.find(b => b.id === id);

  // ---------- What each book is ----------
  const have = b => b.own === 'yes';
  const needs = b => [b.original && 'the original', b.newEdition && 'a different edition', b.fresh && 'a new copy'].filter(Boolean);
  // Other editions of the same book, whatever list they are on.
  let edsOf, edsFor;
  const eds = b => { if (edsFor !== books) { edsFor = books; edsOf = Match.editions(books); } return edsOf(b); };
  const edition = b => have(b) ? b.edition || b.wantEdition || b.publisher : b.wantEdition || b.edition || b.publisher;
  // You have one and asked for no more. Wanting another edition again cancels it.
  const enough = b => { const g = [b, ...eds(b)]; return g.some(x => have(x) && x.enough) && !g.some(is.buy); };
  const is = {
    wanted: b => b.top, buy: b => !have(b) && b.buy, library: have,
    read: b => b.read === 'want' || b.read === 'reading',
    fix: b => needs(b).length > 0, go: b => b.letgo,
  };
  const SECTIONS = [['wanted', 'Most wanted'], ['buy', 'To buy'], ['library', 'I have'], ['read', 'To read'], ['fix', 'Better copy'], ['go', 'Let go']];
  // How much a book to buy is wanted, most urgent first. Not set comes before "maybe".
  const LEVELS = [['now', 'Now now'], ['must', 'Must have'], ['soon', 'Soon'], ['', 'Not set'], ['maybe', 'Maybe']];
  const levelName = b => b.level ? LEVELS.find(l => l[0] === b.level)[1] : '';
  const rank = b => LEVELS.findIndex(l => l[0] === b.level);
  // Labels in two languages, as on the template's boxes.
  const AR = {
    'Most wanted': 'الأهم', 'Not most wanted': 'ليست الأهم', 'To buy': 'للشراء', 'I have': 'عندي', 'To read': 'للقراءة', 'Better copy': 'نسخة أفضل', 'Let go': 'أستغني',
    'Now now': 'حالًا', 'Must have': 'لازم', Soon: 'قريبًا', Maybe: 'ربما', 'Not set': 'غير محدد', 'Store link': 'رابط متجر',
    'I bought it': 'اشتريته', 'I replaced it': 'استبدلته', 'It’s gone': 'خرج', 'Keep it': 'يبقى', Open: 'افتح', Edit: 'تعديل', 'I have it now': 'صار عندي', 'Shopping list': 'قائمة الشراء',
    'Want to buy': 'أريد شراءه', 'Want to read': 'أريد قراءته', Reading: 'أقرؤه', Finished: 'قرأته', 'Start reading': 'ابدأ القراءة', 'Finished it': 'أنهيته',
    'Swap for another edition': 'أبدّلها بغيرها', 'One is enough': 'تكفيني واحدة', 'Want another edition': 'أريد طبعة أخرى',
    'Want this one': 'أريدها', 'Don’t want it': 'لا أريدها', 'Only this one': 'هذه فقط', 'You have another edition': 'عندك طبعة أخرى', Close: 'إغلاق', 'It’s a copy, need the original': 'نسخة وأحتاج الأصل', 'Old, need a new one': 'قديم وأحتاج جديدًا', 'Get rid of it': 'أستغني عنه',
    'Move to': 'انقل إلى', 'Show all': 'اعرض الكل', All: 'الكل', 'Not read': 'لم أقرأه', 'Lent out': 'مُعار', 'Need the original': 'أحتاج الأصل', 'Different edition': 'طبعة مختلفة', 'Old, need new': 'قديم',
    Reports: 'تقارير', 'Add a book to buy': 'أضف كتابًا', 'Add a book you have': 'أضف كتابًا', 'Add something to read': 'أضف كتابًا',
    'I have it': 'عندي', 'I don’t have it': 'ليس عندي', 'Have it': 'عندي', 'Want it': 'أريده', No: 'لا',
    'Add your first books': 'أضف كتبك', 'Paste a list': 'الصق قائمة', 'Try it with sample books': 'أمثلة', 'All results, by category': 'كل النتائج حسب الفئة', 'Reading report': 'تقرير القراءة',
  };
  const bi = en => AR[en] ? `${en} / <span lang="ar" class="ar">${AR[en]}</span>` : en;
  const why = b => have(b) ? `Have it, need ${needs(b).join(' and ')}` : eds(b).some(have) ? 'You have another edition, want this one' : b.own === 'gone' ? 'Had it once, want it back' : 'Don’t have it yet';
  const status = b => [
    have(b) ? 'You have it' + (needs(b).length ? `, but need ${needs(b).join(' and ')}` : '') : eds(b).some(have) ? 'You have another edition' : b.own === 'gone' ? 'You had it and let it go' : b.own === 'ask' ? 'Not marked yet' : 'You don’t have it',
    have(b) && (enough(b) ? 'one edition is enough' : eds(b).some(is.buy) && 'want another edition too'),
    is.buy(b) && (b.top ? 'on your most wanted shelf' : 'on your buy list'), (is.buy(b) || needs(b).length) && b.level && levelName(b).toLowerCase(), b.lentTo && `lent to ${b.lentTo}`, b.letgo && 'marked to let go',
    b.read === 'want' && 'want to read', b.read === 'reading' && 'reading now', b.read === 'done' && 'finished',
  ].filter(Boolean).join(' · ');
  const by = b => b.author ? esc(b.author) : '';
  const name = b => esc(b.title + (!b.volume ? '' : /\p{Script=Arabic}/u.test(b.title) ? `، رقم ${b.volume}` : `, vol. ${b.volume}`));
  const btn = (act, b, text, cls = '') => `<button class="btn small ${cls}" data-act="${act}" data-id="${b.id}">${bi(text)}</button>`;
  // The same, with an icon before the words: for the opened book, where there is room for both.
  const glyph = icon => `<i class="gl i-${icon}" aria-hidden="true"></i>`;
  const ibtn = (act, b, text, icon, cls) => btn(act, b, text, cls).replace('>', `>${glyph(icon)}<span>`).replace('</button>', '</span></button>');
  const where = b => [b.hall && `Hall ${b.hall}`, b.stand, b.shop].filter(Boolean).join(' · ');
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const site = url => new URL(url).hostname.replace(/^www\./, '');
  const links = b => b.links.map(l => `<a class="btn cobalt shop" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(l.name || site(l.url))}</bdi> ↗</a>`).join('');
  // On the cards every action is a round icon, all in one row; its name shows on hover and is read aloud.
  const tip = en => AR[en] ? `${en} / ${AR[en]}` : en;
  const ico = (act, b, text, icon, cls = '') => `<button class="ico i-${icon} ${cls}" data-act="${act}" data-id="${b.id}" data-tip="${tip(text)}" aria-label="${text}: ${esc(b.title)}"></button>`;
  const icoLinks = b => b.links.map(l => `<a class="ico i-shop" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" data-tip="${esc(l.name || site(l.url))} ↗" aria-label="${esc(l.name || site(l.url))}: ${esc(b.title)}"></a>`).join('');
  const edLine = b => {
    const others = eds(b), n = others.filter(is.buy).length + 1;
    const text = others.some(have) ? bi('You have another edition') : is.buy(b) && n > 1 ? `${n} editions on this list / <span lang="ar" class="ar">${n === 2 ? 'طبعتان' : `${n} طبعات`} هنا</span>` : '';
    return text && `<button class="ed-line lbl" data-act="eds" data-id="${b.id}">${glyph('layers')}<span>${text}</span></button>`;
  };
  const levelLine = b => b.level ? `<p class="ab-lv lbl ${b.level}">${bi(levelName(b))}</p>` : '';
  // Level and store links, wherever a book to buy is shown.
  const buying = b => `<span class="ico i-flag ${b.level}" data-tip="${b.level ? tip(levelName(b)) : 'Level / الأهمية'}"><select data-level data-id="${b.id}" aria-label="How much you want ${esc(b.title)}">${LEVELS.map(([v, l]) =>
      `<option value="${v}"${v === b.level ? ' selected' : ''}>${v ? `${l} / ${AR[l]}` : 'Level / الأهمية'}</option>`).join('')}</select></span>${icoLinks(b)}${ico('links', b, 'Store link', 'link')}`;

  // Moving a book to another list. Reading is separate from owning, so "To read" leaves the book on its other list too.
  const HOME = { hall: '', stand: '', wantEdition: '' };
  const MOVE = {
    wanted: b => [have(b) && needs(b).length ? { top: true } : { own: b.own === 'gone' ? 'gone' : 'no', buy: true, top: true, letgo: false }, 'Moved to your most wanted shelf'],
    buy: b => [{ own: b.own === 'gone' ? 'gone' : 'no', buy: true, top: false, place: '' }, 'Moved to your buy list'],
    library: b => [{ own: 'yes', buy: false, top: false, level: '', original: false, newEdition: false, fresh: false, letgo: false, edition: b.edition || (have(b) ? '' : b.wantEdition), ...HOME }, 'Moved to the books you have'],
    read: b => [{ read: 'want' }, 'Added to your reading list'],
    fix: b => [{ own: 'yes', buy: false, letgo: false, top: false, newEdition: true }, 'Moved to Better copy, as needing a different edition'],
    go: b => [{ own: 'yes', buy: false, top: false, level: '', original: false, newEdition: false, fresh: false, letgo: true, ...HOME }, 'Moved to Let go'],
  };
  // Where it already is. A book in Better copy or Let go can still go back to plain "I have".
  const there = (k, b) => k === 'library' ? have(b) && !needs(b).length && !b.letgo : k === 'buy' ? is.buy(b) && !b.top : is[k](b);
  const mover = b => `<select class="level move" data-move data-id="${b.id}" aria-label="Move ${esc(b.title)} to another list"><option value="">Move to / ${AR['Move to']}</option>${SECTIONS.filter(([k]) => !there(k, b)).map(([k, l]) =>
      `<option value="${k}">${l} / ${AR[l]}</option>`).join('')}</select>`;

  const icoMover = b => `<span class="ico i-move" data-tip="${tip('Move to')}">${mover(b).replace('class="level move" ', '')}</span>`;

  // ---------- Saving ----------
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const days = (from, to = today()) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  // Where a book being read stands: the bar, the page, and how fast it goes.
  function progress(b, editable) {
    const P = Store.pages(b), at = +b.at || 0, pct = P ? Math.min(100, at / P * 100) : 0;
    const d = b.started ? days(b.started) : 0, perDay = d && at ? at / d : 0;
    const said = [b.started && `Started ${b.started}`, d && count(d, 'day', 'days'), perDay && `${Math.round(perDay)} pages a day`,
      P && perDay && P > at && `about ${count(Math.ceil((P - at) / perDay), 'day', 'days')} left`].filter(Boolean).join(' · ');
    return `<div class="prog"><div class="prog-bar" role="img" aria-label="${P ? `${Math.round(pct)}% read` : `Page ${at}`}"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p class="prog-at lbl">${editable ? `<label>Page <input type="number" min="0" max="99999" inputmode="numeric" data-at data-id="${b.id}" value="${at || ''}" aria-label="The page you reached in ${esc(b.title)}"></label>` : `Page ${at}`}${P ? ` of ${P}${at ? ` · ${Math.round(pct)}%` : ''}` : ''}</p>
      ${said ? `<p class="prog-note">${said}</p>` : ''}</div>`;
  }
  async function save(changed, message, removed = []) {
    const ids = new Set([...changed, ...removed].map(b => b.id));
    const before = books.filter(b => ids.has(b.id));
    // A book marked as finished now gets today's date, for the reports.
    const ends = b => b.read === 'done' && !b.finished && before.some(o => o.id === b.id && o.read !== 'done');
    const fresh = changed.map(b => Store.clean({ ...b, finished: ends(b) ? today() : b.finished, ...track(b, before.find(o => o.id === b.id)), updated: Date.now() }));
    try {
      if (fresh.length) await Store.put(fresh);
      if (removed.length) await Store.remove(removed.map(b => b.id));
    } catch (e) {
      toast('That wasn’t saved: this browser refused to store it. Save a backup file and free up some space.');
      throw e;
    }
    books = books.filter(b => !ids.has(b.id)).concat(fresh);
    if ($('marker').open) { stale = true; markRows(); if ($('look').open) drawPages(); } else render();          // the page behind is redrawn when that window closes
    // Bought one of several editions: are the others still wanted?
    const got = changed.length === 1 && have(fresh[0]) && !before.some(have) ? fresh[0] : null, more = got ? eds(got).filter(is.buy).length : 0;
    if (message) toast(more ? `${message}. ${more === 1 ? 'Another edition is' : `${more} other editions are`} still on your buy list.` : message, async () => {
      const made = fresh.filter(b => !before.some(o => o.id === b.id)).map(b => b.id);
      if (before.length) await Store.put(before);
      if (made.length) await Store.remove(made);
      await load();
    }, 'Undo', more ? ['One is enough', () => ACT.enough(byId(got.id))] : null);
    return fresh;
  }
  const change = (b, patch, message) => save([{ ...b, ...patch }], message);
  // Reading progress. Starting a book dates it and notes the page it starts from; each new page reached is noted
  // for that day; finishing notes the last page.
  function track(b, o) {
    if (!o) return {};
    const t = today(), log = [...(b.log || [])];
    let started = b.started;
    // A day keeps its first entry (where it started from) and its latest one.
    const note = p => { if (log.length > 1 && log.at(-1)[0] === t && log.at(-2)[0] === t) log[log.length - 1] = [t, p]; else log.push([t, p]); };
    if (b.read === 'reading' && o.read !== 'reading') { started = started || t; if (!log.length || log[log.length - 1][1] !== (+b.at || 0)) note(+b.at || 0); }
    else if (b.read === 'reading' && (+b.at || 0) !== (+o.at || 0)) note(+b.at || 0);
    else if (b.read === 'done' && o.read === 'reading' && log.length) { const p = Store.pages(b); if (p > log[log.length - 1][1]) note(p); }
    return { started, log };
  }
  // A cover that came with the page keeps the colour listed for it now, even if its picture was replaced since.
  const TINT = new Map([...(window.MY_BOOKS || []), ...(window.TO_BUY || []), ...(window.AKT_BOOKS || [])].map(b => [b.cover, b.tint]));
  async function read() { books = (await Store.all()).map(Store.clean); books.forEach(b => { b.tint = TINT.get(b.cover) || b.tint; }); }
  async function load() { await read(); render(); }

  let toastTimer;
  function toast(text, undo, label = 'Undo', extra) {
    const t = $('toast');
    if (t.matches(':popover-open')) t.hidePopover();
    ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(t);   // a modal blocks clicks outside itself
    t.textContent = text;
    for (const [name, run] of [extra, undo && [label, undo]].filter(Boolean)) {
      const u = document.createElement('button');
      u.textContent = name;
      u.onclick = () => { t.hidePopover(); run(); };
      t.append(u);
    }
    t.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), extra ? 12000 : 7000);
  }
  // Closing a dialog would take an open toast with it.
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => {
    const t = $('toast');
    if (!d.contains(t)) return;
    const open = t.matches(':popover-open');
    ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(t);
    if (open) t.showPopover();
  }));

  // ---------- Sections ----------
  // Writes a part of the page only when it differs, so what hasn't changed doesn't flicker.
  const drawn = new Map();
  const put = (id, html) => { if (drawn.get(id) !== html) { drawn.set(id, html); $(id).innerHTML = html; } };
  const empty = (text, act, label) => `<div class="empty"><p>${text}</p>${act ? `<button class="btn cobalt" ${act}>${bi(label)}</button>` : ''}</div>`;
  const shelf = Shelf3D($('wanted'), { onOpen: (id, rect) => byId(id) ? look(id, 0, rect) : openQuick('own'), caption: b => [b.title, b.author, !byId(b.id) ? 'An example. Your books will stand here' : !is.wanted(b) ? status(b) : b.wantEdition ? `${why(b)}: ${b.wantEdition}` : why(b)] });
  let shelfKey = '';
  const EXAMPLES = ['نجيب محفوظ|أولاد حارتنا', 'الطيب صالح|موسم الهجرة إلى الشمال', 'غسان كنفاني|رجال في الشمس', 'رضوى عاشور|ثلاثية غرناطة', 'جبران خليل جبران|النبي', 'يوسف زيدان|عزازيل', 'طه حسين|الأيام',
    'Frank Herbert|Dune', 'أحمد خالد توفيق|يوتوبيا', 'يحيى حقي|قنديل أم هاشم', 'Juan Rulfo|Pedro Páramo', 'ابن حزم|طوق الحمامة'].map((s, i) => { const [author, title] = s.split('|'); return { id: 'example-' + i, title, author }; });

  function drawWanted() {
    const list = books.filter(is.wanted).sort((a, b) => have(a) - have(b) || a.added - b.added);
    // Nothing wanted yet: the shelf shows what you have, or examples in an empty library.
    if (!list.length) list.push(...(books.length ? [...(books.some(have) ? books.filter(have) : books)].sort(newest).slice(0, 24) : EXAMPLES));
    $('wanted').classList.remove('is-empty');
    $('openText').innerHTML = books.length ? bi('Open') : bi('Add your first books');
    $('endCount').innerHTML = books.length ? `${count(books.filter(have).length, 'book', 'books')} in my library` : '';
    $('e-wanted').innerHTML = books.length ? '' : `<div class="acts"><button class="btn" data-act="bulk">${bi('Paste a list')}</button><button class="btn" data-act="samples">${bi('Try it with sample books')}</button></div>`;
    const key = JSON.stringify(list.map(b => [b.id, b.updated]));
    if (key !== shelfKey) { shelfKey = key; if (list.length) shelf.set(list); }
  }

  // Animated Books (Codrops): a hardcover to buy, a paperback to let go.
  function animated(b, soft) {
    const inside = soft ? (b.notes || 'Give away, sell or donate') : (b.wantEdition || b.notes || 'Any edition');
    const acts = soft ? ico('gone', b, 'It’s gone', 'out', 'solid') + ico('keep', b, 'Keep it', 'keep')
      : ico('got', b, 'I bought it', 'check', 'solid') + ico('top', b, b.top ? 'Not most wanted' : 'Most wanted', b.top ? 'starred' : 'star');
    return `<li class="ab ${soft ? 'soft' : 'hard'}" style="--tint:${Cover.tint(b)}">
      <div class="ab-book" data-act="look" data-id="${b.id}" aria-hidden="true">
        <ul class="ab-front"><li>${Cover.html(b)}</li><li></li></ul>
        <ul class="ab-page"><li></li><li><span dir="auto">${esc(inside)}</span></li><li></li><li></li><li></li></ul>
        <ul class="ab-back"><li></li><li></li></ul>${soft ? '' : '<ul class="ab-spine"><li></li><li></li></ul>'}
      </div>
      <div class="ab-cap"><h3 dir="auto"><button class="plain" data-act="look" data-id="${b.id}">${name(b)}</button></h3>
        <p class="ab-by lbl" dir="auto">${by(b)}</p><p class="ab-note" dir="auto">${esc(soft ? b.notes : b.wantEdition || b.notes)}</p>${soft ? '' : levelLine(b) + edLine(b)}<div class="acts icos">${acts}${soft ? '' : buying(b)}${icoMover(b)}</div></div></li>`;
  }
  const newest = (a, b) => b.added - a.added;
  function drawBuy() {
    const all = books.filter(is.buy).sort((a, b) => rank(a) - rank(b) || b.top - a.top || newest(a, b));
    if (!all.some(b => b.level === buyFilter)) buyFilter = 'all';
    const full = all.filter(b => buyFilter === 'all' || b.level === buyFilter), list = buyAll || full.length <= 30 ? full : full.slice(0, 24);
    const chips = all.some(b => b.level) ? `<div class="chips buy-chips" role="group" aria-label="Show">${[['all', 'All'], ...LEVELS].map(([k, l]) => [k, l, k === 'all' ? all.length : all.filter(b => b.level === k).length])
      .filter(x => x[2]).map(([k, l, n]) => chip('buytab', k, l, n, k === buyFilter)).join('')}</div>` : '';
    put('b-buy', list.length ? `<div class="acts buy-acts"><button class="btn cobalt" data-act="shopping">${bi('Shopping list')}</button></div>${chips}<ul class="ab-list">${list.map(b => animated(b)).join('')}</ul>${list.length < full.length ? `<div class="acts rr-more"><button class="btn cobalt" data-act="buyall">${bi('Show all')} <span>(${full.length})</span></button></div>` : ''}`
      : empty('Books you want to buy go here.', 'data-act="quick" data-as="buy"', 'Add a book to buy'));
  }
  function drawGo() {
    const list = books.filter(is.go).sort(newest);
    put('b-go', list.length ? `<ul class="ab-list">${list.map(b => animated(b, true)).join('')}</ul>`
      : empty('Nothing to get rid of. Open a book and choose “Get rid of it” to put it here.'));
  }

  // Reading Room: every book you have, on wooden boards.
  const LIB = [['all', 'All', () => true], ['unread', 'Not read', b => b.read !== 'done' && b.read !== 'reading'], ['reading', 'Reading', b => b.read === 'reading'],
    ['done', 'Finished', b => b.read === 'done'], ['lent', 'Lent out', b => b.lentTo]];
  const LANG_AR = { Arabic: 'عربي', English: 'إنجليزي', Mixed: 'مختلط' };
  let libLang = '';
  const inSeries = (a, b) => a.series.localeCompare(b.series) || order(a.volume, b.volume) || order(a.title, b.title);
  const SORT = {
    added: newest,
    series: (a, b) => !a.series - !b.series || inSeries(a, b),
    title: (a, b) => a.title.localeCompare(b.title),
    author: (a, b) => (a.author || '￿').localeCompare(b.author || '￿') || a.title.localeCompare(b.title),
  };
  const chip = (act, k, label, n, on) => `<button class="chip" data-act="${act}" data-k="${k}" aria-pressed="${on}">${bi(label)} <i>${n}</i></button>`;

  function perRow() {
    const box = $('b-library'), w = box.clientWidth;
    // About 150px a book, three to a board on a phone, then sized so a full board has no space left over.
    const n = w < 520 ? 3 : Math.max(3, Math.round((w / 150 - .11) / 1.17));
    box.style.setProperty('--size', Math.max(1, (w - 1) / (n * 1.17 + .11)) + 'px');
    return n;
  }
  const marks = b => `${b.read === 'done' ? '<i class="done">✓</i>' : ''}${needs(b).length ? '<i class="need">!</i>' : ''}${b.lentTo ? '<i class="lent">Lent</i>' : ''}`;
  function drawLibrary() {
    const mine = books.filter(have), done = mine.filter(b => b.read === 'done').length;
    $('tools').hidden = !mine.length;
    $('count').textContent = mine.length ? `${count(mine.length, 'book', 'books')} / ${done} finished` : '';
    put('chips', LIB.map(([k, l, f]) => [k, l, mine.filter(f).length]).filter(([k, , n]) => k === 'all' || n || k === libFilter)
      .map(([k, l, n]) => chip('lib', k, l, n, k === libFilter)).join(''));
    // Series worth a place in the list: three books or more.
    const sets = new Map();
    mine.forEach(b => b.series && sets.set(b.series, (sets.get(b.series) || 0) + 1));
    const names = [...sets].filter(([s, n]) => n > 2 || s === libSeries).sort((a, b) => b[1] - a[1]);
    if (!sets.has(libSeries)) libSeries = '';
    $('seriesPick').hidden = !names.length;
    $('series').innerHTML = `<option value="">All / الكل</option>` + names.map(([s, n]) => `<option value="${esc(s)}"${s === libSeries ? ' selected' : ''}>${esc(s)} (${n})</option>`).join('');
    const tongues = ['Arabic', 'English', 'Mixed'].map(l => [l, mine.filter(b => Store.language(b) === l).length]).filter(x => x[1]);
    if (!tongues.some(x => x[0] === libLang)) libLang = '';
    $('langPick').hidden = tongues.length < 2;
    $('lang').innerHTML = `<option value="">All / الكل</option>` + tongues.map(([l, n]) => `<option value="${l}"${l === libLang ? ' selected' : ''}>${l} / ${LANG_AR[l]} (${n})</option>`).join('');
    const full = mine.filter(b => (!libSeries || b.series === libSeries) && (!libLang || Store.language(b) === libLang) && LIB.find(x => x[0] === libFilter)[2](b)).sort(libSeries && $('sort').value === 'added' ? inSeries : SORT[$('sort').value]);
    const n = rowSize = perRow(), rows = [];
    // A long library starts with a few boards, so the sections below stay within reach.
    const some = Math.ceil(36 / n) * n, list = libAll || full.length <= some + n ? full : full.slice(0, some);
    for (let i = 0; i < list.length; i += n) rows.push(list.slice(i, i + n));
    put('b-library', !mine.length ? empty('The books you own will line up on these shelves.', 'data-act="quick" data-as="own"', 'Add a book you have')
      : !list.length ? empty('No books here.')
      : rows.map(r => `<div class="rr-row">${r.map(b => `<button class="rr-book" data-act="look" data-id="${b.id}" style="--tint:${Cover.tint(b)}" aria-label="${esc(b.title)}${b.author ? ', ' + esc(b.author) : ''}. ${esc(status(b))}">
          <span class="rr-slab"></span>${Cover.html(b)}<span class="rr-marks">${marks(b)}</span></button>`).join('')}</div>`).join('') + (list.length < full.length ? `<div class="acts rr-more"><button class="btn cobalt" data-act="liball">${bi('Show all')} <span>(${full.length})</span></button></div>` : ''));
  }

  // The reading stats over "Currently reading" in To read: pages this week, days in a row, pages to go.
  function readStats(now) {
    const daily = new Map();
    for (const b of books) for (const [d, n] of Store.daily(b)) daily.set(d, (daily.get(d) || 0) + n);
    const ymd = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), back = k => { const d = new Date(); d.setDate(d.getDate() - k); return ymd(d); };
    const week = Array.from({ length: 7 }, (x, i) => daily.get(back(i)) || 0).reduce((s, n) => s + n, 0);
    let streak = 0;
    for (let i = 0; ; i++) { if (daily.get(back(i))) streak++; else if (i) break; }
    const left = now.reduce((s, b) => s + Math.max(0, Store.pages(b) - (+b.at || 0)), 0);
    return `<div class="nw-stats">${[[week, 'pages this week', 'صفحات هذا الأسبوع'], [streak, streak === 1 ? 'day in a row' : 'days in a row', 'أيام متتالية'], [left, 'pages to go', 'صفحات باقية']]
        .map(([n, en, a]) => `<p><b>${n.toLocaleString('en')}</b><span>${en} / <span lang="ar" class="ar">${a}</span></span></p>`).join('')}
        <button class="btn" data-act="reports">${bi('Reading report')}</button></div>`;
  }

  // Manga Reading List
  function drawRead() {
    const now = books.filter(b => b.read === 'reading').sort((a, b) => (b.log.at(-1)?.[0] || b.started).localeCompare(a.log.at(-1)?.[0] || a.started) || newest(a, b));
    const wants = books.filter(b => b.read === 'want').sort(newest), later = readAll || wants.length <= 30 ? wants : wants.slice(0, 24);
    const card = b => `<article class="mg ${b.read === 'reading' ? 'now' : ''}" style="--avg:${Cover.tint(b)}">
        <div class="mg-pic" data-act="look" data-id="${b.id}" aria-hidden="true">${Cover.html(b)}</div>
        <h3 dir="auto"><button class="plain" data-act="look" data-id="${b.id}">${name(b)}</button></h3>
        ${b.read === 'reading' ? progress(b, true) : `<p class="lbl">${have(b) ? 'On your shelf' : 'Not bought yet'}</p>`}
        <div class="acts icos">${b.read === 'reading' ? ico('finish', b, 'Finished it', 'check', 'solid') : ico('start', b, 'Start reading', 'read', 'solid')}${icoMover(b)}</div></article>`;
    const part = (en, ar, list, n = list.length) => list.length ? `<h3 class="mg-h">${en} / <span lang="ar" class="ar">${ar}</span> <i>${n}</i></h3><div class="mg-grid">${list.map(card).join('')}</div>` : '';
    put('b-read', now.length || later.length ? (now.length ? readStats(now) : '') + part('Currently reading', 'أقرؤها الآن', now) + part('Want to read', 'أريد قراءتها', later, wants.length) + (later.length < wants.length ? `<div class="acts rr-more"><button class="btn cobalt" data-act="readall">${bi('Show all')} <span>(${wants.length})</span></button></div>` : '')
      : empty('Your reading list is clear.', 'data-act="quick" data-as="read"', 'Add something to read'));
  }

  // Book Shelf (realvjy): the picked book faces you, the rest show their spines.
  const FIX = [['all', 'All', is.fix], ['original', 'Need the original', b => b.original], ['newEdition', 'Different edition', b => b.newEdition], ['fresh', 'Old, need new', b => b.fresh]];
  function drawFix() {
    const all = books.filter(is.fix);
    if (!all.some(FIX.find(x => x[0] === fixFilter)[2])) fixFilter = 'all';
    put('fixTabs', FIX.map(([k, l, f]) => [k, l, all.filter(f).length]).filter(x => x[2]).map(([k, l, n]) => chip('fixtab', k, l, n, k === fixFilter)).join(''));
    const list = all.filter(FIX.find(x => x[0] === fixFilter)[2]).sort(newest);
    const b = list.find(x => x.id === fixPick) || list[0];
    fixPick = b?.id;
    const x = document.querySelector('.fx-row')?.scrollLeft || 0;
    put('b-fix', !b ? empty('Photocopies, wrong editions and worn-out books go here until you replace them.')
      : `<div class="fx-scene"><div class="fx-row">${list.map(i => `<button class="fx-book ${i === b ? 'on' : ''}" data-act="pick" data-id="${i.id}" aria-pressed="${i === b}" aria-label="${esc(i.title)}">
          <span class="fx-spine">${Cover.spine(i)}</span><span class="fx-cover">${Cover.html(i)}</span></button>`).join('')}</div></div>
        <div class="fx-info" id="fxInfo"></div>`);
    if (!b) return;
    document.querySelector('.fx-row').scrollLeft = x;
    fixInfo(b);
  }
  function fixInfo(b) {
    $('fxInfo').innerHTML = `<h3 dir="auto">${name(b)}</h3><p class="fx-by lbl cob" dir="auto">${by(b)}</p>
      <p>You need ${needs(b).join(' and ')}.${b.wantEdition ? ` <bdi>${esc(b.wantEdition)}</bdi>` : ''}</p>${b.notes ? `<p dir="auto">${esc(b.notes)}</p>` : ''}
      ${levelLine(b)}<div class="acts icos">${ico('replaced', b, 'I replaced it', 'check', 'solid')}${ico('top', b, b.top ? 'Not most wanted' : 'Most wanted', b.top ? 'starred' : 'star')}${buying(b)}${ico('look', b, 'Open', 'read')}${icoMover(b)}</div>`;
  }
  // Picking only swaps classes, so the books slide instead of being redrawn.
  function pick(b) {
    fixPick = b.id;
    document.querySelectorAll('.fx-book').forEach(el => {
      const on = el.dataset.id === b.id;
      el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
    });
    fixInfo(b);
  }

  // The foot of the page: a row of your own books, then the way to everything else.
  function drawFoot() {
    const mine = books.filter(have), n = { have: mine.length, buy: books.filter(is.buy).length, done: books.filter(b => b.read === 'done').length };
    const step = Math.max(1, Math.floor(mine.length / 70));
    put('footBooks', mine.filter((b, i) => i % step === 0).slice(0, 70).map((b, i) => `<i style="--h:${[100, 92, 96, 88, 98, 90][i % 6]}%">${Cover.spine(b)}</i>`).join(''));
    put('footLists', SECTIONS.map(([k, l]) => `<a class="lbl" href="#${k}">${bi(l)}</a>`).join(''));
    put('footCount', [[n.have, 'I have', 'عندي'], [n.buy, 'to buy', 'للشراء'], [n.done, 'finished', 'قرأتها']].map(([x, en, ar]) => `<span><b>${x}</b> ${en} / <bdi lang="ar" class="ar">${ar}</bdi></span>`).join(''));
  }

  function render() {
    // Redrawing replaces buttons, so put the keyboard focus back where it was.
    const f = document.activeElement?.closest?.('main [data-act]'), home = f?.closest('section')?.id;
    const sel = f && `[data-act="${f.dataset.act}"]` + (f.dataset.id ? `[data-id="${f.dataset.id}"]` : f.dataset.k ? `[data-k="${f.dataset.k}"]` : '');
    // The main menu is made once; after that only its numbers change.
    if (!$('tabs').firstChild) $('tabs').innerHTML = '<div class="tab-ind" aria-hidden="true"></div>' + SECTIONS.map(([k, l]) => `<a class="lbl" href="#${k}" data-k="${k}">${bi(l)} <i></i></a>`).join('');
    SECTIONS.forEach(([k]) => { const i = $('tabs').querySelector(`[data-k=${k}] i`), n = String(books.filter(is[k]).length); if (i.textContent !== n) i.textContent = n; });
    spy();
    drawWanted(); drawBuy(); drawLibrary(); drawRead(); drawFix(); drawGo(); drawFoot();
    $('clearSamples').hidden = !books.some(b => b.sample);
    if (sel && home) document.querySelector(`#${home} button${sel}`)?.focus({ preventScroll: true });
    if (!$('answer').hidden) answer();
    if ($('look').open) drawPages();
    if ($('shopping').open) drawShopping();
    if ($('marker').open) markRows();
    const unmarked = books.filter(b => b.own === 'ask').length;
    $('sortNote').hidden = $('sortMenu').hidden = !unmarked;
    $('sortNote').innerHTML = `<b>${count(unmarked, 'book', 'books')} not marked yet</b> <span>Which ones do you have? / <span lang="ar" class="ar">أيها عندك؟</span></span>`;
    $('sortMenu').textContent = `Mark which books I have (${unmarked})`;
    dispatchEvent(new Event('drawn'));
    const lists = bookListHere();
    $('fromBookList').hidden = !lists.length;
    $('fromBookList').textContent = `Bring in ${count(lists.length, 'book', 'books')} from Book List`;
    const at = localStorage.getItem('lastBackup');
    $('backupNote').textContent = at ? `Last backup: ${new Date(+at).toLocaleDateString()}` : 'Your books are stored in this browser only. Save a backup file now and then.';
  }

  // ---------- Books not marked yet: have it, want it, or no ----------
  const GROUP = new Map((window.AKT_BOOKS || []).map((b, i) => [b.id, [b.group, i]]));
  let sorting = [], stale = false;
  const MARKS = [['yes', 'Have it', 'check', b => have(b)], ['buy', 'Want it', 'shop', b => is.buy(b)], ['no', 'No', 'cross', b => b.own === 'no' && !b.buy]];
  function openSort() {
    // The list is fixed while the window is open, so a marked book stays put and can be changed.
    sorting = books.filter(b => b.own === 'ask').sort((a, b) => (GROUP.get(a.id)?.[1] ?? 1e6) - (GROUP.get(b.id)?.[1] ?? 1e6)).map(b => b.id);
    $('sortPick').value = '';
    $('marker').showModal();
    drawSort();
  }
  const group = id => GROUP.get(id)?.[0] || 'other';
  const shown = () => sorting.filter(id => byId(id) && (!$('sortPick').value || group(id) === $('sortPick').value));
  function drawSort() {
    $('sortList').innerHTML = shown().map(byId).map(b => `<li data-id="${b.id}"><button type="button" class="sort-book" data-act="look" data-id="${b.id}"><span class="mini">${Cover.html(b)}</span><span><b dir="auto">${name(b)}</b><span dir="auto">${[by(b), esc(b.series)].filter(Boolean).join(' · ')}</span></span></button>
      <span class="sort-acts">${MARKS.map(([v, text, icon]) => `<button type="button" class="tog lbl" data-act="mark" data-v="${v}" data-id="${b.id}" aria-label="${text}: ${esc(b.title)}">${glyph(icon)}<span>${bi(text)}</span></button>`).join('')}</span></li>`).join('');
    $('sortList').parentElement.scrollTop = 0;
    markRows();
  }
  function markRows() {
    const open = id => byId(id)?.own === 'ask', now = $('sortPick').value, left = sorting.filter(open), here = shown().filter(open).length;
    $('sortList').querySelectorAll('li').forEach(li => {
      const b = byId(li.dataset.id);
      if (b) MARKS.forEach(([v, , , on]) => li.querySelector(`[data-v=${v}]`).setAttribute('aria-pressed', on(b)));
    });
    $('sortPick').innerHTML = [['', 'All', 'الكل'], ...(window.AKT_GROUPS || []), ['other', 'Others', 'أخرى']].filter(([k]) => !k || sorting.some(id => group(id) === k))
      .map(([k, en, ar]) => `<option value="${k}"${k === now ? ' selected' : ''}>${en}${ar && ` / ${ar}`} (${left.filter(id => !k || group(id) === k).length})</option>`).join('');
    $('sortAll').hidden = !now || !here;
    $('sortAll').textContent = `I have all ${here}`;
    $('sortLeft').textContent = left.length ? `${left.length} left to mark` : 'All marked';
  }
  const asMark = { yes: { own: 'yes', buy: false }, buy: { own: 'no', buy: true }, no: { own: 'no', buy: false } };
  // Pressing the chosen one again takes the mark back.
  function mark(b, el) { return change(b, MARKS.find(m => m[0] === el.dataset.v)[3](b) ? { own: 'ask', buy: false } : asMark[el.dataset.v]); }
  $('sortPick').onchange = drawSort;
  $('sortAll').onclick = () => { const all = shown().map(byId).filter(b => b.own === 'ask'); save(all.map(b => ({ ...b, ...asMark.yes })), `${count(all.length, 'book', 'books')} marked as yours`); };
  $('marker').addEventListener('close', () => { if (stale) { stale = false; render(); } });

  // ---------- "Do I already have it?" ----------
  // What the search says about a query: every match, and one line on whether you have it.
  function judge(q) {
    const hits = Match.search(books, q);
    const same = hits.filter(h => h.score >= 3 || Match.same(h.book, { title: q })).map(h => h.book), exact = [...same];
    // A scanned ISBN is one edition; the others count too.
    for (const b of exact) for (const x of eds(b)) if (!same.includes(x)) { same.push(x); if (!hits.some(h => h.book === x)) hits.push({ book: x, score: 1 }); }
    const wanted = same.some(is.buy);
    const own = same.find(b => have(b) && !needs(b).length) || same.find(have), other = same.find(b => !have(b));
    let kind, head;
    if (own && Match.isbn13(q) && !exact.some(have)) [kind, head] = ['want', exact.some(is.buy) ? 'You have another edition, and want this one too' : 'You have another edition, not this one'];
    else if (own && wanted) [kind, head] = ['want', 'You have one edition, and want another'];
    else if (own && enough(own)) [kind, head] = ['own', 'You already have it, and one edition is enough'];
    else if (own) [kind, head] = needs(own).length ? ['want', `You have it, but need ${needs(own).join(' and ')}`] : ['own', 'You already have it'];
    else if (other) [kind, head] = is.buy(other) ? ['want', 'You don’t have it. It’s on your buy list'] : other.own === 'gone' ? ['want', 'You had it and let it go'] : other.own === 'ask' ? ['want', 'It’s listed, but you haven’t marked if you have it'] : ['none', 'You don’t have it'];
    else if (hits.length) {
      const n = hits.filter(h => have(h.book)).length;
      [kind, head] = ['some', hits[0].score < Match.NEAR ? 'No exact match. Is it one of these?' : hits.length === 1 ? (n ? 'You have a book that matches' : '1 match, and you don’t have it') : `${hits.length} matches, ${n ? `${n} you have` : 'none you have'}`];
    } else [kind, head] = ['none', 'You don’t have it'];
    return { hits, same, own, wanted, kind, head };
  }
  function answer() {
    const q = $('q').value.trim(), box = $('answer');
    if (!q) { box.hidden = true; return; }
    const { hits, same, own, wanted, kind, head } = judge(q);
    box.innerHTML = `<p class="verdict ${kind}">${head}</p>
      <ul>${hits.slice(0, 30).map(({ book: b }) => `<li><button data-act="look" data-id="${b.id}"><span class="mini">${Cover.html(b)}</span><span><b dir="auto">${name(b)}</b><span dir="auto">${by(b)}</span>${edition(b) ? `<em dir="auto">${esc(edition(b))}</em>` : ''}<em>${esc(status(b))}</em></span></button></li>`).join('')}</ul>
      ${own && !wanted && !enough(own) && !needs(own).length ? `<div class="acts">${ibtn('another', own, 'Want another edition', 'plus')}</div>` : ''}${same.length ? '' : `<div class="acts"><button class="btn small" data-act="add" data-as="buy" data-q>Add to buy list</button><button class="btn small" data-act="add" data-as="own" data-q>Add as a book I have</button></div>`}
      ${hits.length ? `<button class="sr-all" data-act="results">${bi('All results, by category')} <span>(${hits.length})</span> →</button>` : ''}`;
    box.hidden = false;
  }
  // The example in "Add a list of books" is in the site's language, or both.
  { const t = document.querySelector('#bulk textarea[name=list]'), ex = { en: 'Dune - Frank Herbert\nThe Stranger - Albert Camus', ar: 'أولاد حارتنا - نجيب محفوظ\nيوتوبيا - أحمد خالد توفيق' }; if (t && ex[I18N.mode]) t.placeholder = ex[I18N.mode]; }
  $('q').oninput = answer;
  $('q').onfocus = answer;
  $('find').addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('q').focus(); $('answer').hidden = true; }
    // Enter opens the full page of results.
    if (e.key === 'Enter' && e.target === $('q') && $('q').value.trim()) { e.preventDefault(); ACT.results(); }
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#find, dialog, #toast')) $('answer').hidden = true; });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input, textarea, select, dialog')) { e.preventDefault(); $('q').focus(); $('q').select(); }
  });

  // ---------- Book view: Book Preview with BookBlock (Codrops) ----------
  let bb, looking;
  const fact = (k, v) => v ? `<div><dt class="lbl">${k}</dt><dd dir="auto">${esc(v)}</dd></div>` : '';
  const tog = (b, act, on, text, icon, data = '') => `<button class="tog lbl" data-act="${act}" ${data} data-id="${b.id}" aria-pressed="${on}">${glyph(icon)}<span>${bi(text)}</span></button>`;
  const onoff = (b, k, text, icon) => tog(b, 'tog', b[k], text, icon, `data-k="${k}"`);
  const rise = html => html ? `<div class="d-mask"><div class="d-rise">${html}</div></div>` : '';
  const facts = b => fact('Edition', b.edition) + fact('Looking for', b.wantEdition) + (is.buy(b) || needs(b).length ? fact('Buy at', where(b)) : '') + fact('Price', b.price && `EGP ${b.price}`) +
    fact('Pages', Store.pages(b)) + fact('Started', b.started) + fact('Finished', b.finished) + fact('Translator', b.translator) + fact('Series', b.series) + fact('Topic', b.topic) + fact('Kept in', b.place) + fact('ISBN', b.isbn);
  function pages(b) {
    const toBuy = is.buy(b) || needs(b).length > 0;
    const kin = books.filter(x => x !== b && !Match.same(x, b) && ((b.series && Match.norm(x.series) === Match.norm(b.series)) || (b.author && Match.norm(x.author) === Match.norm(b.author))))
      .sort((x, y) => (y.series === b.series) - (x.series === b.series) || inSeries(x, y));
    const main = is.buy(b) ? ibtn('got', b, 'I bought it', 'check', 'cobalt') : needs(b).length ? ibtn('replaced', b, 'I replaced it', 'check', 'cobalt') : b.letgo ? ibtn('gone', b, 'It’s gone', 'out', 'cobalt') : b.own === 'ask' ? ibtn('got', b, 'I have it', 'check', 'cobalt') + ibtn('lack', b, 'I don’t have it', 'cross') : '';
    const info = `<div class="pg-info">${rise(b.author && `<p class="pg-by lbl" dir="auto">${by(b)}</p>`)}${rise(`<h2 dir="auto">${name(b)}</h2>`)}
        ${rise(`<p class="pg-meta lbl">${[b.year, b.publisher, Store.language(b), b.format].filter(Boolean).map(v => `<bdi>${esc(v)}</bdi>`).join(' / ')}</p>`)}
        ${rise(`<p class="pg-status">${esc(status(b))}.</p>`)}
        ${rise(facts(b) && `<dl>${facts(b)}</dl>`)}
        ${rise(`<div class="acts">${main}${toBuy ? links(b) : ''}${toBuy ? ibtn('links', b, 'Store link', 'link') : ''}${ibtn('edit', b, 'Edit', 'pen')}${eds(b).length ? ibtn('eds', b, 'Editions', 'layers', 'to-eds').replace('Editions', `Editions (${eds(b).length + 1}) / <span lang="ar" class="ar">الطبعات</span>`) : ''}<span class="pg-move">${glyph('move')}${mover(b)}</span></div>`)}
        ${rise(`<p class="pg-links lbl">Reviews: <a href="https://www.goodreads.com/search?q=${encodeURIComponent(`${b.title} ${b.author}`.trim())}" target="_blank" rel="noopener">Goodreads</a> / <a href="https://www.abjjad.com/search?kw=${encodeURIComponent(b.title)}" target="_blank" rel="noopener" lang="ar" class="ar">${I18N.mode === 'en' ? 'Abjjad' : 'أبجد'}</a></p>`)}</div>`;
    const cover = `<div class="pg-cover"><div class="poster">${Cover.html(b)}</div></div>`;
    const marks = `<div class="pg-marks"><div><h3>The book</h3><div class="togs">${have(b)
          ? onoff(b, 'original', 'It’s a copy, need the original', 'copy') + onoff(b, 'newEdition', 'Swap for another edition', 'layers') + onoff(b, 'fresh', 'Old, need a new one', 'renew') + onoff(b, 'letgo', 'Get rid of it', 'out')
          : onoff(b, 'buy', 'Want to buy', 'shop')}${!have(b) || needs(b).length ? onoff(b, 'top', 'Most wanted', b.top ? 'starred' : 'star') : ''}${have(b) || is.buy(b) || b.own === 'ask' ? '' : ibtn('got', b, 'I have it now', 'check').replace('btn small', 'tog lbl')}</div></div>
        ${toBuy ? `<div><h3>How much you want it</h3><div class="togs">${LEVELS.filter(l => l[0]).map(([v, l]) => tog(b, 'level', b.level === v, l, 'flag', `data-v="${v}"`)).join('')}</div></div>` : ''}
        <div><h3>Reading</h3><div class="togs">${[['want', 'Want to read', 'keep'], ['reading', 'Reading', 'read'], ['done', 'Finished', 'check']].map(([v, l, i]) =>
          tog(b, 'reading', b.read === v, l, i, `data-v="${v}"`)).join('')}</div>
        ${b.read === 'reading' ? progress(b, true) : b.read === 'done' && b.started && b.finished ? `<p class="prog-note">Read in ${count(days(b.started, b.finished), 'day', 'days')}, ${b.started} to ${b.finished}.</p>` : ''}</div>
        <div><h3>Notes</h3><p class="pg-notes"${b.notes ? ' dir="auto" tabindex="0"' : ''}>${esc(b.notes) || '<span class="hint">No notes yet. Use Edit to write some.</span>'}</p></div></div>`;
    const more = `<div class="pg-more">${editionsOf(b)}${kin.length ? `<div class="pg-kin"><div class="pg-head"><h3>Related books</h3><p>You have ${kin.filter(have).length} of ${kin.length}.</p></div>
        <ul class="kin">${kin.slice(0, 100).map(x => `<li><button data-act="look" data-id="${x.id}"><span class="mini">${Cover.html(x)}</span><span><b dir="auto">${name(x)}</b><em>${esc(status(x))}</em></span></button></li>`).join('')}</ul></div>` : ''}</div>`;
    // Everything on one page on a computer; on a phone the book first, then what to do with it.
    return $('look').classList.contains('tall') ? [cover + info, marks + more] : [info + cover + marks + more];
  }
  // Every edition of this book, and whether one is enough or another is wanted.
  function editionsOf(b) {
    const all = [b, ...eds(b)].sort((x, y) => have(y) - have(x) || is.buy(y) - is.buy(x) || order(edition(x), edition(y))), mine = all.filter(have), wish = all.filter(is.buy);
    const say = mine.length ? `You have ${count(mine.length, 'edition', 'editions')}${wish.length ? `, and want ${wish.length === 1 ? 'one more' : `${wish.length} more`}` : enough(b) ? '. That’s enough' : ''}.`
      : wish.length > 1 ? `${wish.length} editions are on your buy list. Keep them all, or choose the one you want.` : 'You don’t have any edition yet.';
    return `<div class="pg-eds"><div class="pg-head"><h3>Editions / <span lang="ar">الطبعات</span></h3><p>${say}</p>${mine.length ? tog(b, 'enough', enough(b), 'One is enough', 'check') : ''}${ibtn('another', b, 'Want another edition', 'plus').replace('btn small', 'tog lbl')}</div>
      ${all.length < 2 ? '' : `<ul class="kin eds">${all.map(x => `<li><button data-act="look" data-id="${x.id}"${x === b ? ' aria-current="true"' : ''}><span class="mini">${Cover.html(x)}</span><span><b${edition(x) ? ' dir="auto"' : ''}>${esc(edition(x)) || 'Edition not written'}</b><em>${have(x) ? 'You have this one' : is.buy(x) ? `On your buy list${x.level ? ' · ' + levelName(x).toLowerCase() : ''}` : 'Not wanted'}</em></span></button>
        ${have(x) ? '' : `<div class="acts">${!mine.length && wish.length > 1 && is.buy(x) ? ibtn('only', x, 'Only this one', 'check') : ''}${is.buy(x) ? ibtn('edwant', x, 'Don’t want it', 'cross') : ibtn('edwant', x, 'Want this one', 'shop')}</div>`}</li>`).join('')}</ul>`}</div>`;
  }
  // Long titles and small windows: the page's contents get a little smaller until they fit without scrolling.
  function fit() {
    const d = $('look');
    if (!d.open) return;
    for (const pg of d.querySelectorAll('.bb-item > .pg')) {
      const item = pg.parentElement, was = item.style.cssText, least = .65;
      item.style.cssText += ';display:block;visibility:hidden';
      let z = 1;
      do pg.style.setProperty('--z', z.toFixed(2)); while (pg.scrollHeight > pg.clientHeight + 1 && (z -= .04) >= least);
      item.style.cssText = was;
    }
  }
  // Again once js/i18n.js has put the page in one language, and when the letters arrive.
  function refit() { fit(); requestAnimationFrame(fit); document.fonts?.ready.then(fit); }
  const narrow = matchMedia('(max-width: 760px), (max-height: 480px)');
  addEventListener('resize', () => { if (!$('look').open || folding) return; if ($('look').classList.contains('tall') !== narrow.matches) look(looking); else fit(); });
  // A mouse wheel moves the rows of books sideways.
  $('look').addEventListener('wheel', e => {
    const row = e.target.closest('.kin');
    if (!row || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || row.scrollWidth <= row.clientWidth) return;
    e.preventDefault();
    row.scrollLeft += (row.matches(':dir(rtl)') ? -1 : 1) * e.deltaY * (e.deltaMode ? 30 : 1);
  }, { passive: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let from = null, folding = false;
  function look(id, at = 0, rect) {
    const b = byId(id), d = $('look');
    if (!b) return;
    const opening = !d.open;
    if (opening) from = rect || null;
    looking = id;
    $('answer').hidden = true;
    if (d.contains($('toast'))) document.body.append($('toast'));
    const tall = narrow.matches;
    d.style.setProperty('--tint', Cover.tint(b));
    d.classList.toggle('tall', tall);
    const list = pages(b);
    d.setAttribute('aria-label', b.title);
    d.innerHTML = `<div class="look-in"><div class="bb-bookblock">${list.map(p => `<div class="bb-item"><div class="pg">${p}</div></div>`).join('')}</div></div>
      <div class="look-top"><button class="btn box" data-close>${glyph('cross')}<span>${bi('Close')}</span></button><div class="logo" aria-hidden="true"><span class="logo-ar">مكتبتي</span><span class="logo-en">MAKTABTY</span></div></div>
      <nav class="lbl">${[...document.querySelectorAll('.s3-arrow svg')].map((s, i) => `<button class="turn" data-turn="${i ? 'next' : 'prev'}" aria-label="${i ? 'Next' : 'Previous'} page">${s.outerHTML}</button>`).join('<span id="pageNo"></span>')}</nav>`;
    if (!d.open) d.showModal();
    d.querySelector('nav').hidden = list.length < 2;
    refit();
    bb = new BookBlock(d.querySelector('.bb-bookblock'), {
      speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 700, shadowSides: .25, shadowFlip: .12,
      orientation: 'vertical', startPage: Math.min(at, list.length - 1) + 1, onEndFlip: pageNo,
    });
    pageNo();
    if (opening && !calm.matches) unfold(d);
  }
  // The template's opening: a sheet unfolds from the tilted cover, the words rise, and the cover comes through like ink.
  function clipFrom() {
    const r = typeof from === 'function' ? from() : from, w = innerWidth, h = innerHeight;
    const ok = r && r.width && r.bottom > 0 && r.top < h, b = ok ? r : new DOMRect(w * .4, h * .25, w * .2, h * .5), px = n => `${Math.max(0, n).toFixed(1)}px`;
    $('look').style.transformOrigin = `${b.x + b.width / 2}px ${b.y + b.height / 2}px`;
    return { clipPath: `inset(${px(b.top)} ${px(w - b.right)} ${px(h - b.bottom)} ${px(b.left)} round 2px)`, transform: 'rotate(-4.5deg)' };
  }
  const FLAT = { clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'rotate(0deg)' };
  function unfold(d) {
    d.animate([clipFrom(), FLAT], { duration: 1050, easing: 'cubic-bezier(.76,0,.18,1)' });
    d.querySelectorAll('.bb-item:first-child .d-rise').forEach((el, i) => el.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, delay: 620 + i * 75, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    const poster = d.querySelector('.poster');
    poster.insertAdjacentHTML('beforeend', `<svg class="ink" viewBox="-22 -37 419 699" preserveAspectRatio="none" aria-hidden="true"><defs>
      <filter id="ink-f" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="95" xChannelSelector="R" yChannelSelector="G"/></filter>
      <mask id="ink-m" maskUnits="userSpaceOnUse" x="-150" y="-150" width="675" height="925"><rect x="-150" y="-150" width="675" height="925" fill="#fff"/><g filter="url(#ink-f)">${[[118, 230], [268, 417], [196, 83], [72, 528], [315, 174], [206, 597], [182, 326]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0"/>`).join('')}</g></mask></defs>
      <rect x="-22" y="-37" width="419" height="699" fill="#EBE9E4" mask="url(#ink-m)"/></svg>`);
    const svg = poster.querySelector('.ink'), blobs = [...svg.querySelectorAll('circle')], wait = [0, 120, 220, 300, 360, 420, 180], start = performance.now() + 520;
    (function tick(now) {
      blobs.forEach((b, i) => { const p = Math.max(0, Math.min(1, (now - start - wait[i]) / 1250)); b.setAttribute('r', ((1 - (1 - p) ** 3) * 580).toFixed(1)); });
      if (now - start < 1700 && svg.isConnected) requestAnimationFrame(tick); else svg.remove();
    })(performance.now());
    setTimeout(() => svg.remove(), 3000);                // even if the page was hidden meanwhile
  }
  function fold() {
    const d = $('look');
    if (folding) return;
    if (calm.matches) return d.close();
    folding = true;
    const o = { duration: 240, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' };
    d.querySelectorAll('.d-rise').forEach(el => el.animate([{ transform: 'none' }, { transform: 'translateY(110%)' }], o));
    d.querySelectorAll('.look-top, nav, .pg-cover, .pg-marks, .pg-more').forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], o));
    const all = [d.animate([FLAT, clipFrom()], { duration: 780, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'forwards' }), d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 480, easing: 'ease-out', fill: 'forwards' })];
    setTimeout(() => { d.close(); all.forEach(a => a.cancel()); folding = false; }, 790);
  }
  $('look').addEventListener('cancel', e => { e.preventDefault(); fold(); });
  function pageNo() {
    const n = bb.itemsCount, i = bb.currentIdx, [p, x] = $('look').querySelectorAll('.turn');
    $('pageNo').textContent = `${i + 1} / ${n}`;
    p.disabled = i === 0; x.disabled = i === n - 1;
  }
  // After a change, rewrite the open pages in place, staying on the same spread.
  function drawPages() {
    const b = byId(looking), d = $('look');
    if (!b) { d.close(); return; }
    const list = pages(b), items = [...d.querySelectorAll('.bb-item')], a = document.activeElement?.dataset || {};
    if (list.length !== items.length || bb.isAnimating) look(looking, bb.currentIdx);
    else {
      const at = [...d.querySelectorAll('.kin')].map(k => k.scrollLeft);
      items.forEach((it, i) => { it.firstElementChild.innerHTML = list[i]; });
      refit();
      d.querySelectorAll('.kin').forEach((k, i) => { k.scrollLeft = at[i] || 0; });
    }
    d.style.setProperty('--tint', Cover.tint(b));
    if (a.act) d.querySelector(`[data-act="${a.act}"]${a.id ? `[data-id="${a.id}"]` : ''}${a.k ? `[data-k="${a.k}"]` : ''}${a.v ? `[data-v="${a.v}"]` : ''}`)?.focus();
  }
  function turn(way) {
    if (bb.isAnimating || bb.currentIdx === (way === 'next' ? bb.itemsCount - 1 : 0)) return;
    const book = bb;
    book[way]();
    // BookBlock waits for a transitionend that never comes if the browser skipped the first frame.
    // Measure the page so the transition has a start, and finish the turn by hand if it still hangs.
    const page = [...book.el.querySelectorAll('.bb-page')][1];
    if (!page) return;
    getComputedStyle(page).transform;
    setTimeout(() => { if (book.isAnimating && page.isConnected) page.dispatchEvent(new Event('transitionend')); }, book.options.speed + 300);
  }
  $('look').addEventListener('keydown', e => { if (e.key === 'ArrowRight') turn('next'); if (e.key === 'ArrowLeft') turn('prev'); });

  // ---------- Add and edit ----------
  const form = $('form'), F = form.elements;
  let editing = null, pic = { cover: '', tint: '' };
  const AS = { own: { own: 'yes' }, buy: { own: 'no', buy: true }, read: { own: 'no', read: 'want' } };
  const FIELDS = ['title', 'author', 'translator', 'isbn', 'series', 'volume', 'edition', 'publisher', 'year', 'language', 'format', 'topic', 'place', 'lentTo', 'wantEdition', 'hall', 'stand', 'shop', 'price', 'notes', 'own', 'read', 'level', 'pages', 'started', 'at', 'finished'];
  const CHECKS = ['buy', 'top', 'original', 'newEdition', 'fresh', 'letgo'];

  function openForm(b, isNew) {
    editing = isNew ? null : b;
    b = Store.clean({ ...b, id: editing?.id });
    form.reset();
    FIELDS.forEach(k => { F[k].value = b[k]; });
    ['read', 'level'].forEach(k => F[k].forEach(r => { r.checked = r.value === b[k]; }));   // RadioNodeList can't select an empty value
    CHECKS.forEach(k => { F[k].checked = b[k]; });
    F.pages.value = Store.pages(b) || '';
    linksForm(b.links);
    pic = { cover: b.cover, tint: b.tint };
    asked++;                                              // drop answers still on their way for another book
    $('edit-h').textContent = isNew ? 'Add a book' : 'Edit book';
    $('del').hidden = isNew;
    $('found').innerHTML = '';
    $('moreFields').open = !isNew && ['translator', 'series', 'volume', 'edition', 'publisher', 'place', 'lentTo'].some(k => b[k]);
    for (const [id, k] of [['topics', 'topic'], ['places', 'place'], ['shops', 'shop']]) $(id).innerHTML = [...new Set(books.map(x => x[k]).filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('');
    sync();
    $('edit').showModal();
    if (isNew) F.title.focus();
  }
  // One row per store: a name if you want one, and the link. There is always an empty row to paste into.
  function linkRow(l = {}) {
    $('linkRows').insertAdjacentHTML('beforeend', `<div class="link-row"><input class="l-name" dir="auto" autocomplete="off" placeholder="Store name" aria-label="Store name" value="${esc(l.name)}">
      <input class="l-url" type="url" dir="ltr" autocomplete="off" placeholder="https://…" aria-label="Link to the book in that store" value="${esc(l.url)}"><button type="button" class="x" aria-label="Remove this link"></button></div>`);
  }
  function linksForm(list) { $('linkRows').textContent = ''; list.forEach(linkRow); if (!list.length) linkRow(); }
  const linkRows = () => [...$('linkRows').children].map(el => ({ el: el.querySelector('.l-url'), name: el.querySelector('.l-name').value, url: el.querySelector('.l-url').value }));
  $('linkAdd').onclick = () => { linkRow(); $('linkRows').lastElementChild.querySelector('.l-url').focus(); };
  $('linkRows').onclick = e => {
    const x = e.target.closest('.x');
    if (!x) return;
    x.parentElement.remove();
    if (!$('linkRows').children.length) linkRow();
    $('linkAdd').focus();
  };
  const draft = () => ({ links: linkRows().map(Store.link).filter(Boolean), ...Object.fromEntries(FIELDS.map(k => [k, F[k].value])), ...Object.fromEntries(CHECKS.map(k => [k, F[k].checked])), ...pic });
  function sync() {
    const d = draft();
    form.querySelectorAll('[data-when]').forEach(el => { el.hidden = !el.dataset.when.split(' ').includes(d.own); });
    const wants = d.own === 'yes' ? d.original || d.newEdition || d.fresh : d.buy || d.top;
    $('topRow').parentElement.hidden = d.own === 'yes' && !wants;
    $('wantEditionRow').hidden = $('buyAt').hidden = $('levelRow').hidden = $('linksRow').hidden = !wants;
    $('doneRow').hidden = d.read !== 'done';
    $('startRow').hidden = !['reading', 'done'].includes(d.read);
    $('atRow').hidden = d.read !== 'reading';
    $('noPic').hidden = !pic.cover;
    $('pic').innerHTML = Cover.html({ ...d, title: d.title || 'Title' });
    const twin = d.title.trim() || d.isbn.trim() ? books.filter(b => b.id !== editing?.id && Match.same(b, d)) : [];
    $('dupe').hidden = !twin.length;
    $('dupe').innerHTML = twin.slice(0, 3).map(b => `<p><b dir="auto">${name(b)}</b>${edition(b) ? ` (<bdi>${esc(edition(b))}</bdi>)` : ''}<br>${esc(status(b))}</p>`).join('');
    $('dupe').classList.toggle('own', twin.some(have));
    $('save').textContent = editing ? 'Save changes' : twin.length ? 'Add as another edition' : 'Add book';
  }
  form.addEventListener('input', e => { F.title.setCustomValidity(''); if (e.target.matches('.l-url')) e.target.setCustomValidity(''); sync(); });
  // "Want to buy" off means it can't be most wanted either.
  F.buy.addEventListener('change', () => { if (!F.buy.checked) F.top.checked = false; sync(); });
  F.top.addEventListener('change', () => { if (F.top.checked && F.own.value !== 'yes') F.buy.checked = true; sync(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!F.title.value.trim()) { F.title.setCustomValidity(I18N.t('Write the title first.')); F.title.reportValidity(); return; }
    const bad = $('linksRow').hidden ? null : linkRows().find(l => l.url.trim() && !Store.link(l));
    if (bad) { bad.el.setCustomValidity(I18N.t('That isn’t a web address. Copy it from the store’s page, like https://store.com/book')); bad.el.reportValidity(); return; }
    await save([{ ...(editing || { added: Date.now() }), ...draft() }], editing ? 'Changes saved' : 'Book added');
    $('edit').close();
    $('q').value = ''; $('answer').hidden = true;
  });
  $('del').onclick = async () => { const b = editing; $('edit').close(); if ($('look').open) $('look').close(); await save([], 'Book deleted', [b]); };
  async function setPic(get, fail) {
    const turnNo = asked;
    let p;
    try { p = await get(); } catch { if (turnNo === asked) fail(); }
    if (turnNo !== asked) return;
    if (p) pic = p;
    sync();
  }
  $('photo').onchange = e => { const f = e.target.files[0]; if (f) setPic(() => Cover.fromBlob(f), () => toast('That picture couldn’t be opened. Try a JPG or PNG.')); e.target.value = ''; };
  $('noPic').onclick = () => { pic = { cover: '', tint: '' }; sync(); };

  // Online lookup for the open form: the ISBN if there is one, else title and author.
  let results = [], asked = 0;
  $('lookup').onclick = async () => {
    const d = draft(), isbn = Match.isbn13(d.isbn) || Match.isbn13(d.title), turnNo = ++asked;
    if (!isbn && !d.title.trim()) { $('found').innerHTML = '<p class="hint">Type a title or an ISBN first.</p>'; return; }
    $('found').innerHTML = '<p class="hint">Looking…</p>';
    let html;
    try {
      let docs = await Lookup.find(isbn || `${d.title} ${d.author}`);
      if (!isbn && d.author.trim() && !docs.some(x => Match.same({ title: x.title }, { title: d.title }))) docs = await Lookup.find(d.title);   // the author may be filed in other letters
      if (turnNo !== asked) return;
      results = docs;
      html = docs.length ? `<ul class="found">${docs.map((x, i) => `<li><button type="button" data-n="${i}">${thumb(x)}<span><b dir="auto">${esc(x.title)}</b><span dir="auto">${esc(x.author)}${x.year ? ` · ${+x.year}` : ''}</span></span></button></li>`).join('')}</ul>`
        : '<p class="hint">Nothing found. Fill it in yourself and add a photo of the cover.</p>';
    } catch { html = '<p class="hint">Couldn’t reach the book catalogues. Check your connection and try again.</p>'; }
    if (turnNo === asked) $('found').innerHTML = html;
  };
  const thumb = x => x.covers?.length ? `<img src="${esc(x.covers[0])}" alt="" loading="lazy" onerror="this.className='nopic';this.removeAttribute('src')">` : '<span class="nopic"></span>';
  $('found').onclick = async e => {
    const x = results[e.target.closest('[data-n]')?.dataset.n];
    if (!x) return;
    const typed = F.title.value.trim(), isIsbn = Match.isbn13(typed);
    if (!Match.isbn13(F.isbn.value) && isIsbn) F.isbn.value = typed;
    // Never swap an Arabic title or author for its Latin-letter spelling.
    const keep = (mine, theirs) => Lookup.arabic(mine) && !Lookup.arabic(theirs);
    if (isIsbn || !keep(typed, x.title)) F.title.value = x.title;
    if (x.author && !keep(F.author.value || (isIsbn ? '' : typed), x.author)) F.author.value = x.author;
    F.year.value = F.year.value || x.year;
    F.publisher.value = F.publisher.value || x.publisher;
    if (F.publisher.value) $('moreFields').open = true;
    $('found').innerHTML = '';
    sync();
    if (x.covers.length) await setPic(() => Lookup.picture(x.covers), () => toast('That cover couldn’t be downloaded. You can add a photo instead.'));
  };

  // ---------- Covers in the background, one a second, only when the match is certain ----------
  const queue = [], tried = new Set(), hints = new Map();        // hints: cover links that came with an import
  let working = false;
  function wantCovers(ids) {
    queue.push(...ids.filter(id => !tried.has(id) && !queue.includes(id)));
    if (!working) return fetchCovers();
  }
  async function fetchCovers() {
    let found = 0, failed = 0;
    const missed = [];
    working = true;
    while (queue.length && failed < 3) {
      const id = queue.shift(), b = byId(id);
      $('covers').textContent = `Finding covers, ${queue.length + 1} to go`;
      if (!b || b.cover) continue;
      try {
        const got = (hints.has(id) && await Lookup.picture(hints.get(id)).catch(() => null)) || await Lookup.coverFor(b);
        failed = 0;
        tried.add(id);
        if (got && byId(id) && !byId(id).cover) { await save([{ ...byId(id), ...got }]); found++; }
      } catch { failed++; missed.push(id); }           // offline: give up after three in a row
      await new Promise(r => setTimeout(r, 1000));
    }
    const offline = failed >= 3 || (missed.length > 0 && !navigator.onLine);
    if (missed.length) localStorage.setItem('covers-owed', JSON.stringify([...new Set([...owed(), ...missed, ...queue])]));
    queue.length = 0;
    working = false;
    $('covers').textContent = 'Find missing covers';
    return { found, offline };
  }

  // ---------- Quick add: type, Enter, next book ----------
  const Q = $('quickForm').elements;
  let picks = [], sel = -1, added = [], webTimer, webTurn = 0, sureOf = '', spareIsbn = '';
  function openQuick(as) {
    if (as) $('quickForm').querySelector(`[name=as][value=${as}]`).checked = true;
    added = []; picks = []; spareIsbn = '';
    $('qTitle').value = '';
    $('places').innerHTML = [...new Set(books.map(x => x.place).filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('');
    say(''); drawPicks(); drawAdded();
    quickRows();
    $('quick').showModal();
    $('qTitle').focus();
  }
  function say(html, own) { $('qMsg').innerHTML = html; $('qMsg').hidden = !html; $('qMsg').classList.toggle('own', !!own); }
  const twinOf = p => { const all = books.filter(x => Match.same(x, p)); return all.find(have) || all[0]; };
  function drawPicks() {
    $('qList').innerHTML = picks.map((p, i) => {
      const mine = twinOf(p);
      return `<li role="option" id="qo${i}" data-n="${i}" aria-selected="${i === sel}">${p.covers?.length ? thumb(p) : ''}<span><b dir="auto">${esc(p.title)}</b><span dir="auto">${esc(p.author)}</span></span>${mine ? `<em>${have(mine) ? 'You have it' : 'Already listed'}</em>` : ''}</li>`;
    }).join('');
    $('qTitle').setAttribute('aria-expanded', picks.length > 0);
    sel >= 0 ? $('qTitle').setAttribute('aria-activedescendant', 'qo' + sel) : $('qTitle').removeAttribute('aria-activedescendant');
    $('qo' + sel)?.scrollIntoView({ block: 'nearest' });
  }
  function drawAdded() {
    $('qAdded').innerHTML = added.length ? `<h3>${count(added.length, 'book', 'books')} added</h3><ul class="added">${added.map(id => byId(id)).filter(Boolean).map(b =>
      `<li><span class="mini">${Cover.html(b)}</span><span><b dir="auto">${name(b)}</b><span dir="auto">${by(b)}</span></span><button type="button" class="link" data-undo="${b.id}" aria-label="Remove ${esc(b.title)}">Remove</button></li>`).join('')}</ul>` : '';
  }
  function quickRows() { $('qPlaceRow').hidden = Q.as.value !== 'own'; $('qLevelRow').hidden = Q.as.value !== 'buy'; }
  $('quickForm').addEventListener('change', quickRows);
  const quickLevel = () => Q.as.value === 'buy' ? Q.level.value : '';
  $('qTitle').oninput = () => {
    const text = $('qTitle').value.trim(), turnNo = ++webTurn;
    sel = -1; sureOf = ''; say('');
    clearTimeout(webTimer);
    picks = text.length < 2 || Match.isbn13(text) ? [] : Match.search(KNOWN, text).slice(0, 40).map(r => r.book);
    drawPicks();
    if (text.length < 4 || /^[\d\s-]+$/.test(text)) return;
    webTimer = setTimeout(async () => {
      let docs;
      try { docs = await Lookup.find(text); } catch { return; }        // offline: the built-in list still works
      if (turnNo !== webTurn) return;
      docs.filter(d => Lookup.arabic(text) === Lookup.arabic(d.title)).forEach(d => {
        const twin = picks.findIndex(p => Match.same(p, d));
        if (twin < 0) picks.push(d); else if (d.covers.length && !picks[twin].covers?.length) picks[twin] = { ...picks[twin], covers: d.covers, year: d.year };
      });
      drawPicks();
    }, 500);
  };
  $('qTitle').onkeydown = e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !picks.length) return;
    e.preventDefault();
    sel = e.key === 'ArrowDown' ? Math.min(picks.length - 1, sel + 1) : Math.max(-1, sel - 1);
    drawPicks();
  };
  // A bare title that the built-in list knows gets its proper spelling and author.
  function withAuthor(b) {
    if (b.author) return b;
    const k = KNOWN.filter(x => Match.norm(x.title) === Match.norm(b.title));
    return k.length === 1 ? { ...b, ...k[0] } : b;
  }
  async function quickAdd(p, anyway) {
    const b = { ...withAuthor({ title: p.title, author: p.author || '' }), isbn: p.isbn || spareIsbn, year: p.year || '' };
    const twin = twinOf(b);
    if (twin && !anyway) { say(`<b dir="auto">${name(twin)}</b><br>${esc(status(twin))}. Press Enter again to add it as another edition.`, have(twin)); return false; }
    const [made] = await save([{ ...b, ...AS[Q.as.value], place: Q.as.value === 'own' ? Q.place.value : '', level: quickLevel(), added: Date.now() }]);
    spareIsbn = '';
    added.unshift(made.id);
    say(''); drawAdded();
    (p.covers?.length ? Lookup.picture(p.covers).then(async got => { if (byId(made.id)) { tried.add(made.id); await save([{ ...byId(made.id), ...got }]); } }, () => wantCovers([made.id])) : Promise.resolve(wantCovers([made.id]))).then(drawAdded);
    return true;
  }
  $('quickForm').onsubmit = async e => {
    e.preventDefault();
    const text = $('qTitle').value.trim(), isbn = Match.isbn13(text);
    if (!text) return;
    webTurn++; clearTimeout(webTimer);
    if (isbn) {                                        // typed, or sent by a barcode scanner
      $('qTitle').value = '';
      say('Looking up that ISBN…');
      let d;
      try { [d] = await Lookup.find(isbn); } catch { /* same answer as not found */ }
      if (d) { if (!await quickAdd({ ...d, isbn })) { $('qTitle').value = isbn; if (sureOf === isbn) { await quickAdd({ ...d, isbn }, true); $('qTitle').value = ''; sureOf = ''; } else sureOf = isbn; } }
      else { spareIsbn = isbn; say('The online catalogues don’t know that ISBN. Type the title and it’ll be saved with the number.'); }
      return;
    }
    const p = sel >= 0 ? picks[sel] : Match.parseLine(text), key = p.title + '|' + p.author;
    if (await quickAdd(p, sureOf === key)) { $('qTitle').value = ''; picks = []; sel = -1; sureOf = ''; drawPicks(); } else sureOf = key;
    $('qTitle').focus();
  };
  // Clicking keeps the list open, so several books by one author go in with one click each.
  $('qList').onclick = async e => {
    const p = picks[e.target.closest('[data-n]')?.dataset.n];
    if (!p) return;
    const key = p.title + '|' + p.author;
    sureOf = await quickAdd(p, sureOf === key) ? '' : key;
    if (sureOf) $('qMsg').innerHTML = $('qMsg').innerHTML.replace('Press Enter again', 'Click it again');
    drawPicks();
    $('qTitle').focus();
  };
  $('qAdded').onclick = async e => {
    const id = e.target.dataset.undo;
    if (!id) return;
    added = added.filter(x => x !== id);
    if (byId(id)) await save([], '', [byId(id)]);
    drawAdded(); drawPicks();
    $('qTitle').focus();
  };
  $('qFull').onclick = () => {
    const b = { ...withAuthor(Match.parseLine($('qTitle').value)), ...AS[Q.as.value], place: Q.as.value === 'own' ? Q.place.value : '', level: quickLevel() };
    $('quick').close();
    openForm(b, true);
  };

  // ---------- Add a list ----------
  const bulk = $('bulkForm').elements;
  function bulkParse() {
    const add = [], skip = [];
    for (const line of bulk.list.value.split('\n')) {
      const b = withAuthor(Match.parseLine(line));
      if (!b.title) continue;
      (books.concat(add).some(x => Match.same(x, b)) ? skip : add).push(b);
    }
    return { add, skip };
  }
  $('bulkForm').oninput = () => {
    const { add, skip } = bulkParse();
    $('bulkGo').disabled = !add.length;
    $('bulkGo').textContent = add.length ? `Add ${count(add.length, 'book', 'books')}` : 'Add books';
    $('bulkNote').innerHTML = skip.length ? `<div class="dupe own"><p>Already saved here or repeated in the list, so skipped:</p><ul>${skip.map(b => `<li dir="auto">${esc(b.title)}</li>`).join('')}</ul></div>` : '';
  };
  $('bulkForm').onsubmit = async e => {
    e.preventDefault();
    const now = Date.now(), { add } = bulkParse();
    if (!add.length) return;
    const made = await save(add.map((b, i) => ({ ...b, ...AS[bulk.as.value], added: now - i })), `${count(add.length, 'book', 'books')} added`);
    $('bulk').close();
    wantCovers(made.map(b => b.id));
  };

  // ---------- Backup ----------
  function backup() {
    const a = document.createElement('a'), day = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'my-library', version: 1, saved: new Date().toISOString(), books }, null, 1)], { type: 'application/json' }));
    a.download = `maktabty-${day}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    localStorage.setItem('lastBackup', Date.now());
    render();
  }
  $('restoreFile').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    const text = await f.text();
    e.target.value = '';
    return openFile(text);
  };
  async function openFile(text) {
    const shelves = Import.goodreads(text);
    if (shelves) return openGoodreads(shelves);
    let data;
    try { data = JSON.parse(text); } catch { /* answered just below */ }
    if (data?.app === 'book-list') return bringIn(Import.bookList(data.lists));
    if (data?.app !== 'my-library' || !Array.isArray(data.books)) { toast('That isn’t a Maktabty backup, a Book List export or a Goodreads export.'); return; }
    // Merge: the newer version of each book wins, and nothing here is removed.
    const incoming = data.books.filter(b => b && b.title).map(Store.clean).filter(b => { const mine = byId(b.id); return !mine || b.updated > mine.updated; });
    if (incoming.length) await Store.put(incoming);
    await load();
    toast(incoming.length ? `${count(incoming.length, 'book', 'books')} restored` : 'Everything in that backup is already here');
  }

  // ---------- Import ----------
  async function bringIn(list) {
    const add = [];
    for (const b of list) if (!books.concat(add).some(x => Match.same(x, b))) add.push(b);
    const skipped = list.length - add.length, had = skipped ? `, ${skipped} already here` : '';
    if (!add.length) { toast(list.length ? 'Those books are all here already' : 'There are no books in that file'); return; }
    const now = Date.now();
    const made = await save(add.map(({ covers, ...b }, i) => ({ ...b, added: b.added || now - i })), `${count(add.length, 'book', 'books')} added${had}`);
    made.forEach((b, i) => { if (add[i].covers?.length) hints.set(b.id, add[i].covers); });
    wantCovers(made.map(b => b.id));
  }
  // Book List keeps its lists in this same browser when both apps are on one address.
  function bookListHere() {
    let lists;
    try { lists = JSON.parse(localStorage.getItem('bl-lists'))?.lists; } catch { /* not ours to fix */ }
    return lists ? Import.bookList(lists).filter(b => !books.some(x => Match.same(x, b))) : [];
  }

  let shelves = [];
  const SHELF = { read: 'Read', 'currently-reading': 'Currently reading', 'to-read': 'Want to read' };
  function openGoodreads(rows) {
    shelves = rows;
    const names = [...new Set(rows.map(r => r.shelf))];
    $('grShelves').innerHTML = names.map((s, i) => `<label class="gr-row"><span><b dir="auto">${esc(SHELF[s] || s)}</b> <span class="hint">${count(rows.filter(r => r.shelf === s).length, 'book', 'books')}</span></span>
      <select data-n="${i}" aria-label="${esc(SHELF[s] || s)}: do you have them?"><option value="">Choose…</option><option value="own">I have them</option><option value="buy">I want to buy them</option><option value="no">I don’t have them</option><option value="skip">Don’t import</option></select></label>`).join('');
    $('grForm').names = names;
    $('grForm').onchange();
    $('gr').showModal();
  }
  function grBooks() {
    const pick = Object.fromEntries([...$('grShelves').querySelectorAll('select')].map(s => [$('grForm').names[s.dataset.n], s.value]));
    const to = { own: { own: 'yes' }, buy: { own: 'no', buy: true }, no: { own: 'no' } };
    return { ready: Object.values(pick).every(Boolean), list: shelves.filter(r => to[pick[r.shelf]]).map(r => ({ ...r.book, ...(r.owned ? to.own : to[pick[r.shelf]]) })) };
  }
  $('grForm').onchange = () => {
    const { ready, list } = grBooks(), marked = shelves.filter(r => r.owned).length;
    $('grGo').disabled = !ready || !list.length;
    $('grGo').textContent = ready && list.length ? `Import ${count(list.length, 'book', 'books')}` : 'Import';
    $('grNote').textContent = marked ? `${count(marked, 'book is', 'books are')} marked as owned on Goodreads and will be added as books you have.` : '';
  };
  $('grForm').onsubmit = async e => { e.preventDefault(); const { list } = grBooks(); $('gr').close(); await bringIn(list); };

  // ---------- Shopping list: the fair hall by hall, then shop by shop ----------
  const amount = b => parseFloat(String(b.price).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[,٬]/g, '')) || 0;
  const egp = n => `EGP ${n.toLocaleString('en', { maximumFractionDigits: 2 })}`;
  const order = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
  function drawShopping() {
    const list = books.filter(b => is.buy(b) || needs(b).length), groups = new Map();
    for (const b of list) {
      const key = b.hall ? `1${b.hall}` : b.stand ? '2' : b.shop ? `3${b.shop}` : '4';
      if (!groups.has(key)) groups.set(key, { title: b.hall ? `Book fair, hall ${esc(b.hall)}` : b.stand ? 'Book fair, hall not set' : b.shop ? `<bdi>${esc(b.shop)}</bdi>` : 'No place set yet', books: [] });
      groups.get(key).books.push(b);
    }
    const sum = l => l.reduce((n, b) => n + amount(b), 0);
    $('shoppingList').innerHTML = !list.length ? '<p>Nothing to buy. Books you want, and copies that need replacing, show up here.</p>'
      : [...groups].sort(([a], [b]) => a[0] - b[0] || order(a.slice(1), b.slice(1))).map(([key, g]) => `<section class="sl"><h3>${g.title}<span class="hint">${count(g.books.length, 'book', 'books')}${sum(g.books) ? ` · ${egp(sum(g.books))}` : ''}</span></h3>
        <ul>${g.books.sort((a, b) => order(a.stand || '~', b.stand || '~') || rank(a) - rank(b) || b.top - a.top || order(a.title, b.title)).map(b => `<li>
          <button class="tick" data-act="${have(b) ? 'replaced' : 'got'}" data-id="${b.id}" aria-label="Bought: ${esc(b.title)}"></button>
          ${b.stand ? `<b class="stand"><bdi>${esc(b.stand)}</bdi></b>` : ''}<span class="mini">${Cover.html(b)}</span>
          <span class="sl-t"><b dir="auto"><button class="plain" data-act="edit" data-id="${b.id}">${name(b)}</button></b><span dir="auto">${[by(b), esc(b.wantEdition), key[0] < 3 && esc(b.shop), levelName(b), b.top && 'Most wanted'].filter(Boolean).join(' · ')}</span>${!have(b) && eds(b).some(have) ? '<span>You have another edition</span>' : ''}${have(b) ? `<span>Replaces yours: needs ${needs(b).join(' and ')}</span>` : ''}${b.links.length ? `<span class="acts">${links(b)}</span>` : ''}</span>
          ${b.price ? `<span class="sl-p">${amount(b) ? egp(amount(b)) : esc(b.price)}</span>` : ''}</li>`).join('')}</ul></section>`).join('');
    const total = sum(list), bare = list.filter(b => !amount(b)).length;
    $('shoppingSum').textContent = total ? `${egp(total)}${bare ? `, ${bare} without a price` : ''}` : '';
    $('print').hidden = !list.length;
  }
  $('print').onclick = () => print();

  // ---------- Clicks ----------
  const fromSearch = () => Match.isbn13($('q').value) ? { isbn: $('q').value.trim() } : { title: $('q').value.trim() };
  // A menu inside a section redraws that section only.
  function redraw(draw, box, el) {
    draw();
    dispatchEvent(new Event('drawn'));
    $(box).querySelector(`.chip[data-k="${el.dataset.k}"]`)?.focus({ preventScroll: true });
  }
  const ACT = {
    add: (b, el) => openForm({ ...AS[el.dataset.as || 'own'], ...('q' in el.dataset ? fromSearch() : {}) }, true),
    quick: (b, el) => openQuick(el.dataset.as),
    covers: async () => {
      if (working) return;
      const bare = books.filter(b => !b.cover).map(b => b.id);
      bare.forEach(id => tried.delete(id));
      if (!bare.length) return toast('Every book has a cover');
      toast(`Looking for ${count(bare.length, 'cover', 'covers')}. You can keep using the page.`);
      const { found, offline } = await wantCovers(bare);
      toast(offline ? 'Couldn’t reach the book catalogues. Try again when you’re online.' : found ? `${count(found, 'cover', 'covers')} found` : 'No more covers found. You can add your own photos.');
    },
    edit: b => openForm(b), look: (b, el) => look(b.id, 0, (el.closest('li, article, .rr-book') || el).querySelector('.cov')?.getBoundingClientRect()), pick,
    colours: () => { const on = document.documentElement.classList.toggle('true-colours'); localStorage.setItem('colours', on ? 'own' : 'print'); $('colours').setAttribute('aria-pressed', on); },
    got: b => change(b, { own: 'yes', buy: false, top: false, level: '', edition: b.edition || b.wantEdition, wantEdition: '', hall: '', stand: '' }, 'Moved to the books you have'),
    replaced: b => change(b, { original: false, newEdition: false, fresh: false, top: false, level: '', wantEdition: '', hall: '', stand: '' }, 'Marked as replaced'),
    gone: b => change(b, { own: 'gone', letgo: false, top: false, buy: false }, 'Marked as gone. Search will still remember it.'),
    lack: b => change(b, { own: 'no' }, 'Marked as not yours. Search will still remember it.'),
    sort: openSort, mark,
    keep: b => change(b, { letgo: false }, 'Keeping it'),
    eds: b => $('look').open && looking === b.id ? turn('next') : look(b.id, 1),
    enough: b => {
      const all = [b, ...eds(b)], mine = all.filter(have), off = all.filter(is.buy);
      if (enough(b)) return save(mine.map(x => ({ ...x, enough: false })), 'Open to other editions again');
      return save([...mine.map(x => ({ ...x, enough: true, newEdition: false })), ...off.map(x => ({ ...x, buy: false, top: false }))], off.length ? `One is enough. ${count(off.length, 'edition', 'editions')} taken off your buy list` : 'One edition is enough');
    },
    only: b => { const off = eds(b).filter(is.buy); return save(off.map(x => ({ ...x, buy: false, top: false })), `Only this edition. ${count(off.length, 'other', 'others')} taken off your buy list`); },
    edwant: b => change(b, is.buy(b) ? { buy: false, top: false } : { own: 'no', buy: true }, is.buy(b) ? 'Edition taken off your buy list' : 'Edition added to your buy list'),
    another: b => {
      const { title, author, series, volume, translator, language, topic } = b;
      openForm({ title, author, series, volume, translator, language, topic, own: 'no', buy: true }, true);
      F.wantEdition.focus();
    },
    level: (b, el) => change(b, { level: b.level === el.dataset.v ? '' : el.dataset.v }),
    links: b => { openForm(b); $('linksRow').scrollIntoView({ block: 'center' }); ([...$('linkRows').querySelectorAll('.l-url')].find(i => !i.value) || $('linkAdd')).focus(); },
    buytab: (b, el) => { buyFilter = el.dataset.k; buyAll = false; redraw(drawBuy, 'b-buy', el); },
    buyall: () => { const at = $('b-buy').querySelectorAll('.ab').length; buyAll = true; drawBuy(); dispatchEvent(new Event('drawn')); $('b-buy').querySelectorAll('.ab')[at]?.querySelector('.plain').focus({ preventScroll: true }); },
    top: b => change(b, { top: !b.top }, b.top ? 'Off the most wanted shelf' : 'On the most wanted shelf'),
    start: b => change(b, { read: 'reading' }, 'Marked as reading'),
    finish: b => change(b, { read: 'done' }, 'Marked as finished'),
    tog: (b, el) => change(b, { [el.dataset.k]: !b[el.dataset.k], ...(el.dataset.k === 'buy' && b.buy ? { top: false } : {}) }),
    reading: (b, el) => change(b, { read: b.read === el.dataset.v ? '' : el.dataset.v }),
    lib: (b, el) => { libFilter = el.dataset.k; libAll = false; redraw(drawLibrary, 'chips', el); },
    readall: () => { const at = $('b-read').querySelectorAll('.mg').length; readAll = true; drawRead(); dispatchEvent(new Event('drawn')); $('b-read').querySelectorAll('.mg')[at]?.querySelector('.plain').focus({ preventScroll: true }); },
    liball: () => { const at = $('b-library').querySelectorAll('.rr-book').length; libAll = true; drawLibrary(); dispatchEvent(new Event('drawn')); $('b-library').querySelectorAll('.rr-book')[at]?.focus({ preventScroll: true }); },
    fixtab: (b, el) => { fixFilter = el.dataset.k; redraw(drawFix, 'fixTabs', el); },
    bulk: () => { $('bulkForm').reset(); $('bulkForm').oninput(); $('bulk').showModal(); },
    samples: () => save(SAMPLES.map((b, i) => ({ ...b, sample: true, added: Date.now() - i })), 'Sample books added. Remove them from More.'),
    'clear-samples': () => save([], 'Sample books removed', books.filter(b => b.sample)),
    reports: () => Reports.open(),
    results: () => { $('answer').hidden = true; Results.open($('q').value.trim()); },
    shopping: () => { drawShopping(); $('shopping').showModal(); },
    fromBookList: () => bringIn(bookListHere()),
    backup, restore: () => $('restoreFile').click(),
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act], [data-close], [data-turn]');
    if (!el) return;
    if ('close' in el.dataset) return el.closest('dialog') === $('look') ? fold() : el.closest('dialog').close();
    if (el.dataset.turn) return turn(el.dataset.turn);
    if (el.closest('#menu')) $('menu').hidePopover();
    const b = el.dataset.id && byId(el.dataset.id);
    if (el.dataset.id && !b) return;
    ACT[el.dataset.act](b, el);
  });
  document.addEventListener('change', async e => {
    const m = e.target.closest('[data-move]'), it = m && byId(m.dataset.id);
    if (it && MOVE[m.value]) {
      const [patch, message] = MOVE[m.value](it), open = $('look').open;
      await change(it, patch, message);
      if (open) $('look').querySelector('[data-move]')?.focus({ preventScroll: true });
      return;
    }
    const pg = e.target.closest('[data-at]'), r = pg && byId(pg.dataset.id);
    if (r) {
      const n = Math.max(0, Math.min(99999, Math.round(+pg.value) || 0)), P = Store.pages(r), home = pg.closest('section, dialog')?.id;
      await change(r, P && n >= P ? { at: String(n), read: 'done' } : { at: String(n) }, P && n >= P ? 'Finished it. Well done' : `Page ${n} saved`);
      document.querySelector(`#${home} [data-at][data-id="${r.id}"]`)?.focus({ preventScroll: true });
      return;
    }
    const s = e.target.closest('[data-level]'), b = s && byId(s.dataset.id), home = s?.closest('section')?.id;
    if (!b) return;
    await change(b, { level: s.value }, s.value ? `Marked “${levelName({ level: s.value })}”` : 'Level cleared');
    document.querySelector(`#${home} select[data-id="${b.id}"]`)?.focus({ preventScroll: true });
  });
  // The 3D books in a long list are only built near the screen, which keeps scrolling smooth.
  const near = new IntersectionObserver(all => all.forEach(x => x.target.classList.toggle('far', !x.isIntersecting)), { rootMargin: '500px 0px' });
  addEventListener('drawn', () => { near.disconnect(); document.querySelectorAll('.ab').forEach(el => near.observe(el)); });
  $('sort').onchange = e => { localStorage.setItem('sort', e.target.value); drawLibrary(); };
  $('series').onchange = e => { libSeries = e.target.value; libAll = false; drawLibrary(); };
  $('lang').onchange = e => { libLang = e.target.value; libAll = false; drawLibrary(); };
  if (SORT[localStorage.getItem('sort')]) $('sort').value = localStorage.getItem('sort');

  // Books on the shelf lean toward the pointer.
  $('b-library').addEventListener('pointermove', e => {
    const b = e.target.closest('.rr-book');
    if (!b || e.pointerType === 'touch') return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  new ResizeObserver(() => { if (rowSize && perRow() !== rowSize) drawLibrary(); }).observe($('b-library'));

  // Highlight the section on screen.
  let here = 'wanted';
  function spy() { $('tabs').querySelectorAll('a').forEach(a => a.dataset.k === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const on = $('tabs').querySelector('[aria-current]');
    const ind = $('tabs').querySelector('.tab-ind');
    if (on && ind) { ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`; }
    // From the middles on screen, so it works right to left as well.
    if (on) { const t = $('tabs').getBoundingClientRect(), r = on.getBoundingClientRect(); $('tabs').scrollLeft += r.left + r.width / 2 - (t.left + t.width / 2); }
  }
  // A short last section can't reach the middle of the screen, so the end of the page counts as it.
  addEventListener('scroll', () => { if (here !== 'go' && scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) { here = 'go'; spy(); } }, { passive: true });
  const seen = new IntersectionObserver(es => { es.forEach(x => { if (x.isIntersecting) here = x.target.id; }); spy(); }, { rootMargin: '-35% 0px -60% 0px' });
  SECTIONS.forEach(([k]) => seen.observe($(k)));

  if (localStorage.getItem('colours') !== 'print') { document.documentElement.classList.add('true-colours'); $('colours').setAttribute('aria-pressed', true); }
  document.fonts?.ready.then(spy);
  document.fonts?.addEventListener?.('loadingdone', spy);
  addEventListener('resize', spy);

  Store.onChange(load);
  navigator.storage?.persist?.();
  // For js/pwa.js: installing, offline, and things sent to the app.
  window.App = { books: () => books, have, bi, AR, LEVELS, look, is, needs, status, edition, name, judge, eds, toast, openForm, openFile, today, days, act: k => ACT[k](null, document.body) };
  // Covers asked for without a connection are looked up when it is back.
  const owed = () => { try { return JSON.parse(localStorage.getItem('covers-owed')) || []; } catch { return []; } };
  function payCovers() {
    const ids = owed().filter(id => byId(id) && !byId(id).cover);
    localStorage.removeItem('covers-owed');
    if (ids.length) wantCovers(ids);
  }
  addEventListener('online', payCovers);
  // The owner's books (js/mybooks.js) go in once per browser, batch by batch, skipping any already there.
  async function ownBooks() {
    if (!window.MY_BOOKS) return;
    const had = +localStorage.getItem('my-books') || 0, last = Math.max(...MY_BOOKS.map(b => b.batch || 1));
    if (had >= last) return;
    const ids = new Set(books.map(b => b.id)), now = Date.now(), mine = books.filter(b => have(b) && !b.sample);
    // A second copy (kept, or kept to let go) goes in even beside the one already owned.
    const add = MY_BOOKS.filter(b => (b.batch || 1) > had && !ids.has(b.id) && (b.letgo || b.copy || !mine.some(x => Match.same(x, b))))
      .sort((a, b) => (b.batch || 1) - (a.batch || 1)).map((b, i) => Store.clean({ ...b, added: now - i }));
    // One already listed to buy or not marked yet becomes owned in place, keeping its notes. A wish for another edition stays.
    const words = b => Match.tokens(b.translator), other = (x, b) => x.wantEdition || (words(x).length && words(b).length && !words(x).some(w => words(b).includes(w)));
    const taken = new Set(), put = add.map(b => {
      // A spare to let go never takes over a listing: that one is for the copy I keep.
      const x = !(b.copy && b.letgo) && books.find(x => !have(x) && !x.sample && x.own !== 'gone' && !taken.has(x.id) && Match.same(x, b) && !other(x, b));
      if (!x) return b;
      taken.add(x.id);
      return Store.clean({ ...x, ...b, id: x.id, notes: x.notes, links: x.links, read: b.read || x.read, buy: false, top: false, level: '' });
    });
    if (put.length) { await Store.put(put); await read(); }
    localStorage.setItem('my-books', last);
  }
  // The same for the books to buy (js/tobuy.js), unless they are already on some list.
  async function booksToBuy() {
    if (!window.TO_BUY) return;
    const had = +localStorage.getItem('my-tobuy') || 0, last = Math.max(...TO_BUY.map(b => b.batch || 1));
    if (had >= last) return;
    const now = Date.now(), spare = new Set((window.MY_BOOKS || []).filter(b => b.copy && b.letgo).map(b => b.id)), mine = books.filter(b => !spare.has(b.id));   // a spare to let go doesn’t stand in for the copy I keep
    // A wish for another edition of a book I have goes in beside it.
    const add = TO_BUY.filter(b => (b.batch || 1) > had && !mine.some(x => x.id === b.id || (Match.same(x, b) && !(b.wantEdition && have(x)))))
      .map((b, i) => Store.clean({ ...b, added: now - i }));
    if (add.length) { await Store.put(add); await read(); }
    localStorage.setItem('my-tobuy', last);
  }
  // And every other book of the Ahmed Khaled Tawfik project (js/aktbooks.js), not marked yet.
  async function aktBooks() {
    if (!window.AKT_BOOKS || localStorage.getItem('my-akt') === '1') return;
    const now = Date.now(), copies = new Set((window.MY_BOOKS || []).filter(b => b.copy).map(b => b.id)), mine = books.filter(b => !copies.has(b.id));   // a second edition doesn't stand in for the first
    const add = AKT_BOOKS.filter(b => !mine.some(x => x.id === b.id || Match.same(x, b))).map((b, i) => Store.clean({ ...b, added: now - i }));
    if (add.length) { await Store.put(add); await read(); }
    localStorage.setItem('my-akt', '1');
  }
  // The dummy books that used to load by themselves are cleared once. Ones added later by hand stay until removed from More.
  // And the changes since (MY_READ in js/mybooks.js): read, or now owned. Deleted books stay deleted.
  async function readBooks() {
    if (!window.MY_READ) return;
    const had = +localStorage.getItem('my-read') || 0, last = Math.max(...MY_READ.map(r => r[0]));
    if (had >= last) return;
    const now = Date.now(), changed = new Map(), gone = new Set();
    // A book from js/mybooks.js that was already listed (to buy, not marked yet) kept that listing's id,
    // but took its cover from js/mybooks.js: found by that cover then.
    const find = id => books.find(x => x.id === id) || books.find(x => x.cover === `assets/covers/${id}.webp`);
    for (const [, ids, all = { read: 'done' }, fill] of MY_READ.filter(r => r[0] > had)) for (const id of ids) {
      const x = find(id), b = x && (changed.get(x.id) || x);
      // 'fill' only fills what's empty: a cover the book already has (found or added by hand) stays.
      const patch = fill === 'fill' && all && b ? Object.fromEntries(Object.entries(all).filter(([k]) => !b[k] && !(k === 'tint' && b.cover))) : all;
      // null takes a listing off, unless it was bought by then; 'delete' takes it off anyway (a book listed by mistake).
      if (patch === null || patch === 'delete') { if (b && (patch === 'delete' || !have(b))) { gone.add(b.id); changed.delete(b.id); } continue; }
      if (b && !gone.has(b.id) && Object.keys(patch).some(k => b[k] !== patch[k])) changed.set(b.id, { ...b, ...patch });
    }
    const put = [...changed.values()].map(b => Store.clean({ ...b, updated: now }));
    if (put.length) await Store.put(put);
    if (gone.size) await Store.remove([...gone]);
    if (put.length || gone.size) await read();
    localStorage.setItem('my-read', last);
  }
  async function start() {
    await read();
    if (localStorage.getItem('samples-shown') !== 'removed') {
      const old = books.filter(b => b.sample).map(b => b.id);
      if (old.length) { await Store.remove(old); await read(); }
      localStorage.setItem('samples-shown', 'removed');
    }
    await ownBooks();
    await booksToBuy();
    await aktBooks();
    await readBooks();
    render();
    if (navigator.onLine) payCovers();
  }
  start().catch(e => {
    console.error(e);
    $('e-wanted').innerHTML = '<p class="big">This browser isn’t letting the page store anything, so books can’t be saved. Leave private browsing, or open it in another browser.</p>';
    $('wanted').classList.add('is-empty');
  });
})();
