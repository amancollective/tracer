import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toGray, adjust, blur, threshold, lines, stipple, weight, clean, mirror, shrink, inkCount, toRgba, edges } from '../app/lib/image.js';
import { canvas, disc, at } from './helpers.js';

test('grey: white is 1, black is 0, see-through counts as paper', () => {
  const g = toGray(new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255, 0, 0, 0, 0]), 3, 1);
  assert.deepEqual([...g].map((v) => Math.round(v * 100) / 100), [1, 0, 1]);
});

test('contrast pushes tones apart and brightness lifts them', () => {
  const g = new Float32Array([0.4, 0.6]);
  const c = adjust(g, 0, 0.5);
  assert.ok(c[0] < 0.4 && c[1] > 0.6);
  assert.ok(adjust(g, 0.2, 0)[0] > 0.59);
});

test('blur keeps the average and softens a hard edge', () => {
  const w = 40, h = 10;
  const g = Float32Array.from({ length: w * h }, (_, i) => (i % w < 20 ? 0 : 1));
  const b = blur(g, w, h, 3);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(Math.abs(mean(b) - mean(g)) < 0.02);
  assert.ok(b[5 * w + 19] > 0.1 && b[5 * w + 19] < 0.9);
});

test('solid fill follows the dark shape', () => {
  const w = 200, g = toGray(disc(), w, w);
  const m = threshold(g, 0.5);
  assert.equal(at(m, w, 100, 100), 1);
  assert.equal(at(m, w, 10, 10), 0);
  const area = Math.PI * 50 * 50;
  assert.ok(Math.abs(inkCount(m) - area) / area < 0.03);
});

test('lines trace the outline and leave the inside open', () => {
  const w = 200, g = toGray(disc(), w, w);
  const m = lines(g, w, w, 1.2, 0.03);
  assert.equal(at(m, w, 100, 100), 0, 'centre stays empty');
  assert.equal(at(m, w, 10, 10), 0, 'paper stays empty');
  let onRing = 0;
  for (let a = 0; a < 360; a += 10) {
    const x = Math.round(100 + 48 * Math.cos((a * Math.PI) / 180)), y = Math.round(100 + 48 * Math.sin((a * Math.PI) / 180));
    if (at(m, w, x, y) || at(m, w, x + 1, y) || at(m, w, x - 1, y) || at(m, w, x, y + 1) || at(m, w, x, y - 1)) onRing++;
  }
  assert.ok(onRing >= 34, `ring found at ${onRing} of 36 points`);
});

test('edges are strongest at the boundary', () => {
  const w = 200, e = edges(toGray(disc(), w, w), w, w);
  assert.ok(e[100 * w + 150] > 0.5 && e[100 * w + 100] < 0.01);
});

test('shading puts more dots in darker tones', () => {
  const w = 64, h = 64;
  const g = Float32Array.from({ length: w * h }, (_, i) => (i % w) / w);
  const m = stipple(g, w, h, 0.9);
  const count = (x0, x1) => { let n = 0; for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) n += m[y * w + x]; return n; };
  assert.ok(count(0, 16) > count(32, 48));
  assert.equal(count(58, 64), 0);
});

test('line weight makes a one-pixel line thicker or removes it', () => {
  const w = 21, h = 21;
  const m = Uint8Array.from({ length: w * h }, (_, i) => (i % w === 10 ? 1 : 0));
  assert.equal(inkCount(weight(m, w, h, 2)), 5 * h);
  assert.equal(inkCount(weight(m, w, h, -1)), 0);
});

test('clean-up removes specks and fills pinholes but keeps the design', () => {
  const w = 60, h = 60;
  const m = new Uint8Array(w * h);
  for (let y = 10; y < 40; y++) for (let x = 10; x < 40; x++) m[y * w + x] = 1;
  m[25 * w + 25] = 0;          // pinhole in the shape
  m[50 * w + 50] = 1;          // a speck
  const c = clean(m, w, h, 10);
  assert.equal(at(c, w, 25, 25), 1);
  assert.equal(at(c, w, 50, 50), 0);
  assert.equal(inkCount(c), 900);
});

test('mirror flips left to right', () => {
  const m = new Uint8Array([1, 0, 0, 0, 0, 1]);
  assert.deepEqual([...mirror(m, 3, 2)], [0, 0, 1, 1, 0, 0]);
});

test('large photos are shrunk to a working size', () => {
  const big = canvas(400, 200, () => 128);
  const s = shrink(big, 400, 200, 100);
  assert.deepEqual([s.width, s.height], [100, 50]);
  assert.equal(s.data[0], 128);
});

test('stencil pixels come out as ink on white or on clear', () => {
  const px = toRgba(new Uint8Array([1, 0]), [18, 18, 18], true);
  assert.deepEqual([...px], [18, 18, 18, 255, 255, 255, 255, 0]);
});
