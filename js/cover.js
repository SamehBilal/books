// Covers: the book's own picture, or one of the Reading Room cover designs picked from its title.
(function () {
  //            l    c    h   accent light
  const INKS = [[33, .075, 245, 75, 1], [57, .145, 25, 85, 1], [37, .075, 155, 120, 1], [82, .12, 95, 30, 0], [30, .07, 295, 80, 1],
    [72, .07, 185, 25, 0], [85, .035, 225, 245, 0], [60, .12, 48, 220, 1], [29, .02, 60, 45, 1], [36, .11, 12, 75, 1], [91, .03, 85, 262, 0], [42, .16, 265, 95, 1]];
  const ART = ['sun', 'stripes', 'rings', 'dots', 'arch', 'split', 'waves', 'grid'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  function hash(s) {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  function look(b) {
    const h = hash(b.title + '|' + b.author);
    const [l, c, hue, a, light] = INKS[h % INKS.length];
    return { l, c, hue, a, light, art: ART[(h >>> 8) % ART.length] };
  }
  const isLight = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    return r * .299 + g * .587 + b * .114 > 150;
  };
  const tint = b => { const k = look(b); return b.cover && b.tint ? b.tint : `oklch(${k.l}% ${k.c} ${k.hue})`; };
  const paperInk = b => (b.cover && b.tint ? !isLight(b.tint) : look(b).light) ? 'light' : '';
  const vars = b => { const k = look(b); return `--l:${k.l}%;--c:${k.c};--h:${k.hue};--a:${k.a};--tint:${tint(b)}`; };

  function html(b) {
    if (b.cover) return `<span class="cov has-img" style="${vars(b)}"><img src="${esc(b.cover)}" alt="" loading="lazy" draggable="false"></span>`;
    const k = look(b), n = b.title.length, word = Math.max(...b.title.split(/\s+/).map(w => w.length));
    const fs = Math.min(n < 14 ? 15 : n < 28 ? 12.5 : n < 50 ? 10 : 8, 125 / word);
    return `<span class="cov p-${k.art} ${k.light ? 'light' : ''}" style="${vars(b)};--fs:${fs.toFixed(1)}"><span class="art"></span>` +
      `<b dir="auto">${esc(b.title)}</b><small dir="auto">${esc(b.author)}</small></span>`;
  }
  const spine = b => {
    const k = look(b);
    return `<span class="spn p-${k.art} ${paperInk(b)}" style="${vars(b)};--n:${Math.max(1, b.title.length)}"><span class="spn-art"><span class="art"></span></span>` +
      `<b><bdi>${esc(b.title)}</bdi></b></span>`;
  };

  // Shrink any picture to a small WebP and note its average colour for the spine.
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
