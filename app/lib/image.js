// The image steps behind every stencil. Plain functions on pixel arrays, so they run in the
// browser and in tests alike. Grey images are Float32Arrays of 0 (black) to 1 (white);
// masks are Uint8Arrays where 1 means ink.

/** RGBA bytes to grey (perceived brightness). Transparent pixels count as white paper. */
export function toGray(rgba, w, h) {
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = rgba[i * 4 + 3] / 255;
    const y = (0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2]) / 255;
    g[i] = y * a + (1 - a);
  }
  return g;
}

/** Brightness and contrast: `brightness` and `contrast` run from -1 to 1, 0 changes nothing. */
export function adjust(g, brightness = 0, contrast = 0) {
  const out = new Float32Array(g.length);
  const k = Math.tan((Math.min(contrast, 0.99) + 1) * Math.PI / 4); // 0 -> 1, 1 -> very steep
  for (let i = 0; i < g.length; i++) out[i] = clamp((g[i] - 0.5) * k + 0.5 + brightness);
  return out;
}

/** Stretch the tones so the darkest pixels become black and the lightest white (ignores the outer 1%). */
export function autoLevels(g) {
  const hist = new Uint32Array(256);
  for (const v of g) hist[Math.round(v * 255)]++;
  const cut = g.length * 0.01;
  let lo = 0, hi = 255, n = 0;
  while (lo < 255 && (n += hist[lo]) < cut) lo++;
  n = 0;
  while (hi > 0 && (n += hist[hi]) < cut) hi--;
  if (hi - lo < 10) return Float32Array.from(g);
  const a = lo / 255, b = hi / 255;
  return g.map((v) => clamp((v - a) / (b - a)));
}

/** Gaussian-like blur made from three box blurs. `radius` in pixels; 0 returns a copy. */
export function blur(g, w, h, radius) {
  if (radius <= 0) return Float32Array.from(g);
  const boxes = boxSizes(radius, 3);
  let a = Float32Array.from(g), b = new Float32Array(g.length);
  for (const r of boxes) { boxH(a, b, w, h, r); boxV(b, a, w, h, r); }
  return a;
}
function boxSizes(sigma, n) {
  const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
  const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
  return Array.from({ length: n }, (_, i) => ((i < m ? wl : wl + 2) - 1) / 2);
}
function boxH(src, dst, w, h, r) {
  const iarr = 1 / (r + r + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let x = -r - 1; x < r; x++) acc += src[row + Math.min(Math.max(x, 0), w - 1)];
    for (let x = 0; x < w; x++) {
      acc += src[row + Math.min(x + r, w - 1)] - src[row + Math.max(x - r - 1, 0)];
      dst[row + x] = acc * iarr;
    }
  }
}
function boxV(src, dst, w, h, r) {
  const iarr = 1 / (r + r + 1);
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r - 1; y < r; y++) acc += src[Math.min(Math.max(y, 0), h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      acc += src[Math.min(y + r, h - 1) * w + x] - src[Math.max(y - r - 1, 0) * w + x];
      dst[y * w + x] = acc * iarr;
    }
  }
}

/**
 * Line drawing by difference of blurs: a pixel is a line when it is darker than its
 * surroundings by more than `strength`. Small `radius` gives fine lines, larger gives bolder ones.
 */
export function lines(g, w, h, radius = 1.2, strength = 0.03) {
  const near = blur(g, w, h, radius * 0.6);
  const far = blur(g, w, h, radius * 1.6);
  const m = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) m[i] = far[i] - near[i] > strength ? 1 : 0;
  return m;
}

/** Edge strength (Sobel), 0 to about 1. */
export function edges(g, w, h) {
  const out = new Float32Array(g.length);
  const at = (x, y) => g[Math.min(Math.max(y, 0), h - 1) * w + Math.min(Math.max(x, 0), w - 1)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
    const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
    out[y * w + x] = Math.min(1, Math.hypot(gx, gy) / 4);
  }
  return out;
}

/** Ink wherever the grey is darker than `level` (0 to 1). */
export function threshold(g, level = 0.5) {
  const m = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) m[i] = g[i] < level ? 1 : 0;
  return m;
}

/** Dots for shading: tones darker than `level` become a regular dot pattern, denser where darker. `cell` sets the dot size in pixels. */
export function stipple(g, w, h, level = 0.75, cell = 1) {
  const s = Math.max(1, Math.round(cell));
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const m = new Uint8Array(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (g[i] >= level) continue;
    const t = (bayer[(Math.floor(y / s) % 4) * 4 + (Math.floor(x / s) % 4)] + 0.5) / 16;
    m[i] = 1 - g[i] / level > t ? 1 : 0;
  }
  return m;
}

