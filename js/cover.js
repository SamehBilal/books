// Covers as worn two-ink prints, like the tapes in "3D Book Shelf" by Sumit. A book without a picture
// gets one of that template's twelve artworks with its own title printed on it; a real cover is
// printed in one ink on the same paper (or kept in its own colours, see More).
(function () {
  const DARK = '#2b2823', CREAM = '#e0d2b8', BLUE = '#17469e';
  // base: spine colour. cover: title ink, then the free area as left, top, right, bottom in %. spine: title ink.
  const ART = {
    noon: { base: '#d5c5a9', cover: [BLUE, 8, 8.5, 92, 30], spine: BLUE },
    valley: { base: '#2b2823', cover: [CREAM, 8, 8.5, 68, 38], spine: CREAM },
    bluehour: { base: '#0d4596', cover: [CREAM, 50, 15, 94, 46], spine: CREAM },
    river: { base: '#d5c0a6', cover: [DARK, 10, 8.5, 90, 34], spine: DARK, stamp: CREAM },
    summer: { base: '#2b2823', cover: [CREAM, 10, 8.5, 90, 34], spine: CREAM },
    green: { base: '#0f5a42', cover: [CREAM, 10, 8.5, 90, 36], spine: CREAM },
    observer: { base: '#d5c5a9', cover: [DARK, 8, 7.5, 92, 26], spine: DARK, stamp: CREAM },
    birds: { base: '#d5c0a6', cover: [CREAM, 10, 8.5, 90, 35], spine: DARK },
    storm: { base: '#d5c5a9', cover: [DARK, 10, 8.5, 90, 31.5], spine: DARK, stamp: CREAM },
    tide: { base: '#0d4596', cover: [CREAM, 8, 9, 92, 33], spine: CREAM },
    war: { base: '#2b2823', cover: [CREAM, 10, 8, 90, 28], spine: CREAM },
    door: { base: '#66201d', cover: [CREAM, 10, 8.5, 90, 29], spine: CREAM },
  };
  const NAMES = Object.keys(ART);
  const INK = { black: '#2b2823', blue: '#0d4596', green: '#0f5a42', red: '#8a2420', cream: '#d5c5a9' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const arabic = s => /\p{Script=Arabic}/u.test(s);

  function hash(s) {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  // Two artworks leave only a narrow space for the title, so long words don't get those.
  const WIDE = NAMES.filter(k => k !== 'bluehour' && k !== 'valley');
  const art = b => { const of = /\S{9}/.test(b.title) ? WIDE : NAMES; return of[hash(b.title + '|' + b.author) % of.length]; };
  // The ink nearest to the picture's own colour.
  function ink(b) {
    if (!b.tint) return 'black';
    const [r, g, l] = [1, 3, 5].map(i => parseInt(b.tint.slice(i, i + 2), 16)), max = Math.max(r, g, l), d = max - Math.min(r, g, l);
    if (d < 22 || d / max < .16) return 'black';
    const hue = (max === r ? (g - l) / d + 6 : max === g ? (l - r) / d + 2 : (r - g) / d + 4) * 60 % 360;
    return hue > 180 && hue < 290 ? 'blue' : hue >= 75 && hue <= 180 ? 'green' : hue > 32 && hue < 75 ? 'black' : 'red';
  }
  const pale = b => b.tint && [1, 3, 5].every(i => parseInt(b.tint.slice(i, i + 2), 16) > 165);
  const tint = b => b.cover ? INK[ink(b)] : ART[art(b)].base;

  // The largest lettering that fits a box of w by h (both in % of the cover's width).
  function fit(title, w, h) {
    const ar = arabic(title), char = ar ? .5 : .55, lead = ar ? .95 : .98, words = title.trim().split(/\s+/);
    for (let fs = ar ? 33 : 25; fs > 5; fs -= .5) {
      let lines = 1, at = 0, ok = true;
      for (const word of words) {
        const len = word.length * char * fs;
        if (len > w) { ok = false; break; }
        if (at && at + len + .25 * fs > w) { lines++; at = len; } else at += len + (at ? .25 * fs : 0);
      }
      if (ok && lines * lead * fs <= h) return fs;
    }
    return 5.5;
  }
  const img = b => `<img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async" fetchpriority="low" draggable="false">`;
  function html(b) {
    if (b.cover) return `<span class="cov has-img" style="--ink:${INK[ink(b)]}">${img(b)}</span>`;
    const k = art(b), [color, l, t, r, e] = ART[k].cover, stamp = ART[k].stamp;
    return `<span class="cov" style="color:${color};background-image:url(assets/print/c-${k}.webp)"><small dir="auto">${esc(b.author)}</small>` +
      `<b dir="auto"${arabic(b.title) ? ' class="ar"' : ''} style="inset:${t}% ${100 - r}% ${100 - e}% ${l}%;font-size:${fit(b.title, r - l, (e - t) / .6)}cqw"><span>${esc(b.title)}</span></b><i lang="ar"${stamp ? ` style="color:${stamp}"` : ''}>كتاب</i></span>`;
  }
  function spine(b) {
    const k = b.cover ? (pale(b) ? 'cream' : ink(b)) : art(b), color = b.cover ? (k === 'cream' ? DARK : CREAM) : ART[k].spine, ar = arabic(b.title);
    const last = b.author.trim().split(/\s+/).pop() || '';
    return `<span class="spn" style="color:${color};--ink:${INK[ink(b)]};background-image:url(assets/print/s-${k}.webp);--fs:${(ar ? 136 : 98) / Math.max(1, b.title.length)}cqh">` +
      `${b.cover ? `<span class="spn-pic">${img(b)}</span>` : ''}<b${ar ? ' class="ar"' : ''}><bdi>${esc(b.title)}</bdi></b><small dir="auto">${esc(last)}</small><i lang="ar">كتاب</i></span>`;
  }

  // Shrink any picture to a small WebP and note its average colour for the ink.
  async function fromBlob(blob) {
    const img = await createImageBitmap(blob);
    if (img.width < 10) throw new Error('empty image');
    const k = Math.min(1, 360 / img.width), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const one = document.createElement('canvas'); one.width = one.height = 8;
    const g = one.getContext('2d'); g.drawImage(c, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += d[i + j];
    const tint = '#' + sum.map(v => Math.round(v / 64).toString(16).padStart(2, '0')).join('');
    return { cover: c.toDataURL('image/webp', .8), tint };
  }
  window.Cover = { html, spine, tint, esc, fromBlob };
})();
