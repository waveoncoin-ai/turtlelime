import { Surface, clamp, waterScale } from './surface.js';
import { canvas, root, reduce, visible, ignoresWater, soundRipple } from './shared.js';

// A software renderer only draws while ripples are on the surface. At rest
// the same responsive picture stays visible without a drawing loop.
function startFallback() {
  const poster = document.getElementById('pondPoster');
  const layer = document.createElement('canvas');
  layer.style.visibility = 'hidden';
  canvas.after(layer);
  const context = layer.getContext('2d', { willReadFrequently: true });
  if (!context) return;
  let width, height, imageUrl, grid, source, output;
  let frame = 0, last = 0, lastMove = -Infinity;

  function prepare() {
    const w = layer.clientWidth, h = layer.clientHeight;
    if (!w || !h || !poster.complete || !poster.naturalWidth) return false;
    if (w === width && h === height && imageUrl === poster.currentSrc) return true;
    width = w;
    height = h;
    imageUrl = poster.currentSrc;
    const ratio = Math.min(1, Math.sqrt(240000 / (width * height)));
    layer.width = Math.round(width * ratio);
    layer.height = Math.round(height * ratio);
    const scale = Math.max(layer.width / poster.naturalWidth, layer.height / poster.naturalHeight);
    const imageWidth = poster.naturalWidth * scale, imageHeight = poster.naturalHeight * scale;
    context.drawImage(poster, (layer.width - imageWidth) / 2, (layer.height - imageHeight) / 2, imageWidth, imageHeight);
    source = context.getImageData(0, 0, layer.width, layer.height);
    output = context.createImageData(layer.width, layer.height);
    grid = new Surface(width, height, waterScale(width, height));
    return true;
  }

  function draw(now) {
    frame = 0;
    if (!visible() || reduce.matches || !grid.remaining) {
      layer.style.visibility = 'hidden';
      return;
    }
    if (now - last >= 31) {
      grid.update(Math.min(.075, (now - last) / 1000));
      last = now;
      const w = layer.width, h = layer.height;
      const src = source.data, dst = output.data;
      const scale = waterScale(w, h) * .00013;
      for (let y = 0, i = 0; y < h; y++) {
        const row = Math.floor((1 - (y + .5) / h) * grid.h) * grid.w;
        for (let x = 0; x < w; x++, i += 4) {
          const k = 4 * (row + Math.floor(x * grid.w / w));
          const dx = grid.pixels[k] - 128, dy = grid.pixels[k + 1] - 128;
          const u = clamp(Math.round(x + dx * scale), 0, w - 1);
          const v = clamp(Math.round(y - dy * scale), 0, h - 1);
          const p = 4 * (u + v * w), shine = Math.max(0, dy - dx) * .48;
          dst[i] = src[p] + shine * .6;
          dst[i + 1] = src[p + 1] + shine;
          dst[i + 2] = src[p + 2] + shine;
          dst[i + 3] = 255;
        }
      }
      context.putImageData(output, 0, 0);
      layer.style.visibility = 'visible';
    }
    frame = requestAnimationFrame(draw);
  }

  function disturb(event) {
    if (ignoresWater(event)) return;
    const tap = event.type === 'pointerdown';
    if (!tap && event.timeStamp - lastMove < 70) return;
    if (!prepare()) return;
    lastMove = event.timeStamp;
    grid.drop(event.clientX / width, 1 - event.clientY / height, tap ? 2.8 : .87);
    soundRipple(event);
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  window.addEventListener('pointerdown', disturb, { passive: true });
  window.addEventListener('pointermove', disturb, { passive: true });
}

function startWorker() {
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  const renderingState = () => ({
    width: canvas.clientWidth, height: canvas.clientHeight, dpr: devicePixelRatio || 1,
    active: visible(), reduced: reduce.matches,
  });
  const update = () => worker.postMessage({ type: 'state', state: renderingState() });
  const resize = new ResizeObserver(update);
  const routes = new MutationObserver(update);
  let lastMove = 0;
  function disturb(event) {
    if (ignoresWater(event)) { endStroke(); return; }
    if (event.type === 'pointermove' && event.timeStamp - lastMove < 24) return;
    lastMove = event.timeStamp;
    worker.postMessage({
      type: 'disturb',
      event: { x: event.clientX, y: event.clientY, timeStamp: event.timeStamp, type: event.type },
    });
  }
  const endStroke = () => worker.postMessage({ type: 'endStroke' });
  const pointerOut = event => { if (!event.relatedTarget) endStroke(); };
  function fallback() {
    worker.terminate();
    resize.disconnect();
    routes.disconnect();
    document.removeEventListener('visibilitychange', update);
    reduce.removeEventListener('change', update);
    window.removeEventListener('pointerdown', disturb);
    window.removeEventListener('pointermove', disturb);
    window.removeEventListener('pointerout', pointerOut);
    canvas.classList.remove('is-rendering');
    startFallback();
  }
  worker.onmessage = ({ data }) => {
    if (data.type === 'ready') canvas.classList.add('is-rendering');
    if (data.type === 'poster') canvas.classList.remove('is-rendering');
    if (data.type === 'ripple') soundRipple(data.event);
    if (data.type === 'fallback') fallback();
  };
  worker.onerror = fallback;
  try {
    const surface = canvas.transferControlToOffscreen();
    worker.postMessage({ type: 'start', canvas: surface, state: renderingState() }, [surface]);
  } catch {
    fallback();
    return;
  }
  resize.observe(canvas);
  routes.observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', update);
  reduce.addEventListener('change', update);
  window.addEventListener('pointerdown', disturb, { passive: true });
  window.addEventListener('pointermove', disturb, { passive: true });
  window.addEventListener('pointerout', pointerOut);
}

let started = false;
let queued = false;
const routeChanges = new MutationObserver(schedule);
routeChanges.observe(root, { attributes: true, attributeFilter: ['class'] });
reduce.addEventListener('change', schedule);
document.addEventListener('visibilitychange', schedule);

function schedule() {
  if (started || queued || reduce.matches || !visible()) return;
  queued = true;
  // Allow the responsive poster and interface to paint before creating the
  // graphics context. Use the lightweight ripples if WebGL needs a slow driver.
  const poster = document.getElementById('pondPoster');
  poster.decode().catch(() => {}).then(() => requestAnimationFrame(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 500 });
    else start();
  }));
}

function start() {
  queued = false;
  if (started || reduce.matches || !visible()) return;
  started = true;
  routeChanges.disconnect();
  reduce.removeEventListener('change', schedule);
  document.removeEventListener('visibilitychange', schedule);
  if (canvas.transferControlToOffscreen && window.Worker) startWorker();
  else startFallback();
}

schedule();
