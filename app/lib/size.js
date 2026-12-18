// Sizes for printing the stencil at its true size.

export const CM_PER_INCH = 2.54;

/** Paper sizes in centimetres, portrait. */
export const PAPER = {
  a4: { name: 'A4', w: 21.0, h: 29.7 },
  letter: { name: 'US Letter', w: 21.59, h: 27.94 },
  a5: { name: 'A5', w: 14.8, h: 21.0 },
};
const MARGIN_CM = 1;

export const toCm = (value, unit) => (unit === 'in' ? value * CM_PER_INCH : value);
export const fromCm = (cm, unit) => (unit === 'in' ? cm / CM_PER_INCH : cm);

/** Height that keeps the picture's shape for a chosen width. */
export function sizeFor(widthCm, pxW, pxH) {
  return { w: widthCm, h: widthCm * (pxH / pxW) };
}

/** Pixels needed for a width at a print resolution (dots per inch). */
export function pixelsFor(cm, dpi = 300) {
  return Math.round((cm / CM_PER_INCH) * dpi);
}

/** Does a stencil of this size fit on the paper (with a 1 cm margin), either way round? */
export function fits(wCm, hCm, paper = 'a4') {
  const p = PAPER[paper];
  const W = p.w - 2 * MARGIN_CM, H = p.h - 2 * MARGIN_CM;
  if (wCm <= W && hCm <= H) return 'portrait';
  if (wCm <= H && hCm <= W) return 'landscape';
  return null;
}

/** Show a size the way people say it: "8.5 × 12 cm". */
export function label(wCm, hCm, unit = 'cm') {
  const f = (v) => {
    const n = fromCm(v, unit);
    return (Math.round(n * 10) / 10).toString();
  };
  return `${f(wCm)} × ${f(hCm)} ${unit}`;
}
