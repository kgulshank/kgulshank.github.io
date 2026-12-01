(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const painters = {vivaah:window.paintVivaah, reception:window.paintReception};

  for (const canvas of document.querySelectorAll('.function-motion')) {
    const card = canvas.closest('.function-card');
    const image = card.querySelector('.function-art');
    const paint = painters[canvas.dataset.scene];
    const ctx = canvas.getContext('2d');
    if (!paint || !ctx) continue;

    let visible = false;
    let frame = 0;
    let elapsed = 0;
    let started = 0;
    let lastPaint = -Infinity;

    function sizeCanvas() {
      if (!image.naturalWidth) return;
      const scale = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight);
      const density = Math.min(1, scale * (devicePixelRatio || 1));
      const width = Math.round(image.naturalWidth * density);
      const height = Math.round(image.naturalHeight * density);
      if (width && (width !== canvas.width || height !== canvas.height)) {
        canvas.width = width;
        canvas.height = height;
      }
    }

    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (now - lastPaint < 1000 / 30 - 1) return;
      lastPaint = now;
      ctx.setTransform(canvas.width / image.naturalWidth, 0, 0, canvas.height / image.naturalHeight, 0, 0);
      ctx.clearRect(0, 0, image.naturalWidth, image.naturalHeight);
      ctx.save();
      const wholeFrame = paint(ctx, image, (elapsed + now - started) / 1000);
      ctx.restore();
      card.classList.toggle('has-motion-frame', wholeFrame === true);
    }

    function update() {
      if (visible && !document.hidden && !reduced.matches && image.complete && image.naturalWidth) {
        if (!frame) {
          sizeCanvas();
          started = performance.now();
          lastPaint = -Infinity;
          frame = requestAnimationFrame(draw);
        }
      } else {
        if (frame) {
          elapsed += performance.now() - started;
          cancelAnimationFrame(frame);
          frame = 0;
        }
        if (reduced.matches) {
          card.classList.remove('has-motion-frame');
          ctx.setTransform(1,0,0,1,0,0);
          ctx.clearRect(0,0,canvas.width,canvas.height);
        }
      }
    }

    new ResizeObserver(sizeCanvas).observe(image);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(image);
    image.addEventListener('load', update);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
  }
})();
