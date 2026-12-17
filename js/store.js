// Books live in this browser's IndexedDB. Backups are plain JSON files.
(function () {
  const TEXT = ['title', 'author', 'translator', 'series', 'volume', 'edition', 'publisher', 'year', 'isbn', 'language', 'topic', 'place',
    'lentTo', 'wantEdition', 'hall', 'stand', 'shop', 'price', 'notes', 'tint', 'pages', 'finished', 'started', 'at'];
  const PICK = {
    own: ['yes', 'no', 'gone', 'ask'],           // ask: not marked yet
    read: ['', 'want', 'reading', 'done'],
    level: ['', 'now', 'must', 'soon', 'maybe'],
    format: ['', 'Hardcover', 'Paperback', 'E-book', 'Audiobook'],
    language: ['', 'Arabic', 'English', 'Mixed'],   // Mixed: both in one book
  };
  // Older lists wrote the language in either language.
  const tongue = v => { v = String(v ?? '').trim(); return /عرب|arab/i.test(v) ? 'Arabic' : /engl|إنجل|انجل/i.test(v) ? 'English' : /mix|مختلط|ثنائي|عربي.*إنجل|both/i.test(v) ? 'Mixed' : ''; };
  const DAY = /^\d{4}-\d\d-\d\d$/;
  const BOOL = ['buy', 'top', 'original', 'newEdition', 'fresh', 'letgo', 'enough', 'sample'];
  const COVER = /^(data:image\/(webp|jpeg|png);base64,[\w+/=]+|https:\/\/covers\.openlibrary\.org\/[\w./-]+|assets\/covers\/[\w-]+\.webp)$/;

  // A store link: web addresses only, so a backup file can't slip in anything that runs.
  function link(raw) {
    let text = String(raw?.url ?? '').trim();
    if (!text) return null;
    if (!/^[a-z][a-z\d+.-]*:/i.test(text) || /^[^/:]+\.[^/:]+:\d/.test(text)) text = 'https://' + text;
    try {
      const u = new URL(text);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.') || text.length > 2000) return null;
      return { name: String(raw.name ?? '').trim().slice(0, 80), url: u.href };
    } catch { return null; }
  }

  // Only known fields, in known shapes: backup files are checked through here too.
  function clean(raw) {
    const b = {};
    b.id = typeof raw.id === 'string' && /^[\w-]{6,64}$/.test(raw.id) ? raw.id : crypto.randomUUID?.() || 'b' + Date.now() + Math.random().toString(36).slice(2);
    for (const k of TEXT) b[k] = raw[k] == null ? '' : String(raw[k]).trim().slice(0, 5000);
    for (const k in PICK) b[k] = PICK[k].includes(raw[k]) ? raw[k] : PICK[k][0];
    b.language = PICK.language.includes(raw.language) ? raw.language : tongue(raw.language);
    for (const k of BOOL) b[k] = raw[k] === true;
    b.links = (Array.isArray(raw.links) ? raw.links : []).map(link).filter(Boolean).slice(0, 20);
    b.tint = /^#[0-9a-f]{6}$/.test(b.tint) ? b.tint : '';
    b.pages = /^[1-9]\d{0,4}$/.test(b.pages) ? b.pages : '';
    b.finished = b.read === 'done' && DAY.test(b.finished) ? b.finished : '';      // the day it was finished
    // Reading progress: the day it was started, the page reached, and each day's page, oldest first.
    b.started = b.read && b.read !== 'want' && DAY.test(b.started) ? b.started : '';
    b.at = b.read === 'reading' && /^\d{1,5}$/.test(b.at) && +b.at ? String(+b.at) : '';
    b.log = (Array.isArray(raw.log) ? raw.log : []).filter(e => Array.isArray(e) && DAY.test(e[0]) && Number.isInteger(e[1]) && e[1] >= 0 && e[1] < 1e5)
      .map(e => [e[0], e[1]]).filter((e, i, l) => !i || e[0] >= l[i - 1][0]).slice(-500);      // already in order: kept as written
    b.cover = COVER.test(raw.cover) ? raw.cover : '';
    b.added = Number(raw.added) || Date.now();
    b.updated = Number(raw.updated) || Date.now();
    if (b.own === 'ask' && (b.buy || b.top)) b.own = 'no';
    // A book can't be both here and gone: drop whatever doesn't apply.
    if (b.own === 'yes') b.buy = false;
    else { b.original = b.newEdition = b.fresh = b.letgo = b.enough = false; b.lentTo = ''; }
    if (b.top && b.own !== 'yes') b.buy = true;
    if (b.top && b.own === 'yes' && !(b.original || b.newEdition || b.fresh)) b.top = false;
    return b;
  }

  let db;
  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open('my-library', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('books', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const run = (mode, fn) => new Promise((ok, no) => {
    const tx = db.transaction('books', mode);
    const req = fn(tx.objectStore('books'));
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
  // Other open tabs reload their list after a change here.
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('my-library') : null;
  const tell = r => { channel?.postMessage('changed'); return r; };

  window.Store = {
    clean, link,
    // How long a book is: the number typed in for it, or the one that comes with the page (js/pages.js). 0 = not known.
    pages: b => +b.pages || window.PAGES?.[b.id] || 0,
    // Its language: the one chosen, or else the script of the title (both scripts: mixed).
    language: b => b.language || (/\p{Script=Arabic}/u.test(b.title) ? (/[a-z]{3}/i.test(b.title) ? 'Mixed' : 'Arabic') : 'English'),
    // Pages read on each day, from the progress log: what each entry adds to the one before it.
    daily(b) { const out = []; for (let i = 1; i < b.log.length; i++) { const n = b.log[i][1] - b.log[i - 1][1]; if (n > 0) out.push([b.log[i][0], n]); } return out; },
    async all() {
      db = db || await open();
      return run('readonly', s => s.getAll());
    },
    put: books => run('readwrite', s => { books.forEach(b => s.put(b)); }).then(tell),
    remove: ids => run('readwrite', s => { ids.forEach(id => s.delete(id)); }).then(tell),
    onChange: fn => channel?.addEventListener('message', fn),
  };
})();
