(() => {
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const familyScrolls = Array.from(document.querySelectorAll('.family-scroll'));
  let frame = 0;

  function updateScrolls() {
    frame = 0;
    for (const scroll of familyScrolls) {
      const stage = scroll.querySelector('.family-hanging');
      const replay = scroll.querySelector('.scroll-replay');
      const bounds = stage.getBoundingClientRect();
      const visiblePage = bounds.height > 0;
      const useStatic = motionPreference.matches;
      scroll.toggleAttribute('data-falling', visiblePage && !useStatic);
      scroll.toggleAttribute('data-reduced', visiblePage && useStatic);
      if (useStatic && visiblePage) {
        if (!scroll.hasAttribute('data-replaying')) scroll.classList.remove('has-fallen');
        replay.hidden = false;
        continue;
      }
      if (!visiblePage || bounds.top >= window.innerHeight) {
        scroll.classList.remove('has-fallen');
        replay.hidden = true;
        continue;
      }
      const onScreen = Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0);
      if (onScreen >= bounds.height * .35) scroll.classList.add('has-fallen');
    }
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(updateScrolls);
  }

  for (const scroll of familyScrolls) {
    const replay = scroll.querySelector('.scroll-replay');
    const roller = scroll.querySelector('.bottom-roll');
    roller.addEventListener('animationend', event => {
      if (event.animationName !== 'spindle-fall') return;
      scroll.removeAttribute('data-replaying');
      if (motionPreference.matches) scroll.classList.remove('has-fallen');
      replay.hidden = false;
    });
    replay.addEventListener('click', () => {
      scroll.toggleAttribute('data-replaying', motionPreference.matches);
      scroll.classList.remove('has-fallen');
      roller.getBoundingClientRect(); // Commit the previous animation's removal before replaying.
      scroll.classList.add('has-fallen');
    });
  }
  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  motionPreference.addEventListener('change', scheduleUpdate);
  // Opening the cover or following a hash changes layout even if the document does not scroll.
  if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(document.querySelector('#inside'));
  scheduleUpdate();

  const plaques = document.querySelector('.date-plaques');
  const reveal = document.querySelector('.reveal-date');
  const announcement = document.querySelector('.date-announcement');
  if (!plaques || !reveal || !announcement) return;

  const spokenDate = announcement.textContent.trim();
  announcement.textContent = '';
  plaques.classList.add('is-sealed');
  reveal.hidden = false;

  reveal.addEventListener('click', () => {
    reveal.setAttribute('aria-disabled', 'true');
    plaques.classList.remove('is-sealed');
    plaques.classList.add('is-rolling');

    const finish = () => {
      const moveFocus = document.activeElement === reveal;
      reveal.hidden = true;
      if (moveFocus) reveal.closest('section').focus({ preventScroll: true });
      announcement.textContent = spokenDate;
    };
    if (motionPreference.matches) finish();
    else window.setTimeout(finish, 1700);
  }, { once: true });
})();
