/* Case study only: the scrolling sneaker story */
(function () {
  'use strict';

  const clamp = (t, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, t));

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
