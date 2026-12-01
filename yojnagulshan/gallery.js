(() => {
  const gallery = document.querySelector('.portrait-gallery');
  if (!gallery) return;
  const stage = gallery.querySelector('.gallery-stage');
  const viewport = gallery.querySelector('.gallery-viewport');
  const items = [...gallery.querySelectorAll('.gallery-track > li')];
  const frames = items.map(item => item.querySelector('.gallery-hanging'));
  const next = gallery.querySelector('[data-gallery-next]');
  const previous = gallery.querySelector('[data-gallery-back]');
  const counter = gallery.querySelector('.gallery-counter');
  const navigation = gallery.querySelector('.gallery-navigation');
  const carouselLabel = viewport.getAttribute('aria-label');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const positions = frames.map(() => ({angle: 0, speed: 0}));

  const firstChat = gallery.querySelector('.chat-messages');
  if (firstChat && !reducedMotion.matches && 'IntersectionObserver' in window) {
    firstChat.classList.add('chat-waiting');
    const arrival = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .6) return;
      firstChat.classList.replace('chat-waiting', 'chat-arrived');
      arrival.disconnect();
    }, {threshold: .6});
    arrival.observe(firstChat);
  }

  let stops = [0];
  let boundsByFrame = [];
  const pavilion = document.getElementById('pavilion');
  let travel = 0;
  let maximum = 0;
  let stickyTop = 0;
  let guided = false;
  let stageWasVisible = false;
  let lastWritten = 0;
  let lastPaint = 0;
  let previousTime = 0;
  let pendingFrame = 0;
  let drag = null;
  let requested = null;

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const maximumIndex = () => stops.length - 1;
  function currentIndex() {
    const current = viewport.scrollLeft;
    return stops.reduce((closest, stop, index) =>
      Math.abs(stop - current) < Math.abs(stops[closest] - current) ? index : closest, 0);
  }
  const startY = () => window.scrollY + gallery.getBoundingClientRect().top - stickyTop;

  function updateCounter() {
    const left = viewport.scrollLeft;
    previous.disabled = left < 1;
    next.disabled = left >= maximum - 1;
    const right = left + viewport.clientWidth;
    const first = boundsByFrame.findIndex(box => box.center >= left);
    const last = boundsByFrame.findLastIndex(box => box.center <= right);
    const label = (last > first ? (first + 1) + '–' + (last + 1) : (first + 1)) + ' / ' + items.length;
    if (counter.textContent !== label) counter.textContent = label;
  }

  function schedulePaint() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(paint);
  }

  function paint(time) {
    pendingFrame = 0;
    if (pavilion && !reducedMotion.matches) {
      const box = pavilion.getBoundingClientRect();
      if (box.bottom >= 0 && box.top <= innerHeight) {
        const progress = clamp((innerHeight - box.top) / (innerHeight + box.height), 0, 1);
        pavilion.style.setProperty('--pavilion-drift', (3 - 6 * progress).toFixed(2) + '%');
      }
    }
    if (!maximum) return;
    const stageBounds = stage.getBoundingClientRect();
    const stageVisible = stageBounds.bottom > 0 && stageBounds.top < innerHeight;
    if (guided && (stageVisible || stageWasVisible)) {
      // A vertical pixel advances the rail one horizontal pixel. Native page
      // scrolling releases the sticky stage at either end, even on a fast fling.
      const mapped = clamp((window.scrollY - startY()) * maximum / travel, 0, maximum);
      if (Math.abs(viewport.scrollLeft - mapped) > .75) {
        viewport.scrollLeft = mapped;
        lastWritten = viewport.scrollLeft;
      }
    }
    stageWasVisible = stageVisible;
    const position = viewport.scrollLeft;
    if (position !== lastPaint && !reducedMotion.matches) {
      stage.style.setProperty('--wall-y', (42 + 16 * position / maximum).toFixed(2) + '%');
    }
    updateCounter();
    if (requested !== null && Math.abs(position - stops[requested]) < 2) requested = null;

    if (!reducedMotion.matches) {
      const delta = clamp(position - lastPaint, -100, 100);
      const dt = clamp((time - previousTime) / 16.667, .25, 1.8);
      let moving = false;
      frames.forEach((frame, i) => {
        const state = positions[i];
        const length = boundsByFrame[i].cord / 118;
        state.speed -= delta * .018 / length + state.angle * .047 / length * dt;
        state.speed *= Math.pow(.83, dt);
        state.angle = clamp(state.angle + state.speed * dt, -10, 10);
        if (Math.abs(state.angle) + Math.abs(state.speed) < .045 && !delta) {
          if (frame.style.transform) {
            frame.style.removeProperty('transform');
            frame.style.removeProperty('--glint');
          }
          state.angle = state.speed = 0;
          return;
        }
        moving = true;
        frame.style.transform = 'rotateZ(' + state.angle.toFixed(2) + 'deg) rotateY(' + (state.angle * 1.9).toFixed(2) + 'deg)';
        frame.style.setProperty('--glint', (50 + state.angle * 4) + '%');
      });
      if (moving) schedulePaint();
    }
    lastPaint = position;
    previousTime = time;
  }

  function measure() {
    if (!viewport.clientWidth) return;
    // Opening a bookmarked section can precede the first measurement. If
    // that section is already aligned, keep it there as the sticky rail grows.
    const anchor = location.hash && document.getElementById(location.hash.slice(1));
    const afterGallery = anchor && (gallery.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING)
      && !gallery.contains(anchor);
    const nearPageEnd = Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 2;
    const preserveAnchor = afterGallery && (Math.abs(anchor.getBoundingClientRect().top) < 2
      || (nearPageEnd && anchor.getBoundingClientRect().top < innerHeight));
    const oldHeight = gallery.offsetHeight;
    maximum = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const firstLeft = items[0].offsetLeft;
    boundsByFrame = items.map(item => ({
      center: item.offsetLeft + item.offsetWidth / 2,
      cord: parseFloat(item.style.getPropertyValue('--cord'))
    }));
    stops = [...new Set(items.map(item => Math.min(maximum, item.offsetLeft - firstLeft)).concat(maximum))];
    requested = null;
    travel = maximum;
    stickyTop = Math.min(0, window.innerHeight - stage.offsetHeight);
    guided = maximum > 0 && !reducedMotion.matches;
    gallery.style.setProperty('--stage-top', stickyTop + 'px');
    gallery.style.setProperty('--stage-height', stage.offsetHeight + 'px');
    gallery.style.setProperty('--rail-travel', travel + 'px');
    gallery.classList.toggle('is-guided', guided);
    navigation.hidden = maximum === 0;
    viewport.tabIndex = maximum ? 0 : -1;
    viewport.setAttribute('aria-label', maximum ? carouselLabel : 'Wedding album');
    if (maximum) viewport.setAttribute('aria-roledescription', 'carousel');
    else viewport.removeAttribute('aria-roledescription');
    updateCounter();
    const instruction = guided ? 'Scroll or swipe' : 'Swipe';
    const hint = gallery.querySelector('.gallery-instruction');
    if (hint.textContent !== instruction) hint.textContent = instruction;
    if (!maximum || reducedMotion.matches) {
      frames.forEach((frame, index) => {
        positions[index].angle = positions[index].speed = 0;
        frame.style.removeProperty('transform');
        frame.style.removeProperty('--glint');
      });
    }
    if (preserveAnchor && oldHeight !== gallery.offsetHeight) {
      anchor.scrollIntoView({behavior: 'instant'});
    }
    schedulePaint();
  }

  function moveRail(left, smooth) {
    const position = clamp(left, 0, maximum);
    const behavior = smooth && !reducedMotion.matches ? 'smooth' : 'instant';
    if (guided) {
      window.scrollTo({top: startY() + position * travel / maximum, behavior});
    } else {
      viewport.scrollTo({left: position, behavior});
    }
    schedulePaint();
  }

  function select(index) {
    requested = clamp(index, 0, maximumIndex());
    moveRail(stops[requested], true);
  }
  previous.addEventListener('click', () => select((requested ?? currentIndex()) - 1));
  next.addEventListener('click', () => select((requested ?? currentIndex()) + 1));
  viewport.addEventListener('keydown', event => {
    if (!maximum) return;
    const index = requested ?? currentIndex();
    const destinations = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: maximumIndex()};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    select(destinations[event.key]);
  });

  viewport.addEventListener('scroll', () => {
    // Sideways trackpad and touch gestures scroll the native overflow area.
    // Match the document position so the next vertical gesture continues there.
    const pinProgress = window.scrollY - startY();
    if (guided && pinProgress >= -1 && pinProgress <= travel + 1
        && Math.abs(viewport.scrollLeft - lastWritten) > .75) {
      requested = null;
      lastWritten = viewport.scrollLeft;
      moveRail(lastWritten, false);
    }
    schedulePaint();
  }, {passive: true});

  viewport.addEventListener('pointerdown', event => {
    requested = null;
    if (!maximum || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, left: viewport.scrollLeft};
    viewport.classList.add('is-dragging');
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (drag && drag.id === event.pointerId) moveRail(drag.left + drag.x - event.clientX, false);
  });
  function finishDrag() {
    if (!drag) return;
    drag = null;
    viewport.classList.remove('is-dragging');
  }
  viewport.addEventListener('lostpointercapture', finishDrag);
  viewport.addEventListener('pointerup', finishDrag);
  window.addEventListener('scroll', schedulePaint, {passive: true});
  window.addEventListener('resize', measure);
  reducedMotion.addEventListener('change', measure);
  const bounds = new ResizeObserver(measure);
  bounds.observe(stage);
  bounds.observe(viewport);
  gallery.querySelector('.gallery-controls').hidden = false;
  measure();
})();
