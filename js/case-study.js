/* Case study only: the three-logo slider and the scrolling sneaker story */
(function () {
  'use strict';

  const clamp = (t, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, t));

  /* ---------- Three logos, one slider ---------- */

  // Outline of the Slam burst. Each point is [box x, box y, burst x, burst y].
  const BURST = [
    [1160, 0, 1160, 18], [1088, 0, 1088, 18], [1015, 0, 981, -117], [942, 0, 942, 18],
    [870, 0, 822, -110], [798, 0, 798, 18], [725, 0, 690, -119], [652, 0, 652, 18],
    [580, 0, 554, -113], [508, 0, 508, 18], [435, 0, 396, -134], [362, 0, 362, 18],
    [290, 0, 267, -98], [218, 0, 218, 18], [145, 0, 122, -136], [72, 0, 72, 18],
    [0, 0, -41, -78], [0, 90, 34, 90], [0, 180, -189, 199], [0, 270, 34, 270],
    [0, 360, -40, 481], [72, 360, 72, 342], [145, 360, 120, 436], [218, 360, 218, 342],
    [290, 360, 254, 439], [362, 360, 362, 342], [435, 360, 409, 453], [508, 360, 508, 342],
    [580, 360, 559, 470], [652, 360, 652, 342], [725, 360, 692, 498], [798, 360, 798, 342],
    [870, 360, 834, 483], [942, 360, 942, 342], [1015, 360, 980, 485], [1088, 360, 1088, 342],
    [1160, 360, 1160, 342]
  ];
  const BURST_W = 1160;
  const BURST_H = 360;
  const BURST_LETTERS = [
    { x: 194, rotate: -14, dy: 14, scale: 1.1, dx: -22, width: 722 },
    { x: 430, rotate: 10, dy: -18, scale: 1.04, dx: 0, width: 778 },
    { x: 675, rotate: -7, dy: 12, scale: 1.02, dx: 4, width: 778 },
    { x: 948, rotate: 5, dy: -6, scale: 1, dx: 4, width: 972 }
  ];
  // How far each Copies sheet is tossed: [rotation, x, y]
  const SHEETS = [[-15, -14, 10], [11, 8, -16], [-8, -4, 14], [6, 10, -8]];

  const burstShape = document.getElementById('burst-shape');
  const burstLetters = document.querySelectorAll('.burst-letter');
  const sheets = document.querySelectorAll('.sheet');
  const settleLogo = document.getElementById('settle-logo');
  const slider = document.getElementById('order');

  // Order spreads from right to left, so the left side is always the messier one.
  const burstMess = (x, order) => clamp((1.5 * (1 - order) - x) / 0.5);
  const sheetMess = (i, order) => clamp((1.6 * (1 - order) - i / 3) / 0.6);

  function drawLogos(order) {
    burstShape.setAttribute('d', 'M' + BURST.map(([x, y, bx, by]) => {
      const m = burstMess(x / BURST_W, order);
      return `${(x + (bx - x) * m).toFixed(1)} ${(y + (by - y) * m).toFixed(1)}`;
    }).join('L') + 'Z');

    burstLetters.forEach((el, i) => {
      const l = BURST_LETTERS[i];
      const m = burstMess(l.x / BURST_W, order);
      const scale = 0.305 * (1 + (l.scale - 1) * m);
      el.setAttribute('transform',
        `translate(${l.x + l.dx * m} ${BURST_H / 2 + l.dy * m}) rotate(${l.rotate * m}) scale(${scale}) translate(${-l.width / 2} 343)`);
    });

    sheets.forEach((el, i) => {
      const [rotate, dx, dy] = SHEETS[i];
      const m = sheetMess(i, order);
      el.setAttribute('transform',
        `translate(${118 + i * 236 + (dx + (1.5 - i) * 26) * m} ${150 + dy * m}) rotate(${rotate * m})`);
    });

    Settle.set(settleLogo, -0.35 + 1.4 * order);
  }

  let frame;
  slider.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    drawLogos(slider.value / 100);
  });

  document.getElementById('play-logos').addEventListener('click', () => {
    cancelAnimationFrame(frame);
    if (Settle.reduceMotion.matches) { slider.value = 100; drawLogos(1); return; }
    let start;
    frame = requestAnimationFrame(function step(now) {
      start = start ?? now;
      const t = clamp((now - start) / 2000);
      const order = 1 - Math.pow(1 - t, 2);
      slider.value = Math.round(order * 100);
      drawLogos(order);
      if (t < 1) frame = requestAnimationFrame(step);
    });
  });

  drawLogos(slider.value / 100);

  /* ---------- One sneaker, start to finish ---------- */

  const panel = document.getElementById('story-panel');
  const sneaker = document.getElementById('story-sneaker');
  const steps = [...document.querySelectorAll('.story-steps li')];
  const rows = [...panel.querySelectorAll('[data-from-step]')];
  const german = document.getElementById('german');
  const germanSource = document.getElementById('german-source');
  const status = document.getElementById('story-status');
  const STATUS = ['Reading 8 files', 'Filling in fields', '1 field to check', 'Live on Shopify and PrestaShop'];
  const PROGRESS = [-0.25, 0.3, 0.75, 1.05];      // how settled the sneaker is at each step
  let shown = -1;
  let settled = PROGRESS[0];

  function showStep(n) {
    if (n === shown) return;
    shown = n;
    panel.dataset.step = n;
    steps.forEach((li, i) => li.classList.toggle('current', i === n));
    rows.forEach((row) => row.classList.toggle('filled', n >= Number(row.dataset.fromStep)));
    const done = n === 3;
    german.textContent = done ? '100% Baumwolle' : 'Needs a translation';
    germanSource.textContent = done ? 'Added by you' : 'Check this';
    german.parentElement.classList.toggle('resolved', done);
    status.textContent = STATUS[n];
  }

  let queued = false;
  function updateStory() {
    queued = false;
    // On phones the panel covers the top of the screen, so steps are read lower down.
    const narrow = window.innerWidth <= 860;
    const line = window.innerHeight * (narrow ? 0.8 : 0.5);
    const centers = steps.map((li) => {
      const box = li.getBoundingClientRect();
      return narrow ? box.bottom - box.height * 0.15 : box.top + box.height / 2;
    });
    let at = 0;                                   // position between steps, 0 to 3
    for (let i = 1; i < centers.length; i++) at += clamp((line - centers[i - 1]) / (centers[i] - centers[i - 1]));
    showStep(Math.round(at));

    const i = Math.min(Math.floor(at), 2);
    const target = Settle.reduceMotion.matches ? PROGRESS[Math.round(at)] : PROGRESS[i] + (PROGRESS[i + 1] - PROGRESS[i]) * (at - i);
    settled = Math.abs(target - settled) < 0.004 || Settle.reduceMotion.matches ? target : settled + (target - settled) * 0.18;
    Settle.set(sneaker, settled);
    if (settled !== target) queueStory();
  }
  function queueStory() {
    if (!queued) { queued = true; requestAnimationFrame(updateStory); }
  }
  window.addEventListener('scroll', queueStory, { passive: true });
  window.addEventListener('resize', queueStory);
  updateStory();
})();
