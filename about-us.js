// Only play the entrance once. Content remains visible without motion or JavaScript.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entrance.unobserve(entry.target);
      entry.target.animate(
        [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
        { duration: 550, easing: 'ease-out' }
      );
    }
  });
  document.querySelectorAll('.story-row, .about-cta').forEach(element => entrance.observe(element));
}
