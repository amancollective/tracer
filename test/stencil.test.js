import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStencil, STYLES } from '../app/lib/stencil.js';
import { pixelsFor, fits, label, toCm, sizeFor } from '../app/lib/size.js';
import { setDpi, getDpi, crc32 } from '../app/lib/png.js';
import { deflateSync } from 'node:zlib';
import { canvas, disc, at } from './helpers.js';

// A more photo-like test picture: a soft shaded ball with some noise on a light background.
const photo = canvas(300, 300, (x, y) => {
  const d = Math.hypot(x - 150, y - 150);
  const noise = ((x * 7919 + y * 104729) % 13) - 6;
  return d < 90 ? 60 + (d / 90) * 90 + noise : 230 + noise;
});

test('every style makes a usable stencil from a photo', () => {
  for (const style of Object.keys(STYLES)) {
    const s = makeStencil(photo, 300, 300, { style });
    assert.ok(s.ink > 0.005 && s.ink < 0.6, `${style}: ink ${s.ink}`);
    assert.equal(at(s.mask, 300, 5, 5), 0, `${style}: paper stays clean`);
  }
});

test('solid covers more than lines', () => {
  const lines = makeStencil(photo, 300, 300, { style: 'lines' });
  const solid = makeStencil(photo, 300, 300, { style: 'solid' });
  assert.ok(solid.ink > lines.ink * 2);
});

test('more detail gives more lines, clean-up removes noise', () => {
  const few = makeStencil(photo, 300, 300, { detail: 0.1, clean: 0 });
  const many = makeStencil(photo, 300, 300, { detail: 0.95, clean: 0 });
  const cleaned = makeStencil(photo, 300, 300, { detail: 0.95, clean: 0.8 });
  assert.ok(many.ink > few.ink);
  assert.ok(cleaned.ink < many.ink);
});

test('mirror option flips the stencil', () => {
  const half = canvas(100, 50, (x) => (x < 30 ? 10 : 240));
  const a = makeStencil(half, 100, 50, { style: 'solid' });
  const b = makeStencil(half, 100, 50, { style: 'solid', mirror: true });
  assert.equal(at(a.mask, 100, 5, 25), 1);
  assert.equal(at(b.mask, 100, 94, 25), 1);
  assert.equal(at(b.mask, 100, 5, 25), 0);
});

test('a dark disc becomes a ring in Lines style', () => {
  const s = makeStencil(disc(), 200, 200, { style: 'lines' });
  assert.equal(at(s.mask, 200, 100, 100), 0);
  assert.ok(s.ink > 0.005);
});

test('true-size printing maths', () => {
  assert.equal(pixelsFor(2.54, 300), 300);
  assert.equal(toCm(2, 'in'), 5.08);
  assert.deepEqual(sizeFor(10, 400, 600), { w: 10, h: 15 });
  assert.equal(fits(15, 25, 'a4'), 'portrait');
  assert.equal(fits(25, 15, 'a4'), 'landscape');
  assert.equal(fits(30, 30, 'a4'), null);
  assert.equal(label(10, 15), '10 × 15 cm');
  assert.equal(label(5.08, 7.62, 'in'), '2 × 3 in');
});

test('downloaded PNG carries its print size', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const png = tinyPng();
  const withDpi = setDpi(png, 300);
  assert.equal(getDpi(withDpi), 300);
  assert.equal(getDpi(setDpi(withDpi, 600)), 600, 'replaces an old size');
  assert.equal(getDpi(png), null);
});

function tinyPng() {
  const chunk = (type, data) => {
    const out = new Uint8Array(12 + data.length); const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length))); return out;
  };
  const ihdr = new Uint8Array(13); const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, 1); dv.setUint32(4, 1); ihdr.set([8, 0, 0, 0, 0], 8);
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from([0, 255]))), chunk('IEND', new Uint8Array())];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
