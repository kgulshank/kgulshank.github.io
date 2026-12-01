(() => {
  const art = document.querySelector('.pavilion-art');
  const film = art.querySelector('.pavilion-film');
  const flightSource = film.getAttribute('src');
  const image = art.querySelector('img');
  const roof = art.querySelector('.pavilion-roof');
  const canvas = art.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const perchedPoster = film.poster;

  // Begin the flight on the empty roof. The accessible still shows the chosen
  // artwork with the peacock already perched on the upper stone ledge.
  function setPoster() {
    film.poster = reduced.matches ? perchedPoster : image.src;
  }
  setPoster();

  let inView = false;
  let roofRatio = 0;
  let completed = false;
  let filmFailed = false;
  let playRequest = 0;
  let requestingPlay = false;
  let layers;
  let preparingCanvas;
  let frame = 0;
  let lastPaint;
  let seconds = 0;

  function canPlay() {
    return !document.hidden && inView && roofRatio >= .4 && !reduced.matches;
  }

  // Load the ambient layers while the flight plays so the scenery can carry
  // on at the film's final timestamp without waiting for images to decode.
  function prepareCanvas() {
    if (!ctx || preparingCanvas) return;
    preparingCanvas = (async () => {
      image.loading = 'eager';
      await image.decode();
      const fx = window.PavilionMotion;
      const [peacock, ...scenery] = await Promise.allSettled(
        [fx.peacock, fx.sky, fx.water, fx.details, fx.bells].map(async create => create(image))
      );
      if (peacock.status === 'fulfilled') {
        layers = {bird:peacock.value, scenery:scenery
          .filter(effect => effect.status === 'fulfilled').map(effect => effect.value)};
        update();
      }
    })().catch(() => {}); // Keep the film or its poster if the canvas cannot render.
  }

  function stopCanvas() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastPaint = undefined;
  }

  function paintCanvas(now) {
    frame = 0;
    if (!inView || document.hidden || (!completed && !canPlay())) return;
    if (lastPaint === undefined || now - lastPaint >= 1000 / 30 - 1) {
      if (lastPaint !== undefined) seconds += (now - lastPaint) / 1000;
      lastPaint = now;
      const width = Math.min(1500, Math.round(art.clientWidth * Math.min(2, devicePixelRatio || 1)));
      if (width && canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round(width * 927 / 1500);
      }
      ctx.setTransform(canvas.width / 1500, 0, 0, canvas.height / 927, 0, 0);
      ctx.clearRect(0, 0, 1500, 927);
      for (const render of layers.scenery) {
        ctx.save();
        render(ctx, seconds);
        ctx.restore();
      }
      ctx.save();
      layers.bird(ctx, seconds);
      ctx.restore();
      art.classList.add('show-canvas');
      if (seconds >= layers.bird.perchedAt) completed = true;
    }
    frame = requestAnimationFrame(paintCanvas);
  }

  function pauseFilm() {
    if (!requestingPlay && film.paused) return;
    playRequest++;
    requestingPlay = false;
    film.pause();
  }

  function useCanvas() {
    if (filmFailed) return;
    seconds = film.currentTime;
    filmFailed = true;
    pauseFilm();
    // Discard the failed media resource so reduced-motion guests still see the
    // poster even when a decoder error happened partway through the film.
    film.removeAttribute('src');
    film.load();
    update();
  }

  function playFilm() {
    if (requestingPlay || !film.paused) return;
    const ticket = ++playRequest;
    requestingPlay = true;
    film.play().then(() => {
      if (ticket !== playRequest) return;
      requestingPlay = false;
    }).catch(error => {
      if (ticket !== playRequest) return;
      requestingPlay = false;
      if (error.name !== 'AbortError') useCanvas();
    });
  }

  function update() {
    if (!inView || document.hidden || reduced.matches) {
      pauseFilm();
      stopCanvas();
      return;
    }
    if (!completed && !filmFailed) {
      if (canPlay()) playFilm();
      else pauseFilm();
      return;
    }
    if (!completed && !canPlay()) {
      stopCanvas();
      return;
    }
    prepareCanvas();
    if (layers && !frame) frame = requestAnimationFrame(paintCanvas);
  }

  function rewind() {
    pauseFilm();
    stopCanvas();
    completed = false;
    seconds = 0;
    filmFailed = false;
    art.classList.remove('show-canvas');
    if (film.getAttribute('src') !== flightSource) film.setAttribute('src', flightSource);
    film.load();
  }

  film.addEventListener('playing', prepareCanvas, {once:true});
  film.addEventListener('ended', () => {
    completed = true;
    seconds = film.currentTime;
    update();
  });
  film.addEventListener('error', () => { if (film.error) useCanvas(); });
  if (film.error) useCanvas();
  new IntersectionObserver(([entry]) => {
    roofRatio = entry.intersectionRatio;
    update();
  }, {threshold:[0, .4]}).observe(roof);
  new IntersectionObserver(([entry]) => {
    const visible = entry.isIntersecting && entry.intersectionRect.height > 0;
    if (inView && !visible && completed) {
      rewind();
    }
    inView = visible;
    update();
  }).observe(art);
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', () => {
    setPoster();
    rewind();
    update();
  });
})();
