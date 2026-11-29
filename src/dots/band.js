// The dot band at the top of every page: pigment dots on a strict square grid, sized by a slow
// field so dune shapes drift through them. This file is the whole page script. It also exports
// the maths, so scripts/dots.mjs can draw the same first frame as a static image.

export const PALETTE = ['#E3C590', '#D9A441', '#C8873A', '#B5502F'];

/** Dots within this many pixels of the pointer swell. */
const REACH = 70;

/** A stable number for a post's slug. 0 is the homepage. */
export function seedFor(slug) {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) h = Math.imul(h ^ slug.charCodeAt(i), 16777619);
  return h >>> 0 || 1;
}

/** Where the planet sits and how the dunes and colours are offset. Seed 0 is the homepage's fixed scene. */
export function scene(seed) {
  if (!seed) return { cx: 0.74, cy: 0.5, r: 0.36, dx: 0, dy: 0, dt: 0, hue: 0 };
  let a = seed;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    cx: 0.16 + random() * 0.68,
    cy: 0.4 + random() * 0.2,
    r: 0.22 + random() * 0.24,
    dx: random() * 4000,
    dy: random() * 4000,
    dt: random() * 600,
    hue: random() * 2000,
  };
}

/** The drifting dunes, 0 to 1. `x` and `y` are CSS pixels, `t` is seconds. */
function field(x, y, t) {
  return (
    0.7 * (Math.sin(x * 0.02 + 1.8 * Math.sin(y * 0.025 + t * 0.25) + t * 0.15) * 0.5 + 0.5) +
    0.3 * (Math.sin((x + y) * 0.011 - t * 0.1) * 0.5 + 0.5)
  );
}

/** One channel (0 to 1) of a dot-map image at a fractional pixel, blended from its four neighbours. */
function sample({ w, h, data }, x, y, channel) {
  x = Math.min(w - 1, Math.max(0, x));
  y = Math.min(h - 1, Math.max(0, y));
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const at = (i, j) => data[(j * w + i) * 4 + channel];
  const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * (x - x0);
  const bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * (x - x0);
  return (top + (bottom - top) * (y - y0)) / 255;
}

/**
 * Lays out the dots for a band of `w` by `h` pixels. Each dot's value is `a + b * field`:
 * a picture (`image`: RGBA, one pixel per dot at full width) or the planet. The dunes show through
 * wherever the picture is transparent, which is how a drawing sits among them. A narrower band
 * shows part of the picture, centred on `image.anchor` (0 to 1 across it) as far as its edges allow.
 */
export function grid(w, h, pitch, seed, image) {
  const s = scene(seed);
  const cols = Math.floor(w / pitch), rows = Math.floor(h / pitch), n = cols * rows;
  const x0 = (w - cols * pitch) / 2 + pitch / 2, y0 = (h - rows * pitch) / 2 + pitch / 2;
  const g = { n, cols, pitch, s, x0, y0 };
  for (const key of ['x', 'y', 'a', 'b', 'r']) g[key] = new Float32Array(n);
  g.tint = new Uint8Array(n);

  const zoom = image && Math.max(cols / image.w, rows / image.h);
  const span = image && cols / zoom;
  const left = image && Math.min(image.w - span, Math.max(0, image.anchor * image.w - span / 2)), top = image && (image.h - rows / zoom) / 2;
  for (let j = 0, k = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++, k++) {
      const x = (g.x[k] = x0 + i * pitch), y = (g.y[k] = y0 + j * pitch);
      g.tint[k] = Math.floor((Math.sin((x + s.hue) * 0.013 + y * 0.009 + 1) + 1) * 1.99);
      if (image) {
        const u = left + (i + 0.5) / zoom - 0.5, q = top + (j + 0.5) / zoom - 0.5;
        const cover = sample(image, u, q, 3), v = sample(image, u, q, 0) * cover;
        g.a[k] = 0.85 * v;
        g.b[k] = 0.3 * v + 0.65 * (1 - cover);
      } else if (Math.hypot(x - s.cx * w, y - s.cy * h) < s.r * h) {
        g.a[k] = 0.75;
        g.b[k] = 0.25;
      } else {
        g.b[k] = 0.65;
      }
    }
  }
  return g;
}

