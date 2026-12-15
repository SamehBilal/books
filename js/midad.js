// Movement and switches for the Midad look. The looks themselves are in css/midad.css.
(function () {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const PARTS = ['load', 'font', 'menu', 'pop', 'move'], on = p => root.classList.contains('m-' + p);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), SMOOTH = 'cubic-bezier(.22,1,.36,1)';
  const moving = () => on('move') && !calm.matches;

  // Opening logo: in, a short hold, out, then the page.
  let playing = false;
  function play() {
    if (playing) return;
    const s = $('splash'), later = (ms, f) => setTimeout(f, ms);
    playing = true;
    s.className = 'splash';
    const end = () => { s.classList.add('done'); later(200, () => { s.classList.add('gone'); playing = false; }); };
    // With animations turned off on the device, the logo just shows for a moment.
    if (calm.matches) { s.classList.add('still'); return later(700, end); }
    // Timers, not frames: a page opened in the background draws none, and would stay covered.
    later(40, () => s.classList.add('playing'));
    later(720, () => s.classList.replace('playing', 'leaving'));
    later(890, end);
  }

  // Cards rise in a wave the first time each one comes on screen.
  const CARDS = '.ab, .rr-book, .mg, .fx-book', met = new Set();
  const key = el => el.closest('section').id + '|' + (el.dataset.id || el.querySelector('[data-id]')?.dataset.id || [...el.parentNode.children].indexOf(el));
  const eye = new IntersectionObserver(es => {
    es.filter(e => e.isIntersecting).forEach((e, i) => {
      eye.unobserve(e.target);
      const k = key(e.target);
      if (met.has(k)) return;
      met.add(k);
      if (moving()) e.target.animate([{ opacity: 0, transform: 'translateY(10px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 210, delay: Math.min(i, 20) * 18, easing: SMOOTH, fill: 'backwards' });
    });
  });

  let opened = false;
  addEventListener('drawn', () => {
    eye.disconnect();
    document.querySelectorAll(CARDS).forEach(el => eye.observe(el));
    if (!opened) { opened = true; if (on('load')) play(); }
  });
  // If the books can't be loaded, the page still has to say so.
  setTimeout(() => { if (!opened && on('load')) { opened = true; play(); } }, 4000);

  // Going to a section: jump there and slide it in from its side, with a line sweeping across the top.
  $('tabs').addEventListener('click', e => {
    const a = e.target.closest('a'), all = [...$('tabs').querySelectorAll('a')];
    if (!a || !moving() || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const from = all.findIndex(x => x.hasAttribute('aria-current')), to = all.indexOf(a);
    $(a.dataset.k).scrollIntoView({ behavior: 'instant' });
    $('sweep').animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(.75)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 0 }], { duration: 380, easing: SMOOTH });
    if (from !== to) $(a.dataset.k).animate([{ opacity: .32, transform: `translateX(${to > from ? 18 : -18}px)` }, { opacity: 1, transform: 'none' }], { duration: 210, easing: SMOOTH });
  });

  // The switches, in More.
  const boxes = [...$('midadParts').querySelectorAll('input')];
  const show = () => boxes.forEach(b => { b.checked = on(b.value); });
  function set(p, yes) {
    root.classList.toggle('m-' + p, yes);
    try { localStorage.setItem('midad-off', PARTS.filter(x => !on(x)).join(' ')); } catch { /* lasts until the page closes */ }
    show();
    dispatchEvent(new Event('resize'));   // the tabs and the shelf measure themselves again
  }
  if (!on('load')) $('splash').classList.add('gone');
  $('tryMidad').onclick = () => { $('menu').hidePopover(); show(); $('midad').showModal(); };
  $('midadParts').onchange = e => set(e.target.value, e.target.checked);
  $('midadAll').onclick = () => PARTS.forEach(p => set(p, true));
  $('midadNone').onclick = () => PARTS.forEach(p => set(p, false));
  $('midadPlay').onclick = () => { $('midad').close(); if (!on('load')) set('load', true); setTimeout(play, 200); };
})();
