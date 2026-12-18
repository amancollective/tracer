// Runs the image steps in order for each stencil style.
import { toGray, adjust, autoLevels, blur, lines, threshold, stipple, weight, clean, mirror as flip, union, inkCount } from './image.js';

export const STYLES = {
  lines: 'Lines',
  solid: 'Solid',
  shade: 'Lines and shading',
};

export const DEFAULTS = {
  style: 'lines',
  detail: 0.5,     // 0 = only the strongest lines, 1 = every small line
  darkness: 0.4,   // for Solid and shading: how much of the picture counts as dark
  weight: 0,       // line weight in pixels, -2 to 4
  smooth: 0.3,     // 0 to 1: how much to smooth the photo first (hides skin texture and noise)
  clean: 0.4,      // 0 to 1: how many small specks to remove
  brightness: 0,
  contrast: 0,
  mirror: false,
};

/**
 * @param {Uint8ClampedArray|Uint8Array} rgba image pixels
 * @returns {{ mask: Uint8Array, width: number, height: number, ink: number }} ink share 0..1
 */
export function makeStencil(rgba, width, height, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const w = width, h = height;
  const scale = Math.max(w, h) / 1000; // settings feel the same on small and large photos
  let g = autoLevels(toGray(rgba, w, h));
  g = adjust(g, o.brightness, o.contrast);
  g = blur(g, w, h, o.smooth * 2.5 * scale);

  let m;
  const lineMask = () => lines(g, w, h, Math.max(1.5, 4 * scale), 0.045 - o.detail * 0.04);
  if (o.style === 'solid') m = threshold(g, 0.15 + o.darkness * 0.7);
  else if (o.style === 'shade') m = union(lineMask(), stipple(g, w, h, 0.2 + o.darkness * 0.6, Math.max(1, Math.round(scale * 1.5))));
  else m = lineMask();

  if (o.weight) m = weight(m, w, h, Math.round(o.weight * Math.max(1, scale)));
  const minSize = Math.round(o.clean * o.clean * 60 * scale * scale);
  if (minSize > 1) m = clean(m, w, h, minSize);
  if (o.mirror) m = flip(m, w, h);
  return { mask: m, width: w, height: h, ink: inkCount(m) / m.length };
}
