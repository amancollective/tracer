// Tracer's screen. The image work lives in lib/, which the tests also use.
import { makeStencil, DEFAULTS } from './lib/stencil.js';
import { toRgba, shrink } from './lib/image.js';
import { sizeFor, pixelsFor, fits, label, toCm, fromCm, PAPER } from './lib/size.js';
import { setDpi } from './lib/png.js';

const $ = (s) => document.querySelector(s);
const WORK_MAX = 1100;     // preview size, longest side in pixels
const PRINT_DPI = 300;
const OUT_MAX = 4000;      // cap for downloads and printing

let source = null;         // { canvas, width, height } at full size
let work = null;           // { data, width, height } shrunk for the preview
let current = null;        // last stencil for the preview
let timer = 0;

const sliders = ['detail', 'darkness', 'weight', 'smooth', 'clean', 'brightness', 'contrast'];

// ---------- Loading a photo ----------

$('#choose').addEventListener('click', () => $('#pick').click());
$('#pick').addEventListener('change', (e) => { if (e.target.files[0]) loadFile(e.target.files[0]); e.target.value = ''; });
const stage = $('#stage');
stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('over'); });
stage.addEventListener('dragleave', () => stage.classList.remove('over'));
stage.addEventListener('drop', (e) => {
  e.preventDefault(); stage.classList.remove('over');
  const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
  if (f) loadFile(f);
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());
window.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) loadFile(item.getAsFile());
});
$('#sample').addEventListener('click', () => useCanvas(sampleDrawing()));

async function loadFile(file) {
  try {
    const bmp = await decode(file);
    const c = document.createElement('canvas');
    const s = Math.min(1, OUT_MAX / Math.max(bmp.naturalWidth || bmp.width, bmp.naturalHeight || bmp.height));
    c.width = Math.round((bmp.naturalWidth || bmp.width) * s); c.height = Math.round((bmp.naturalHeight || bmp.height) * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    useCanvas(c);
  } catch {
    alertBox('That file couldn\'t be opened as a picture. Try a JPG or PNG.');
  }
}

// Browsers turn phone photos the right way up when decoding; older ones need the <img> route.
async function decode(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall through */ }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

function useCanvas(c) {
  source = { canvas: c, width: c.width, height: c.height };
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  work = shrink(px, c.width, c.height, WORK_MAX);
  const photo = $('#photo');
  photo.width = work.width; photo.height = work.height;
  photo.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(work.data), work.width, work.height), 0, 0);
  $('#canvases').classList.add('has-image');
  for (const id of ['print', 'png', 'png-clear']) $('#' + id).disabled = false;
  update();
  updateSize();
}

// ---------- Settings ----------

const options = () => ({
  style: document.querySelector('input[name=style]:checked').value,
  mirror: $('#mirror').checked,
  ...Object.fromEntries(sliders.map((id) => [id, Number($('#' + id).value)])),
});

for (const id of sliders) $('#' + id).addEventListener('input', schedule);
$('#mirror').addEventListener('change', update);
for (const r of document.querySelectorAll('input[name=style]')) r.addEventListener('change', () => { showSliders(); update(); });
$('#reset').addEventListener('click', () => {
  for (const id of sliders) $('#' + id).value = DEFAULTS[id];
  $('#mirror').checked = false;
  update();
});
function showSliders() {
  const style = options().style;
  for (const el of document.querySelectorAll('.slider[data-for]')) el.hidden = !el.dataset.for.split(' ').includes(style);
}
showSliders();

for (const r of document.querySelectorAll('input[name=view]')) r.addEventListener('change', () => { $('#canvases').dataset.view = r.value; });
$('#canvases').dataset.view = 'stencil';

function schedule() { clearTimeout(timer); timer = setTimeout(update, 60); }

function update() {
  if (!work) return;
  current = makeStencil(work.data, work.width, work.height, options());
  const c = $('#stencil');
  c.width = current.width; c.height = current.height;
  c.getContext('2d').putImageData(new ImageData(toRgba(current.mask), current.width, current.height), 0, 0);
}

// ---------- Size, print and download ----------

$('#width').addEventListener('input', updateSize);
$('#paper').addEventListener('change', updateSize);
$('#unit').addEventListener('change', () => {
  const unit = $('#unit').value;
  const cm = toCm(Number($('#width').value), unit === 'cm' ? 'in' : 'cm');
  $('#width').value = Math.round(fromCm(cm, unit) * 10) / 10;
  updateSize();
});