/** Sets every dot's radius (`g.r`, 0 for dots too small to draw) at time `t`. */
export function frame(g, t, pointer) {
  const { s, pitch } = g;
  for (let k = 0; k < g.n; k++) {
    const x = g.x[k], y = g.y[k];
    let v = g.a[k] + g.b[k] * field(x + s.dx, y + s.dy, t + s.dt);
    if (pointer) {
      const d = Math.hypot(x - pointer.x, y - pointer.y);
      if (d < REACH) v += (1 - d / REACH) * 0.7 * pointer.k;
    }
    const r = pitch * 0.38 * Math.min(1, v) ** 1.7;
    g.r[k] = r < 0.3 ? 0 : r;
  }
  return g;
}

/** Replaces a band's static image with a canvas that drifts and reacts to the pointer. */
function mount(el) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, toX: 0, toY: 0, k: 0, near: false };
  let g, byTint, image, w, h;
  let t = 0, last = 0, raf = 0, onScreen = true;

  function draw() {
    frame(g, t, pointer.k > 0.001 ? pointer : undefined);
    ctx.clearRect(0, 0, w, h);
    byTint.forEach((dots, c) => {
      ctx.fillStyle = PALETTE[c];
      ctx.beginPath();
      for (const k of dots) {
        const r = g.r[k];
        if (!r) continue;
        ctx.moveTo(g.x[k] + r, g.y[k]);
        ctx.arc(g.x[k], g.y[k], r, 0, 6.2832);
      }
      ctx.fill();
    });
  }

  function resize() {
    w = el.clientWidth;
    h = el.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    g = grid(w, h, +el.dataset.pitch, +el.dataset.seed, image);
    byTint = PALETTE.map((_, c) => g.tint.reduce((dots, tint, k) => (tint === c && dots.push(k), dots), []));
    draw();
    if (!canvas.isConnected) {
      el.append(canvas);
      el.classList.add('is-live');
    }
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    // The drift is slow, so 30 frames a second is plenty unless the pointer is on it.
    if (dt < 0.03 && !pointer.near && pointer.k < 0.001) return;
    last = now;
    t += dt;
    if (pointer.k < 0.001) [pointer.x, pointer.y] = [pointer.toX, pointer.toY];
    const follow = 1 - Math.exp(-dt * 14);
    pointer.x += (pointer.toX - pointer.x) * follow;
    pointer.y += (pointer.toY - pointer.y) * follow;
    pointer.k += ((pointer.near ? 1 : 0) - pointer.k) * (1 - Math.exp(-dt * 5));
    draw();
  }

  /** Runs only while the band is on screen, the tab is visible and motion is welcome. */
  function sync() {
    const run = g && onScreen && !document.hidden && !still.matches;
    if (run && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function start() {
    new ResizeObserver(() => (resize(), sync())).observe(el);
    new IntersectionObserver(([entry]) => ((onScreen = entry.isIntersecting), sync())).observe(el);
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', () => {
      if (still.matches && g) {
        t = pointer.k = 0;
        draw();
      }
      sync();
    });
    addEventListener(
      'pointermove',
      (event) => {
        if (!raf) return;
        const box = el.getBoundingClientRect();
        pointer.toX = event.clientX - box.left;
        pointer.toY = event.clientY - box.top;
        pointer.near = pointer.toX > -REACH && pointer.toX < w + REACH && pointer.toY > -REACH && pointer.toY < h + REACH;
      },
      { passive: true },
    );
    const leave = () => (pointer.near = false);
    document.documentElement.addEventListener('pointerleave', leave);
    addEventListener('pointerup', (event) => event.pointerType !== 'mouse' && leave());
    addEventListener('pointercancel', leave);
  }

  // A post's picture arrives as a tiny PNG, read once. Until then the static image stays.
  if (!el.dataset.src) return start();
  const picture = new Image();
  picture.onload = () => {
    const scratch = document.createElement('canvas');
    scratch.width = picture.naturalWidth;
    scratch.height = picture.naturalHeight;
    const pixels = scratch.getContext('2d', { willReadFrequently: true });
    pixels.drawImage(picture, 0, 0);
    const { data } = pixels.getImageData(0, 0, scratch.width, scratch.height);
    image = { w: scratch.width, h: scratch.height, data, anchor: +el.dataset.anchor };
    start();
  };
  picture.src = el.dataset.src;
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-dots]').forEach(mount);
