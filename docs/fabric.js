// Draws knitted cloth on a canvas. A row is an array of yarn numbers, one per stitch.
export const mix = (hex, to, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(to);
  return '#' + a.map((v, i) => Math.min(255, Math.max(0, Math.round(v + (b[i] - v) * k))).toString(16).padStart(2, '0')).join('');
};

function stitch(w, h, colour, light) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h * 1.6);
  const g = c.getContext('2d');
  g.translate(0, h * 0.5);
  for (const side of [1, -1]) {
    g.save();
    if (side < 0) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.translate(w * 0.27, h * 0.27);
    g.rotate(-Math.atan2(w * 0.3, h * 1.25));
    g.beginPath(); g.ellipse(0, 0, w * 0.225, h * 0.74, 0, 0, 7);
    g.fillStyle = mix(colour, light > 0 ? '#ffffff' : '#000000', Math.abs(light)); g.fill();
    g.clip();
    g.beginPath(); g.ellipse(-w * 0.12, h * 0.02, w * 0.17, h * 0.66, 0, 0, 7);
    g.fillStyle = mix(colour, '#ffffff', 0.16 + light); g.fill();
    if (w > 14) { // twist of the yarn, visible only on big stitches
      g.strokeStyle = mix(colour, '#000000', 0.2); g.lineWidth = w * 0.035;
      for (let y = -1; y < 1; y += 0.34) { g.beginPath(); g.moveTo(-w * 0.3, h * (y + 0.16)); g.lineTo(w * 0.3, h * (y - 0.12)); g.stroke(); }
    }
    g.restore();
  }
  return c;
}

export class Cloth {
  constructor(canvas) { this.el = canvas; this.g = canvas.getContext('2d', { alpha: false }); }

  // Whole device pixels per stitch: the cloth is moved by copying itself, so nothing may blur.
  size(width, height, w, h) {
    const d = Math.min(2, devicePixelRatio || 1);
    this.w = Math.round(w * d); this.h = Math.round(h * d);
    this.cols = Math.ceil((width * d) / this.w) + 1; this.cols += this.cols % 2;
    this.rows = Math.ceil((height * d) / this.h) + 2;
    this.el.width = Math.round(width * d); this.el.height = this.rows * this.h;
    this.el.style.width = width + 'px'; this.el.style.height = this.el.height / d + 'px';
    this.rowCss = this.h / d; this.wCss = this.w / d; this.boxH = height;
    this.x0 = Math.round((this.el.width - this.cols * this.w) / 2);
  }

  yarns(colours) {
    this.gap = mix(colours[0], '#000000', 0.42);
    this.sprites = colours.map((c) => [0, 0.05, -0.05, 0.02].map((l) => stitch(this.w, this.h, c, l)));
  }

  row(y, cells) {
    const { g, w, h, x0 } = this, top = Math.round(y - h * 0.5);
    for (let i = 0; i < this.cols; i++) g.drawImage(this.sprites[cells[i]][(i * 7 + this.n * 3) & 3], x0 + i * w, top);
    this.n++;
  }

  // rows[0] is the newest one, at the top
  draw(rows) {
    this.n = 0;
    this.g.fillStyle = this.gap; this.g.fillRect(0, 0, this.el.width, this.el.height);
    for (let i = Math.min(rows.length, this.rows) - 1; i >= 0; i--) this.row(i * this.h, rows[i]);
  }

  push(cells) {
    const { g, h } = this, { width, height } = this.el;
    g.drawImage(this.el, 0, 0, width, height - h, 0, h, width, height - h);
    g.fillStyle = this.gap; g.fillRect(0, 0, width, h);
    this.row(h, this.last || cells); // redraw the row under the edge, its tips were cut off
    this.row(0, cells); this.last = cells;
  }
}

// One eighth note of a recording -> one row of a mirrored 24-stitch repeat.
// The tune is the zigzag, chord notes and drum hits are the dots between.
export function musicRow(track, i, cols) {
  const n = track.tune.length; i = ((i % n) + n) % n;
  const m = parseInt(track.tune[i], 12), prev = parseInt(track.tune[Math.max(0, i - 1)], 12);
  const lo = Math.min(m, prev), hi = Math.max(m, prev), bar = (i >> 2) * 3;
  const hit = +track.hits[i], row = new Uint8Array(cols), mid = cols >> 1;
  for (let c = 0; c < cols; c++) {
    const k = (((c - mid) % 24) + 24) % 24, x = k < 12 ? 11 - k : k - 12;
    let on = x >= lo && x <= hi;
    if (!on && hit & 2) on = (c & 3) === 0;
    if (!on && i & 1 && Math.abs(x - m) > 1) for (let q = 0; q < 3; q++) if (parseInt(track.chord[bar + q] || 'z', 36) === x) on = true;
    row[c] = on ? 1 : 0;
  }
  return row;
}

// LO-FI in stitches. x, w in columns; h in rows. All five signs are made of rectangles.
export function wordMask(w, h) {
  const u = w / 25, v = Math.max(3, Math.round(h * 0.21)) / h, cells = Array.from({ length: h }, () => new Uint8Array(w));
  const box = (x0, y0, x1, y1) => {
    for (let y = Math.round(y0 * h); y < Math.round(y1 * h); y++) for (let x = Math.round(x0 * u); x < Math.round(x1 * u); x++) cells[y][x] = 1;
  };
  box(0, 0, 2, 1); box(0, 1 - v, 5, 1);
  box(6, 0, 8, 1); box(10, 0, 12, 1); box(6, 0, 12, v); box(6, 1 - v, 12, 1);
  box(13, 0.5 - v / 2, 16, 0.5 + v / 2);
  box(17, 0, 19, 1); box(17, 0, 22, v); box(17, 0.5 - v / 2, 21.4, 0.5 + v / 2);
  box(23, 0, 25, 1);
  const n = Math.round(u * 0.7), l = Math.round(6 * u), r = Math.round(12 * u) - 1; // soft corners of the O
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) for (const y of [i, h - 1 - i]) cells[y][l + j] = cells[y][r - j] = 0;
  return cells;
}

// A needle with the live loops of the first row sitting on it.
export function drawNeedle(canvas, cloth, [yarn, thread], wood) {
  const d = Math.min(2, devicePixelRatio || 1), w = cloth.el.width, h = Math.round(20 * d), g = canvas.getContext('2d');
  canvas.width = w; canvas.height = h; canvas.style.width = w / d + 'px';
  g.fillStyle = wood; g.fillRect(0, h * 0.2, w, h * 0.5);
  g.fillStyle = 'rgb(255 255 255 / .35)'; g.fillRect(0, h * 0.27, w, h * 0.1);
  g.fillStyle = 'rgb(0 0 0 / .3)'; g.fillRect(0, h * 0.62, w, h * 0.08);
  g.lineCap = 'round';
  for (let i = 0; i < cloth.cols; i++) {
    const x = cloth.x0 + (i + 0.5) * cloth.w;
    for (const [c, k] of [['rgb(0 0 0 / .35)', 0.62], [i % 4 ? yarn : thread, 0.46]]) {
      g.strokeStyle = c; g.lineWidth = cloth.w * k;
      g.beginPath(); g.moveTo(x + cloth.w * 0.12, h * 0.2); g.lineTo(x - cloth.w * 0.1, h); g.stroke();
    }
  }
}