/** Make lines thicker (`r` > 0) or thinner (`r` < 0), in pixels. */
export function weight(m, w, h, r) {
  if (!r) return Uint8Array.from(m);
  const grow = r > 0, k = Math.abs(Math.round(r));
  // Thinning = growing the paper. Do it as separable square passes.
  const want = grow ? 1 : 0;
  let a = Uint8Array.from(m), b = new Uint8Array(m.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hit = a[y * w + x] === want;
    for (let d = 1; d <= k && !hit; d++) hit = (x - d >= 0 && a[y * w + x - d] === want) || (x + d < w && a[y * w + x + d] === want);
    b[y * w + x] = hit ? want : 1 - want;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hit = b[y * w + x] === want;
    for (let d = 1; d <= k && !hit; d++) hit = (y - d >= 0 && b[(y - d) * w + x] === want) || (y + d < h && b[(y + d) * w + x] === want);
    a[y * w + x] = hit ? want : 1 - want;
  }
  return a;
}

/** Remove specks: patches of ink smaller than `minSize` pixels disappear. Also fills pinholes in ink. */
export function clean(m, w, h, minSize) {
  if (minSize <= 1) return Uint8Array.from(m);
  const out = Uint8Array.from(m);
  for (const value of [1, 0]) {
    const seen = new Uint8Array(m.length);
    const stack = new Int32Array(m.length);
    for (let s = 0; s < m.length; s++) {
      if (seen[s] || out[s] !== value) continue;
      let top = 0, count = 0; const members = [];
      stack[top++] = s; seen[s] = 1;
      while (top) {
        const i = stack[--top]; members.push(i); count++;
        const x = i % w, y = (i / w) | 0;
        if (x > 0 && !seen[i - 1] && out[i - 1] === value) { seen[i - 1] = 1; stack[top++] = i - 1; }
        if (x < w - 1 && !seen[i + 1] && out[i + 1] === value) { seen[i + 1] = 1; stack[top++] = i + 1; }
        if (y > 0 && !seen[i - w] && out[i - w] === value) { seen[i - w] = 1; stack[top++] = i - w; }
        if (y < h - 1 && !seen[i + w] && out[i + w] === value) { seen[i + w] = 1; stack[top++] = i + w; }
      }
      // Holes are only filled when they don't touch the edge (that's the paper around the design).
      const touchesEdge = value === 0 && members.some((i) => i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1));
      if (count < minSize && !touchesEdge) for (const i of members) out[i] = 1 - value;
    }
  }
  return out;
}

/** Flip left to right, for stencils that go on skin face down. */
export function mirror(m, w, h) {
  const out = new m.constructor(m.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = m[y * w + (w - 1 - x)];
  return out;
}

/** Combine two masks: ink in either. */
export function union(a, b) { const m = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) m[i] = a[i] | b[i]; return m; }

/** Mask to RGBA bytes: ink in `color` ([r,g,b]) on white or on transparent. */
export function toRgba(m, color = [18, 18, 18], transparent = false) {
  const out = new Uint8ClampedArray(m.length * 4);
  for (let i = 0; i < m.length; i++) {
    const ink = m[i] === 1;
    out[i * 4] = ink ? color[0] : 255; out[i * 4 + 1] = ink ? color[1] : 255; out[i * 4 + 2] = ink ? color[2] : 255;
    out[i * 4 + 3] = ink ? 255 : transparent ? 0 : 255;
  }
  return out;
}

/** Shrink an RGBA image so its longer side is at most `max` pixels (area averaging). */
export function shrink(rgba, w, h, max) {
  const s = Math.min(1, max / Math.max(w, h));
  if (s === 1) return { data: rgba, width: w, height: h };
  const W = Math.max(1, Math.round(w * s)), H = Math.max(1, Math.round(h * s));
  const out = new Uint8ClampedArray(W * H * 4);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x0 = Math.floor(X / s), x1 = Math.min(w, Math.ceil((X + 1) / s)), y0 = Math.floor(Y / s), y1 = Math.min(h, Math.ceil((Y + 1) / s));
    const acc = [0, 0, 0, 0]; let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; for (let c = 0; c < 4; c++) acc[c] += rgba[i + c]; n++; }
    for (let c = 0; c < 4; c++) out[(Y * W + X) * 4 + c] = acc[c] / n;
  }
  return { data: out, width: W, height: H };
}

/** Count ink pixels. */
export function inkCount(m) { let n = 0; for (const v of m) n += v; return n; }

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
