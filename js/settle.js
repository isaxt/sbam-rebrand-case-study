/*
  Settle: draws a picture as small square cells that fall into place from the ground up.

  Mark up a canvas and this file does the rest:

    <canvas data-settle="sneaker-dark" data-from="-0.35" data-to="0.46" data-play="load"></canvas>

    data-settle   name of a file in js/cells/
    data-from     progress at the start. -0.35 is loose noise.
    data-to       progress at the end. 1.05 is fully settled.
    data-play     "scroll" (default) follows the scroll position,
                  "load" plays once, "manual" waits for Settle.set(canvas, progress)
    data-tone     "color" (default) or "white"
*/
(function () {
  'use strict';

  const TONES = {
    color: ['#0B2328', '#1E4A50', '#7FA6A6', '#E3ECE9'],
    white: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF']
  };
  const LOOSE = 0.75;          // how much of the height is still falling at once
  const PLAY_MS = 1800;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // A repeatable random number, so each cell always falls along the same path.
  function hash(x, y, k) {
    const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
    return v - Math.floor(v);
  }

  function toPixel(hex) {
    const n = parseInt(hex.slice(1), 16);
    // ImageData is read as 32-bit ABGR on little-endian machines.
    return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
  }

  // Unpack a picture once and remember it.
  const unpacked = {};
  function getPicture(name) {
    if (unpacked[name]) return unpacked[name];
    const src = (window.SBAM_CELLS || {})[name];
    if (!src) return null;

    const xs = [], ys = [], tones = [];
    for (let i = 0; i < src.cells.length; i++) {
      const code = src.cells.charCodeAt(i) - 65;
      const pair = [Math.floor(code / 5), code % 5];
      for (let j = 0; j < 2; j++) {
        if (!pair[j]) continue;
        const at = i * 2 + j;
        xs.push(at % src.cols);
        ys.push(Math.floor(at / src.cols));
        tones.push(pair[j] - 1);
      }
    }
    return (unpacked[name] = {
      src, xs, ys, tones,
      height: src.bottom - src.top,
      keep: xs.map((x, i) => hash(x, ys[i], 1)),
      drift: xs.map((x, i) => hash(x, ys[i], 2) - 0.5),
      lift: xs.map((x, i) => hash(x, ys[i], 3))
    });
  }

  function draw(canvas, progress) {
    const pic = getPicture(canvas.dataset.settle);
    if (!pic || canvas.settleProgress === progress) return;
    canvas.settleProgress = progress;

    const { gridW, gridH, offsetX, offsetY, bottom, spread } = pic.src;
    if (canvas.width !== gridW) { canvas.width = gridW; canvas.height = gridH; }
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(gridW, gridH);
    const pixels = new Uint32Array(image.data.buffer);
    const colors = (TONES[canvas.dataset.tone] || TONES.color).map(toPixel);

    for (let i = 0; i < pic.xs.length; i++) {
      let x = pic.xs[i], y = pic.ys[i];
      const heightUp = (bottom - y) / pic.height;             // 0 at the ground, 1 at the top
      const loose = Math.min((heightUp - progress) / LOOSE, 1.4);
      if (loose > 0) {
        if (pic.keep[i] < 0.06 + loose * 0.72) continue;      // not here yet
        x += Math.round(pic.drift[i] * Math.pow(loose, 1.6) * spread);
        y -= Math.round(pic.lift[i] * Math.pow(loose, 1.8) * 0.55 * pic.height);
      }
      x += offsetX;
      y += offsetY;
      if (x < 0 || y < 0 || x >= gridW || y >= gridH) continue;
      pixels[y * gridW + x] = colors[pic.tones[i]];
    }
    ctx.putImageData(image, 0, 0);
  }

  const easeOut = (t) => 1 - Math.pow(1 - t, 2.2);
  const clamp = (t) => Math.min(1, Math.max(0, t));
  const range = (canvas) => [Number(canvas.dataset.from ?? -0.35), Number(canvas.dataset.to ?? 1.05)];

  // Play once from loose to settled. onStep receives 0 to 1. Returns a stop function.
  function play(canvas, onStep) {
    const [from, to] = range(canvas);
    if (reduceMotion.matches) {
      draw(canvas, to);
      if (onStep) onStep(1);
      return () => {};
    }
    let frame, start;
    function step(now) {
      start = start ?? now;
      const t = clamp((now - start) / PLAY_MS);
      draw(canvas, from + (to - from) * easeOut(t));
      if (onStep) onStep(easeOut(t));
      if (t < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }

  /* Scroll-linked canvases. Only the ones near the screen are drawn. */
  const onScreen = new Set();
  let queued = false;

  function paint() {
    queued = false;
    const view = window.innerHeight;
    let moving = false;
    onScreen.forEach((canvas) => {
      const [from, to] = range(canvas);
      const box = canvas.getBoundingClientRect();
      // 0 when a quarter of the picture is showing, 1 once it is well up the screen.
      const target = reduceMotion.matches ? 1 : clamp((view - box.top - box.height * 0.25) / (view * 0.6));
      const now = canvas.settleNow ?? target;
      const next = Math.abs(target - now) < 0.004 || reduceMotion.matches ? target : now + (target - now) * 0.18;
      canvas.settleNow = next;
      if (next !== target) moving = true;
      draw(canvas, from + (to - from) * next);
    });
    if (moving) queue();
  }

  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }

  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)));
    queue();
  }, { rootMargin: '10% 0px' });

  function start() {
    document.querySelectorAll('canvas[data-settle]').forEach((canvas) => {
      const mode = canvas.dataset.play || 'scroll';
      if (mode === 'load') play(canvas);
      else if (mode === 'scroll') watcher.observe(canvas);
    });
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    reduceMotion.addEventListener('change', queue);
  }

  window.Settle = { set: draw, play, reduceMotion };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
