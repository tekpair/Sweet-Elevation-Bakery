// Derive the tabs from each page's existing links, including external destinations.
(() => {
  const header = document.querySelector('header');
  const desktop = header.querySelector('nav');
  const small = matchMedia('(max-width: 840px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse) and (hover: none)');
  const viewport = window.visualViewport;
  let tabs;

  function buildTabs() {
    const bar = desktop.cloneNode(true);
    bar.className = 'mobile-tabs';
    const quote = bar.querySelector('[href="get-a-quote.html"]');
    quote.className = 'quote-tab';
    bar.querySelector('[href="about-us.html"]').before(quote);
    if (document.querySelector('#cake-form, #checkout-form')) quote.setAttribute('aria-current', 'location');

    const icons = {
      'Events': '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M8 14h1m3 0h1m3 0h.1M8 17.5h1m3 0h1"/>',
      'Classes': '<path d="M5.5 14.5A4.7 4.7 0 0 1 7.8 5.4a4.7 4.7 0 0 1 8.4 0 4.7 4.7 0 0 1 2.3 9.1V20a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1zM5.5 17.4h13M10 14l-.6-3m4.6 3 .6-3"/>',
      'Wholesale': '<path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5v3"/>',
      'Get a Quote': '<path d="M12 2v20m5-15.4C15.6 4 7.2 3.6 7.2 8c0 4.7 9.8 2.5 9.8 7.7 0 4.4-8.4 4.6-10.3 1.2"/>',
      'About Us': '<path d="M12 20.8C9 18.2 2 13.4 2 8.4A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.4c0 5-7 9.8-10 12.4Z"/>',
      'Portfolio': '<rect x="5.5" y="3" width="16" height="15" rx="2.5"/><path d="M2.5 7v11a3 3 0 0 0 3 3H17M6 15l4.1-4 3.2 3 4.2-5 4 4.5"/><circle cx="11" cy="7.5" r="1.1"/>',
      'Charcuterie': '<path d="M2 11 15 3q6 2 7 8v3a2 2 0 0 0 0 4v2H2zM2 11h20"/><circle cx="7" cy="15.6" r="1.6"/><circle cx="15" cy="14.7" r="1.2"/><path d="M13 7.8h1.2"/>'
    };
    for (const link of bar.children) {
      const label = link.textContent.trim();
      const caption = document.createElement('span');
      caption.textContent = label;
      link.replaceChildren(caption);
      link.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[label] + '</svg>');
    }
    return bar;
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
      syncKeyboard();
      viewport?.addEventListener('resize', syncKeyboard);
      document.addEventListener('focusin', syncKeyboard);
    } else if (tabs) {
      tabs.replaceWith(desktop);
      viewport?.removeEventListener('resize', syncKeyboard);
      document.removeEventListener('focusin', syncKeyboard);
    }
  }
  small.addEventListener('change', syncNavigation);
  syncNavigation();
})();
