// The 3D shelf of most wanted books. Motion and geometry from "3D Book Shelf" by Sumit
// (templates/pens/3d-book-shelf.html), reworked: any number of books, no endless repeat
// (a book must never look like two copies), lives in the page instead of owning the window,
// and only animates while something is moving.
(function () {
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const smooth = x => x * x * (3 - 2 * x);

  window.Shelf3D = function (root, { onOpen, caption }) {
    const shelf = root.querySelector('.s3-shelf'), stage = root.querySelector('.s3-stage');
    const prev = root.querySelector('.s3-arrow.prev'), next = root.querySelector('.s3-arrow.next');
    const openBtn = root.querySelector('.s3-open');
    const lines = [...root.querySelectorAll('.s3-line')];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let books = [], tapes = [], s = 0, T = 0, active = -1, hover = -1, tiltX = 0, tiltY = 0, mx = null, my = 0;
    let W = 0, H = 0, ws = 0, d = 0, gap = 0, raf = 0, last = 0, drag = null, moved = false;

    const clamp = v => Math.max(0, Math.min(books.length - 1, v));
    const go = v => { T = clamp(Math.round(v)); kick(); };

    function measure() {
      W = shelf.clientWidth; H = shelf.clientHeight - 80;
      ws = H * .1726; d = H * .66; gap = H * .026;
      stage.style.setProperty('--ws', ws + 'px'); stage.style.setProperty('--d', d + 'px'); stage.style.setProperty('--fh', H + 'px');
      kick();
    }

    function swap(box, text, dir) {
      const old = [...box.children].filter(e => !e.dataset.leaving);
      const span = document.createElement('span');
      span.dir = 'auto'; span.textContent = text || ' ';
      box.append(span);
      if (still.matches || active === -1 || !root.isConnected) { old.forEach(e => e.remove()); return; }
      const opt = { duration: 650, easing: ease, fill: 'both' };
      span.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], opt);
      old.forEach(e => { e.dataset.leaving = 1; e.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], opt).onfinish = () => e.remove(); });
    }

    function setActive(i, dir) {
      if (i === active) return;
      caption(books[i]).forEach((t, n) => swap(lines[n], t, dir));
      active = i;
      prev.disabled = i === 0; next.disabled = i === books.length - 1;
    }

    // Neighbours part to make room for the book that turns to face you.
    const half = r => Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : r > 0 ? .5 : -.5;
    const place = r => r * (ws + gap) + (d - ws + 2.2 * gap) * half(r);

    function frame(now) {
      raf = 0;
      if (!books.length) return;
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      const a = k => still.matches ? 1 : 1 - Math.exp(-k * dt);
      s += (T - s) * a(drag ? 18 : 5.2);
      if (Math.abs(T - s) < 5e-4) s = T;
      setActive(clamp(Math.round(s)), T >= s ? 1 : -1);

      const on = mx !== null && Math.abs(T - s) < .3 && Math.abs(mx) < .55 * d && Math.abs(my) < .55 * H;
      const ty0 = mx === null ? 0 : on ? mx / (.55 * d) * 9 : mx / W * 5, tx0 = on ? -my / (H / 2) * 6 : 0;
      tiltX += (tx0 - tiltX) * a(7); tiltY += (ty0 - tiltY) * a(7);
      let busy = s !== T || Math.abs(tx0 - tiltX) + Math.abs(ty0 - tiltY) > .02;

      tapes.forEach((t, i) => {
        const r = i - s, x = place(r);
        const hide = Math.abs(x) > W / 2 + 1.5 * d;
        t.el.style.visibility = hide ? 'hidden' : 'visible';
        if (hide) return;
        const lift = hover === i && Math.abs(r) > .5 ? 1 : 0;
        t.lift += (lift - t.lift) * a(12);
        if (Math.abs(lift - t.lift) > .005) busy = true;
        const o = smooth(Math.max(0, 1 - Math.abs(r)));
        t.el.style.transform = `translate3d(${x.toFixed(2)}px,${(-o * .025 * H - t.lift * .045 * H).toFixed(2)}px,${(o * .2 * H).toFixed(2)}px) ` +
          `rotateZ(${(-4.5 * o).toFixed(2)}deg) rotateX(${(tiltX * o).toFixed(2)}deg) rotateY(${(-90 * o + tiltY * o).toFixed(2)}deg)`;
        t.el.style.zIndex = Math.round(100 - Math.abs(r) * 4);
        t.sp.style.setProperty('--shade', (o * .55).toFixed(3));
        t.cv.style.setProperty('--shade', ((1 - o) * .5).toFixed(3));
        t.cv.style.setProperty('--o', o.toFixed(3));
        t.cv.style.visibility = o > .01 ? 'visible' : 'hidden';
      });
      if (busy || drag) kick(); else last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    prev.onclick = () => go(T - 1);
    next.onclick = () => go(T + 1);
    openBtn.onclick = () => onOpen(books[active].id);
    shelf.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') go(T - 1); else if (e.key === 'ArrowRight') go(T + 1);
      else if (e.key === 'Enter') onOpen(books[active].id); else return;
      e.preventDefault();
    });
    let wheelEnd;
    shelf.addEventListener('wheel', e => {          // sideways only, so the page still scrolls
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      T = clamp(T + e.deltaX / (ws + gap) * .5); kick();
      clearTimeout(wheelEnd); wheelEnd = setTimeout(() => go(T), 160);
    }, { passive: false });
    shelf.addEventListener('pointerdown', e => { if (e.button === 0) { drag = { x: e.clientX, T }; moved = false; } });
    addEventListener('pointermove', e => {
      const b = shelf.getBoundingClientRect();
      const inside = e.clientY > b.top && e.clientY < b.bottom && e.pointerType !== 'touch';
      if (inside || mx !== null) { mx = inside ? e.clientX - b.left - W / 2 : null; my = e.clientY - b.top - b.height / 2; kick(); }
      if (drag) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 5) moved = true;
        if (moved) { T = clamp(drag.T - dx / (ws + gap)); kick(); }
      }
    });
    const end = () => { if (drag) { drag = null; if (moved) go(T); setTimeout(() => { moved = false; }, 40); } };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    new ResizeObserver(measure).observe(shelf);

    return {
      set(list) {
        const keep = books[active]?.id;
        books = list; stage.textContent = ''; hover = -1;
        tapes = list.map((b, i) => {
          const el = document.createElement('div');
          el.className = 's3-tape';
          el.innerHTML = `<div class="s3-face s3-sp">${Cover.spine(b)}</div><div class="s3-face s3-cv">${Cover.html(b)}</div>`;
          el.onpointerenter = () => { hover = i; kick(); };
          el.onpointerleave = () => { if (hover === i) hover = -1; kick(); };
          el.onclick = () => { if (!moved) Math.abs(i - s) < .5 ? onOpen(b.id) : go(i); };
          stage.append(el);
          return { el, sp: el.children[0], cv: el.children[1], lift: 0 };
        });
        const at = list.findIndex(b => b.id === keep);
        s = T = at >= 0 ? at : Math.max(0, Math.min(list.length - 1, active >= 0 ? active : Math.floor(list.length / 2)));
        active = -1;
        measure();
      },
    };
  };
})();
