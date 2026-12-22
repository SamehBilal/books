// The installed app: saving everything for offline, the install window, and opening files, links and shortcuts sent to it.
(function () {
  const $ = id => document.getElementById(id), { toast, openForm, openFile, act } = window.App;
  const installed = () => matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches || navigator.standalone === true;
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  // Off on localhost so edits show at once; ?sw turns it on there.
  const able = 'serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'));

  // ---------- Every cover, font and picture, saved ahead of time ----------
  const ART = 'my-library-art-1';            // the same name as in sw.js
  let state = able ? 'wait' : 'none', done = 0, all = 0;
  async function saveAll(asked) {
    if (state === 'busy' || !able) return;
    const list = (await (await fetch('assets/offline.json')).json()).map(f => new URL(f, document.baseURI).pathname);
    const art = await caches.open(ART), kept = new Set((await art.keys()).map(r => new URL(r.url).pathname));
    const left = list.filter(f => !kept.has(f));
    all = list.length; done = all - left.length;
    if (!left.length) state = 'ready';
    else if (navigator.connection?.saveData && !asked) state = 'ask';       // the phone is set to save data
    else {
      state = 'busy'; show();
      let failed = 0;
      // The header tells sw.js to leave the saving to this page.
      const worker = async () => {
        while (left.length && failed < 5) {
          const f = left.shift();
          try {
            const r = await fetch(f, { headers: { 'x-keep': '1' }, priority: 'low' });
            if (r.status !== 200) throw new Error(r.status);
            await art.put(f, r); done++; failed = 0;
          } catch { failed++; }
          show();
        }
      };
      await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
      state = done === all ? 'ready' : 'part';
    }
    // Covers that were replaced by better ones don't need to stay.
    const want = new Set(list);
    if (state === 'ready') for (const f of kept) if (f.includes('/assets/covers/') && !want.has(f)) await art.delete(f);
    show();
  }
  // One tab at a time.
  const save = asked => (navigator.locks ? navigator.locks.request('my-library-save', { ifAvailable: true }, l => l && saveAll(asked)) : saveAll(asked)).catch(() => { state = 'part'; show(); });

  function show() {
    $('appMenu').textContent = installed() ? 'App and offline' : 'Install the app';
    document.querySelectorAll('[data-install]').forEach(b => { b.hidden = installed(); });
    if (!$('appBox').open) return;
    const here = installed();
    $('app-h').textContent = here ? 'Maktabty app' : 'Install Maktabty';
    $('appShots').hidden = here;
    $('appGo').hidden = here || !offer;
    $('appHow').hidden = here || !!offer;
    $('appBar').max = all || 1; $('appBar').value = done; $('appBar').hidden = state !== 'busy';
    $('appSave').hidden = !['ask', 'part'].includes(state);
    $('appState').textContent = { none: 'Offline saving works on the published site.', wait: 'Getting ready to save your library for offline…', ask: 'Your phone is set to save data, so the covers haven’t been downloaded yet (about 65 MB).',
      busy: `Saving for offline: ${done} of ${all}`, part: `${done} of ${all} pictures saved. The rest download when you’re online.`, ready: 'Saved on this device. Everything opens without internet.' }[state];
  }

  // ---------- Install ----------
  let offer = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; show(); });
  addEventListener('appinstalled', () => { offer = null; $('appBox').close(); toast('Maktabty is installed. Open it from your home screen or apps.'); });
  function open() {
    $('appHow').innerHTML = apple
      ? '<li>Tap <b>Share</b> in the browser.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>The app on iPhone and iPad keeps its own list. If you changed anything here, save a backup first and restore it in the app.</li>'
      : '<li>Open the browser’s menu.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li>';
    if (!$('appShots').childElementCount && !installed()) $('appShots').innerHTML = [['shelf-2', 'Most wanted shelf'], ['library-2', 'All your books'], ['book-3', 'An opened book'], ['search-2', 'Search'], ['buy-2', 'Books to buy']]
      .map(([f, t]) => `<figure><img src="assets/screenshots/phone-${f}.jpg" width="1080" height="1920" alt=""><figcaption>${t}</figcaption></figure>`).join('');
    $('appBox').showModal();
    show();
  }
  $('appMenu').onclick = () => { $('menu').hidePopover(); open(); };
  document.querySelectorAll('[data-install]').forEach(b => { b.onclick = open; });
  $('appGo').onclick = async () => { const o = offer; offer = null; await o.prompt(); await o.userChoice; show(); };   // an offer works once
  $('appSave').onclick = () => save(true);
  show();

  // ---------- Opened from a shortcut, a shared link or a backup file ----------
  function go(href) {
    const p = new URL(href).searchParams, words = [p.get('title'), p.get('text')].filter(Boolean).join(' '), url = p.get('url') || words.match(/https?:\/\/\S+/)?.[0];
    const shared = ['title', 'text', 'url'].some(k => p.get(k));
    if (p.has('do') || shared) history.replaceState(null, '', location.pathname + (p.has('sw') ? '?sw' : '') + location.hash);
    if (document.querySelector('dialog[open]')) return;                 // don't cover a form that is being filled in
    if (shared) {
      const title = (p.get('title') || p.get('text') || '').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
      return openForm({ title, own: 'no', buy: true, links: url ? [{ name: '', url }] : [] }, true);
    }
    const what = p.get('do');
    if (what === 'search') $('q').focus(); else if (what === 'quick' || what === 'shopping' || what === 'reports') act(what);
  }
  const first = location.href;
  let fresh = true;
  addEventListener('drawn', () => {
    go(first);
    window.launchQueue?.setConsumer(async l => {
      if (l.files?.length) return openFile(await (await l.files[0].getFile()).text());
      if (l.targetURL && !(fresh && l.targetURL === first)) go(l.targetURL);
      fresh = false;
    });
  }, { once: true });

  // ---------- The saved copy of the page ----------
  if (able) {
    const sw = navigator.serviceWorker, had = !!sw.controller;
    // A saved copy opens at once; when a newer one has arrived, say so.
    sw.addEventListener('controllerchange', () => { if (had) toast('A newer version of this page is ready.', () => location.reload(), 'Refresh'); });
    const start = () => setTimeout(() => sw.register('sw.js').then(reg => {
      let asked = Date.now();
      // An installed app can stay open for days, so it looks for a newer version when it is shown again.
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 36e5) { asked = Date.now(); reg.update().catch(() => {}); } });
      return sw.ready;
    }).then(() => save()).catch(() => {}), 1500);
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
    addEventListener('online', () => { if (state === 'part') save(); });
  }
  let told = false;
  addEventListener('offline', () => { if (!told) toast('You’re offline. Your books, search and changes all still work.'); told = true; });
})();