function sizeCm() {
  const wCm = toCm(Number($('#width').value) || 0, $('#unit').value);
  return source ? sizeFor(wCm, source.width, source.height) : { w: wCm, h: wCm };
}

function updateSize() {
  const m = $('#measure');
  if (!source) { m.textContent = ''; return; }
  const { w, h } = sizeCm();
  const way = fits(w, h, $('#paper').value);
  m.textContent = `${label(w, h, $('#unit').value)}${way === 'landscape' ? ', printed sideways' : ''}`;
  m.classList.toggle('warn', !way);
  if (!way) m.textContent += ` is bigger than ${PAPER[$('#paper').value].name}. Make it smaller, or print it in pieces.`;
  $('#print').disabled = !way;
}

/** Make the stencil again at print resolution, so lines stay sharp at any size. */
function fullSize() {
  const { w } = sizeCm();
  const target = Math.min(OUT_MAX, Math.max(200, pixelsFor(w, PRINT_DPI)));
  const s = target / source.width;
  const c = document.createElement('canvas');
  c.width = Math.round(source.width * s); c.height = Math.round(source.height * s);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source.canvas, 0, 0, c.width, c.height);
  const st = makeStencil(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, options());
  return { st, dpi: Math.round(c.width / (w / 2.54)) };
}

async function pngBytes(transparent) {
  const { st, dpi } = fullSize();
  const c = document.createElement('canvas');
  c.width = st.width; c.height = st.height;
  c.getContext('2d').putImageData(new ImageData(toRgba(st.mask, [18, 18, 18], transparent), st.width, st.height), 0, 0);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  return setDpi(new Uint8Array(await blob.arrayBuffer()), dpi);
}

async function download(transparent) {
  const bytes = await pngBytes(transparent);
  const { w, h } = sizeCm();
  const name = `stencil-${label(w, h, $('#unit').value).replace(/ × /, 'x').replace(/\s/g, '')}${transparent ? '-clear' : ''}.png`;
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
$('#png').addEventListener('click', () => download(false));
$('#png-clear').addEventListener('click', () => download(true));

$('#print').addEventListener('click', async () => {
  const bytes = await pngBytes(false);
  const { w, h } = sizeCm();
  const paper = $('#paper').value;
  const way = fits(w, h, paper);
  const p = PAPER[paper];
  const [pw, ph] = way === 'landscape' ? [p.h, p.w] : [p.w, p.h];
  $('#page-size').textContent = `@page { size: ${pw}cm ${ph}cm; margin: 10mm; }`;
  const img = $('#print-img');
  img.style.width = `${w}cm`; img.style.height = `${h}cm`;
  img.src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
  await img.decode();
  window.print();
});

function alertBox(text) {
  const empty = $('#empty');
  $('#canvases').classList.remove('has-image');
  empty.querySelector('p:nth-child(2)').textContent = text;
}

// ---------- Sample ----------

/** A simple drawing to try the tool with: a shaded heart and a banner. */
function sampleDrawing() {
  const c = document.createElement('canvas');
  c.width = 900; c.height = 800;
  const g = c.getContext('2d');
  g.fillStyle = '#f2efe9'; g.fillRect(0, 0, 900, 800);
  const grad = g.createRadialGradient(360, 300, 30, 450, 420, 360);
  grad.addColorStop(0, '#c9c4bc'); grad.addColorStop(0.6, '#6d6660'); grad.addColorStop(1, '#2a2522');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(450, 690);
  g.bezierCurveTo(130, 480, 120, 250, 280, 190);
  g.bezierCurveTo(370, 160, 430, 220, 450, 280);
  g.bezierCurveTo(470, 220, 530, 160, 620, 190);
  g.bezierCurveTo(780, 250, 770, 480, 450, 690);
  g.fill();
  g.lineWidth = 7; g.strokeStyle = '#1a1714'; g.stroke();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1714'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(150, 410); g.lineTo(750, 410); g.lineTo(720, 455); g.lineTo(750, 500); g.lineTo(150, 500); g.lineTo(180, 455); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = '#1a1714'; g.font = 'bold 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('TRUE', 450, 458);
  return c;
}
