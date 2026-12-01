(() => {
  const cards = document.querySelectorAll('.function-card');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => {
        entry.target.classList.remove('awaiting');
        observer.unobserve(entry.target);
      });
    }, {threshold: .12});
    cards.forEach(card => { card.classList.add('awaiting'); observer.observe(card); });
  }
})();
