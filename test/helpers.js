// Tiny made-up pictures for the tests.
export function canvas(w, h, fn) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y); const i = (y * w + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  return d;
}
/** A dark disc on white paper. */
export const disc = (w = 200, h = 200, r = 50) => canvas(w, h, (x, y) => (Math.hypot(x - w / 2, y - h / 2) < r ? 20 : 245));
export const at = (m, w, x, y) => m[y * w + x];
