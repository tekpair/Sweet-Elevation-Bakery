// Save the details and original photos together in one record per cake.
const cakeCart = (() => {
  const openButton = document.querySelector('.cart-open');
  const badge = openButton.querySelector('.cart-count');
  const dialog = document.createElement('dialog');
  dialog.className = 'cake-cart';
  dialog.setAttribute('aria-labelledby', 'cart-title');
  dialog.innerHTML = `
    <div class="cart-heading">
      <h2 id="cart-title">Your Cart</h2>
      <button type="button" aria-label="Close cart" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="cart-body">
      <p class="cart-message" role="status"></p>
      <div class="cart-empty" hidden>
        <img loading="lazy" src="assets/products/cupcakes.svg" width="124" height="124" alt="">
        <p>Your cart is empty.</p>
        <a href="get-a-quote.html">Browse treats →</a>
      </div>
      <div class="cart-items"></div>
    </div>
    <div class="cart-bottom">
      <p id="checkout-note">Checkout opens My Custom Bakes in a new tab. You’ll need to re-enter your details and upload photos there.</p>
      <a class="cart-checkout" role="link" aria-disabled="true" target="_blank" rel="noopener" aria-describedby="checkout-note">
        Checkout
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
      </a>
    </div>`;
  document.body.append(dialog);
  const closeButton = dialog.querySelector('.cart-heading button');
  const body = dialog.querySelector('.cart-body');
  const list = dialog.querySelector('.cart-items');
  const empty = dialog.querySelector('.cart-empty');
  const message = dialog.querySelector('.cart-message');
  const checkout = dialog.querySelector('.cart-checkout');

  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open('sweet-elevation-cart', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('cakes', { keyPath: 'id', autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  async function run(mode, operation) {
    const db = await database;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('cakes', mode);
      const request = operation(tx.objectStore('cakes'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  // The Add to Cart button is at the bottom of a long form.
  // Play the pop once the customer can see the header again.
  const badgePop = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 1) return;
    badgePop.disconnect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    badge.animate(
      [{ transform: 'scale(.7)' }, { transform: 'scale(1.25)' },
       { transform: 'scale(.95)' }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'ease-out' }
    );
  }, { threshold: 1 });

  function countItems(count) {
    badge.hidden = count === 0;
    badge.textContent = count > 99 ? '99+' : count;
    openButton.setAttribute('aria-label', 'Open cart, ' + count + (count === 1 ? ' item' : ' items'));
  }

  function updateCart() {
    const count = list.childElementCount;
    countItems(count);
    empty.hidden = count > 0;
    checkout.setAttribute('aria-disabled', String(!count));
    if (count) {
      checkout.href = 'https://www.mycustombakes.com/sweetelevationbakery/products/view/Custom%20Decorated%20Cake%20';
    } else {
      checkout.removeAttribute('href');
    }
  }

  function releasePhotos(container) {
    container.querySelectorAll('.photo-list img').forEach(img => URL.revokeObjectURL(img.src));
  }

  function renderItem(item, expanded) {
    const card = document.createElement('article');
    card.className = 'cart-item';
    card.innerHTML = `
      <div class="cart-product">
        <img src="assets/products/cakes.svg" width="76" height="76" alt="">
        <div>
          <h3>Custom Cake</h3>
          <p></p>
        </div>
        <button type="button" title="Remove cake">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M9 6V3h6v3m-10 0 1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13m-9 4v7m4-7v7"/>
          </svg>
        </button>
      </div>
      <details>
        <summary>Customization details</summary>
        <dl></dl>
        <div class="photo-list"></div>
      </details>`;
    const { 'Cake Size': size, 'Total Servings': servings, ...fields } = item.fields;
    const description = size + ' · ' + servings + (servings === '1' ? ' serving' : ' servings');
    card.querySelector('p').textContent = description;
    card.querySelector('details').open = expanded;
    const values = card.querySelector('dl');
    for (const [name, value] of Object.entries(fields)) {
      const label = document.createElement('dt');
      const text = document.createElement('dd');
      label.textContent = name;
      text.textContent = value;
      values.append(label, text);
    }
    const photos = card.querySelector('.photo-list');
    for (const photo of item.photos) {
      const img = new Image();
      img.loading = 'lazy';
      img.src = URL.createObjectURL(photo);
      img.alt = photo.name;
      photos.append(img);
    }
    const remove = card.querySelector('button');
    remove.setAttribute('aria-label', 'Remove custom cake, ' + description);
    remove.onclick = async () => {
      remove.disabled = true;
      try {
        await run('readwrite', store => store.delete(item.id));
        badgePop.disconnect();
        const next = card.nextElementSibling || card.previousElementSibling;
        releasePhotos(card);
        card.remove();
        updateCart();
        message.textContent = '';
        (next?.querySelector('summary') || closeButton).focus();
      } catch {
        remove.disabled = false;
        message.textContent = 'Could not remove this cake. Please try again.';
      }
    };
    list.append(card);
  }

  async function show(addedId) {
    if (dialog.open) return;
    message.textContent = 'Loading your cart…';
    dialog.showModal();
    dialog.classList.add('is-open');
    body.scrollTop = 0;
    try {
      const items = await run('readonly', store => store.getAll());
      if (!dialog.open) return;
      message.textContent = '';
      items.reverse().forEach((item, i) => renderItem(item, i === 0));
      updateCart();
      if (addedId) badgePop.observe(badge);
    } catch {
      message.textContent = 'Could not open your cart. Please allow site storage and try again.';
    }
  }

  async function closeCart() {
    if (!dialog.classList.contains('is-open')) return;
    dialog.classList.remove('is-open');
    // Keep the background inert until the slide and overlay fade have finished.
    await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
    dialog.close();
    releasePhotos(list);
    list.replaceChildren();
    empty.hidden = true;
    message.textContent = '';
    checkout.removeAttribute('href');
  }

  openButton.onclick = () => show();
  closeButton.onclick = closeCart;
  dialog.onclick = event => {
    if (event.target === dialog) closeCart();
  };
  dialog.oncancel = event => {
    event.preventDefault();
    closeCart();
  };
  window.addEventListener('pageshow', () => {
    run('readonly', store => store.count()).then(countItems).catch(() => { badge.hidden = true; });
  });
  return {
    add: item => run('readwrite', store => store.add(item)),
    show
  };
})();
