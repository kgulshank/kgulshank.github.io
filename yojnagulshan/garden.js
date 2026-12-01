(() => {
  const garden = document.getElementById('garden');
  const art = garden.querySelector('.mandap-art img');
  const canvas = garden.querySelector('.garden-motion');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx) return;

  const interval = 1000 / 30;
  let visible = false;
  let request = 0;
  let started = 0;
  let elapsed = 0;
  let lastPaint = -Infinity;
  let birdStart;

  function resize() {
    if (!art.naturalWidth || !garden.clientWidth) return;
    // Match the centered object-fit crop on both the still and the overlay.
    const cover = Math.max(garden.clientWidth / art.naturalWidth, garden.clientHeight / art.naturalHeight);
    const density = Math.min(1, cover * (window.devicePixelRatio || 1));
    const width = Math.round(art.naturalWidth * density);
    const height = Math.round(art.naturalHeight * density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function clear() {
    const width = art.naturalWidth;
    const height = art.naturalHeight;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
  }

  function paintPerch() {
    if (!art.naturalWidth || !art.complete || !visible || garden.inert) return;
    resize();
    clear();
    window.paintGardenParrots?.(ctx, art, 30, art.naturalHeight > art.naturalWidth);
  }

  function paint(now) {
    request = requestAnimationFrame(paint);
    if (now - lastPaint < interval - 1 || !art.complete || !art.naturalWidth) return;
    lastPaint = now;
    const seconds = (elapsed + now - started) / 1000;
    const portrait = art.naturalHeight > art.naturalWidth;
    clear();
    for (const render of [window.paintGardenSky, window.paintGardenDetails, window.paintGardenGarlands]) {
      if (!render) continue;
      ctx.save();
      render(ctx, art, seconds, portrait);
      ctx.restore();
    }
    if (birdStart === undefined || garden.closest('.opening').classList.contains('is-opening')) birdStart = seconds;
    window.paintGardenParrots?.(ctx, art, seconds - birdStart, portrait);
  }

  function update() {
    if (visible && !garden.inert && !document.hidden && !reduced.matches) {
      if (!request) {
        resize();
        started = performance.now();
        lastPaint = -Infinity;
        request = requestAnimationFrame(paint);
      }
    } else {
      if (request) {
        elapsed += performance.now() - started;
        cancelAnimationFrame(request);
        request = 0;
      }
      if (garden.inert) birdStart = undefined;
      if (reduced.matches) paintPerch();
    }
  }

  function refreshSize() {
    resize();
    if (reduced.matches) paintPerch();
  }
  art.addEventListener('load', refreshSize);
  new ResizeObserver(refreshSize).observe(garden);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(garden);
  new MutationObserver(update).observe(garden, {attributes:true, attributeFilter:['inert']});
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  window.paintGardenParrots?.ready?.then(() => { if (reduced.matches) paintPerch(); });
})();
