(() => {
  const opening = document.querySelector('.opening');
  const cover = document.getElementById('cover');
  const garden = document.getElementById('garden');
  const inside = document.getElementById('inside');
  const openLink = document.getElementById('open-invite');
  const music = document.getElementById('music');
  const sound = document.querySelector('.sound-control');

  let openingTimer;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function setOpen(open, animate = false) {
    clearTimeout(openingTimer);
    const playSequence = open && animate && !reducedMotion.matches;
    cover.hidden = open && !playSequence;
    cover.inert = open;
    garden.inert = !open;
    inside.hidden = !open;
    opening.classList.toggle('is-open', open);
    opening.classList.toggle('is-opening', playSequence);
    document.body.classList.toggle('cover-closed', !open);
    if (playSequence) {
      openingTimer = window.setTimeout(() => {
        cover.hidden = true;
        opening.classList.remove('is-opening');
      }, 2900);
    }
    if (open && animate) document.getElementById('garden-title').focus({preventScroll:true});
  }

  function showCover(event) {
    event.preventDefault();
    history.replaceState(null, '', location.pathname + location.search + '#invitation');
    setOpen(false);
    window.scrollTo({top:0, behavior:'instant'});
    openLink.focus({preventScroll:true});
  }
  cover.addEventListener('click', event => {
    event.preventDefault();
    setOpen(true, true);
  });
  document.querySelectorAll('.replay-link').forEach(link => link.addEventListener('click', showCover));

  function syncAnchor() {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    setOpen(Boolean(target && (inside.contains(target) || target === garden)));
    if (target) target.scrollIntoView();
  }
  syncAnchor();
  window.addEventListener('hashchange', syncAnchor);

  const panel = document.getElementById('music-panel');
  const studioPlayer = panel.querySelector('.studio-player');
  const status = panel.querySelector('.music-status');
  const instrumentalSource = music.getAttribute('src');
  let studioSource = music.dataset.studioSrc;

  function syncSoundControl() {
    let label;
    if (studioSource) {
      label = music.paused ? 'Play Mangalayam' : 'Pause Mangalayam';
      sound.setAttribute('aria-controls', music.id);
      sound.removeAttribute('aria-expanded');
    } else {
      label = 'Open music player';
      if (!panel.hidden) label = 'Close music player';
      else if (!music.paused) label = 'Pause instrumental';
      sound.setAttribute('aria-controls', panel.id);
      sound.setAttribute('aria-expanded', String(!panel.hidden));
    }
    sound.toggleAttribute('data-playing', !music.paused && panel.hidden);
    sound.setAttribute('aria-label', label);
    sound.title = label === 'Open music player' ? 'Mangalayam · Saathiya' : label;
  }
  function closePlayer() {
    studioPlayer.removeAttribute('src');
    panel.hidden = true;
    status.textContent = '';
    syncSoundControl();
    sound.focus({preventScroll:true});
  }
  music.volume = .38;
  sound.hidden = false;
  music.addEventListener('play', syncSoundControl);
  music.addEventListener('pause', syncSoundControl);
  function playStudioTrack() {
    // A fresh browser may defer audible playback until the guest taps the invitation.
    music.play().catch(syncSoundControl);
  }
  function stopAutoplayRetry() {
    document.removeEventListener('click', playStudioTrack);
  }
  if (studioSource) {
    music.src = studioSource;
    music.addEventListener('playing', stopAutoplayRetry, {once:true});
    music.addEventListener('error', () => {
      stopAutoplayRetry();
      studioSource = '';
      music.src = instrumentalSource;
      syncSoundControl();
    }, {once:true});
    document.addEventListener('click', playStudioTrack);
    syncSoundControl();
    playStudioTrack();
  }
  sound.addEventListener('click', () => {
    if (studioSource) {
      stopAutoplayRetry();
      if (music.paused) playStudioTrack();
      else music.pause();
    } else if (!music.paused) {
      music.pause();
    } else if (!panel.hidden) {
      closePlayer();
    } else {
      panel.style.top = (scrollY + sound.getBoundingClientRect().bottom + 8) + 'px';
      panel.hidden = false;
      studioPlayer.src = studioPlayer.dataset.src;
      syncSoundControl();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) closePlayer();
  });
  panel.querySelector('.instrumental-play').addEventListener('click', async () => {
    // Unload the stream before playing the invitation's offline track.
    studioPlayer.removeAttribute('src');
    try {
      await music.play();
      closePlayer();
    } catch (error) {
      if (!panel.hidden) {
        studioPlayer.src = studioPlayer.dataset.src;
        status.textContent = 'The instrumental could not play. Please try again.';
      }
    }
  });

})();
