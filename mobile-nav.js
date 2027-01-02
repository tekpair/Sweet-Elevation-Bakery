// Derive the tabs from each page's existing links, including external destinations.
(() => {
  const header = document.querySelector('header');
  const desktop = header.querySelector('nav');
  const small = matchMedia('(max-width: 840px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse) and (hover: none)');
  const viewport = window.visualViewport;
  let tabs;
  let scrollAnchor = 0;

  function buildTabs() {
    const bar = desktop.cloneNode(true);
    bar.className = 'mobile-tabs';
    const quote = bar.querySelector('[href="get-a-quote.html"]');
    quote.className = 'quote-tab';
    bar.querySelector('[href="about-us.html"]').before(quote);
    if (document.querySelector('#cake-form, #checkout-form')) quote.setAttribute('aria-current', 'location');

    // Draw on a 28px grid so circular backgrounds never dictate the glyph proportions.
    const icons = {
      'Events': '<rect x="3" y="5" width="22" height="20" rx="5"/><path d="M9 3v5m10-5v5M3 11h22"/><g fill="currentColor" stroke="none"><circle cx="9" cy="16" r="1.25"/><circle cx="14" cy="16" r="1.25"/><circle cx="19" cy="16" r="1.25"/><circle cx="9" cy="20" r="1.25"/><circle cx="14" cy="20" r="1.25"/></g>',
      'Classes': '<path d="M6 16.5a5.25 5.25 0 0 1 2.5-10 6 6 0 0 1 11 0 5.25 5.25 0 0 1 2.5 10V22a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2ZM6 20h16M11 16l-1-3m7 3 1-3"/>',
      'Wholesale': '<path d="M12.5 3.1a3.3 3.3 0 0 1 3 0l7.4 3.8A3 3 0 0 1 24.5 9.6v8.8a3 3 0 0 1-1.6 2.7l-7.4 3.8a3.3 3.3 0 0 1-3 0l-7.4-3.8a3 3 0 0 1-1.6-2.7V9.6a3 3 0 0 1 1.6-2.7ZM4 8l10 5.3L24 8M14 13.3V25M9 5l10.3 5.5v4"/>',
      'Get a Quote': '<path stroke-width="3" d="M20.2 8.3C19.2 6.4 16.9 5 14 5c-3.5 0-6 1.8-6 4.4 0 6.7 12.4 2.6 12.4 9.1 0 2.7-2.7 4.5-6.4 4.5-3 0-5.5-1.3-6.7-3.6M14 2v3m0 18v3"/>',
      'About Us': '<path d="M14 24C11.5 22.2 3 16.2 3 10.1a6 6 0 0 1 11-3.4 6 6 0 0 1 11 3.4C25 16.2 16.5 22.2 14 24Z"/>',
      'Portfolio': '<rect x="6.5" y="3" width="18.5" height="18" rx="4"/><path d="M3 8v12a5 5 0 0 0 5 5h12M7 17l3.6-3.6a1.8 1.8 0 0 1 2.6 0l2.1 2.1 4.1-4.1a1.8 1.8 0 0 1 2.6 0l3 3"/><circle cx="12" cy="8.5" r="1.6" fill="currentColor" stroke="none"/>',
      'Charcuterie': '<path d="M3 13 16 4c4.5.7 8 4 9 9v2a2.5 2.5 0 0 0 0 5v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 13h22M15 9h2"/><circle cx="9" cy="18" r="1.7"/><circle cx="17" cy="17.5" r="1.3" stroke="none" fill="currentColor"/>'
    };
    for (const link of bar.children) {
      const label = link.textContent.trim();
      link.setAttribute('aria-label', label);
      link.innerHTML = '<span aria-hidden="true"><svg viewBox="-2 -2 32 32">' + icons[label] + '</svg></span>';
    }
    return bar;
  }

  // Ignore elastic overscroll and tiny reversals as a swipe slows down.
  function scrollPosition() {
    const root = document.documentElement;
    const maxY = root.scrollHeight - root.clientHeight;
    return { y: Math.max(0, Math.min(window.scrollY, maxY)), maxY };
  }

  function revealTabs() {
    tabs.classList.remove('is-away');
    scrollAnchor = scrollPosition().y;
  }

  function followScroll() {
    const { y, maxY } = scrollPosition();
    if (tabs.hidden || tabs.matches(':focus-within') || y <= 12 || maxY - y <= 2) {
      revealTabs();
      return;
    }

    if (tabs.classList.contains('is-away')) {
      scrollAnchor = Math.max(scrollAnchor, y);
      if (scrollAnchor - y >= 6) revealTabs();
    } else {
      scrollAnchor = Math.min(scrollAnchor, y);
      if (y - scrollAnchor >= 16) {
        tabs.classList.add('is-away');
        scrollAnchor = y;
      }
    }
  }

  function syncKeyboard() {
    // The software keyboard shrinks the visual viewport on iOS and Android.
    const typing = document.activeElement.matches('input, textarea, [contenteditable="true"]');
    tabs.hidden = typing && viewport && innerHeight - viewport.height * viewport.scale > 100;
  }

  function syncNavigation() {
    if (small.matches) {
      tabs ??= buildTabs();
      desktop.replaceWith(tabs);
      revealTabs();
      window.addEventListener('scroll', followScroll, { passive: true });
      window.addEventListener('pageshow', revealTabs);
      tabs.addEventListener('focusin', revealTabs);
      syncKeyboard();
      viewport?.addEventListener('resize', syncKeyboard);
      document.addEventListener('focusin', syncKeyboard);
    } else if (tabs) {
      tabs.replaceWith(desktop);
      window.removeEventListener('scroll', followScroll);
      window.removeEventListener('pageshow', revealTabs);
      tabs.removeEventListener('focusin', revealTabs);
      viewport?.removeEventListener('resize', syncKeyboard);
      document.removeEventListener('focusin', syncKeyboard);
    }
  }
  small.addEventListener('change', syncNavigation);
  syncNavigation();
})();
