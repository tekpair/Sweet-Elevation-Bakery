// Save the details and original photos together in one record per item.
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
      <a class="cart-checkout" role="link" aria-disabled="true">
        <span>Checkout</span>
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
  const sampleLink = checkout.cloneNode(true);
  sampleLink.removeAttribute('aria-disabled');
  sampleLink.querySelector('span').textContent = 'Buy Sample Box';
  sampleLink.href = 'checkout.html?order=sample';
  const summary = document.querySelector('#order-items');
  const sampleCheckout = !!summary && new URLSearchParams(location.search).get('order') === 'sample';
  const isSample = item => item.product === 'wholesale-sample';
  const sampleLimit = 5;
  const samplePrice = 25;
  const sampleTotal = count => '$' + (count * samplePrice).toFixed(2);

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

  // Check and insert in one transaction so simultaneous tabs share the limit.
  async function add(item) {
    if (!isSample(item)) return run('readwrite', store => store.add(item));
    let insert;
    await run('readwrite', store => {
      const request = store.getAll();
      request.onsuccess = () => {
        if (request.result.filter(isSample).length < sampleLimit) insert = store.add(item);
      };
      return request;
    });
    return insert?.result;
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

  let reviewedIds = [];

  function display(items) {
    countItems(items.length);
    const samples = items.filter(isSample);
    const quotes = items.filter(item => !isSample(item));
    if (dialog.open) {
      renderItems(list, items);
      empty.hidden = items.length > 0;
      checkout.setAttribute('aria-disabled', String(!items.length));
      checkout.hidden = !!samples.length && !quotes.length;
      checkout.querySelector('span').textContent = samples.length ? 'Quote Checkout' : 'Checkout';
      if (samples.length) checkout.after(sampleLink);
      else sampleLink.remove();
      if (quotes.length) checkout.href = 'checkout.html';
      else checkout.removeAttribute('href');
    }
    if (summary) {
      const reviewed = sampleCheckout ? samples : quotes;
      reviewedIds = reviewed.map(item => item.id).reverse();
      renderItems(summary, reviewed);
      summary.dispatchEvent(new CustomEvent('cartchange', {
        detail: { count: reviewed.length, other: items.length - reviewed.length }
      }));
    }
  }

  async function refresh() {
    const items = await run('readonly', store => store.getAll());
    display(items.reverse());
  }

  // Clear only the items reviewed on this page, even if another tab changed the cart.
  async function clearReviewed() {
    const ids = reviewedIds;
    let cleared = false;
    await run('readwrite', store => {
      const request = store.getAll();
      request.onsuccess = () => {
        const matching = request.result.filter(item => isSample(item) === sampleCheckout);
        if (ids.length && ids.length === matching.length && ids.every((id, i) => id === matching[i].id)) {
          ids.forEach(id => store.delete(id));
          cleared = true;
        }
      };
      return request;
    });
    await refresh();
    return cleared;
  }

  function releasePhotos(container) {
    container.querySelectorAll('.photo-list img').forEach(img => URL.revokeObjectURL(img.src));
  }

  function renderItems(container, items) {
    releasePhotos(container);
    container.replaceChildren();
    // Keep existing per-box records so old carts and reviewed-item checks still work.
    const boxes = items.filter(isSample);
    for (const item of items) {
      if (isSample(item) && item !== boxes[0]) continue;
      renderItem(container, item, container.childElementCount, boxes);
    }
  }

  function renderQuantity(container, card, boxes) {
    const row = document.createElement('div');
    row.className = 'box-quantity';
    row.innerHTML = `
      <div role="group" aria-label="Sample box quantity">
        <button type="button" aria-label="Decrease sample box quantity">−</button>
        <output aria-label="Quantity">${boxes.length}</output>
        <button type="button" aria-label="Increase sample box quantity">+</button>
      </div>`;
    if (container === list) {
      const total = document.createElement('strong');
      total.textContent = 'Total ' + sampleTotal(boxes.length);
      row.append(total);
    }
    const [minus, plus] = row.querySelectorAll('button');
    minus.disabled = boxes.length === 1;
    plus.disabled = boxes.length >= sampleLimit;
    const status = container === list ? message : document.querySelector('#order-status');

    async function change(increase) {
      const restoreFocus = row.contains(document.activeElement);
      minus.disabled = plus.disabled = true;
      status.textContent = '';
      try {
        if (increase) await add({ product: 'wholesale-sample', fields: {}, photos: [] });
        else await run('readwrite', store => store.delete(boxes[0].id));
        await refresh();
        if (restoreFocus) {
          const buttons = container.querySelectorAll('.box-quantity button');
          const target = (increase && !buttons[1]?.disabled) || buttons[0]?.disabled ? buttons[1] : buttons[0];
          target?.focus({ preventScroll: true });
        }
      } catch {
        minus.disabled = boxes.length === 1;
        plus.disabled = boxes.length >= sampleLimit;
        status.textContent = 'Could not update the quantity. Please try again.';
      }
    }
    minus.onclick = () => change(false);
    plus.onclick = () => change(true);
    card.append(row);
  }

  function renderItem(container, item, index, boxes) {
    const cupcakes = item.product === 'cupcakes';
    const sample = isSample(item);
    const productName = sample ? 'Wholesale Sample Box' : cupcakes ? 'Custom Cupcakes' : 'Custom Cake';
    const image = sample ? 'wholesale/treats.svg#sample' : 'products/' + (cupcakes ? 'cupcakes' : 'cakes') + '.svg';
    const { 'Cake Size': size, 'Total Servings': servings, Quantity: dozens, ...fields } = item.fields;
    const description = sample ? 'Price: ' + sampleTotal(1) : cupcakes
      ? dozens + ' dozen'
      : size + ' · ' + servings + (servings === '1' ? ' serving' : ' servings');
    const card = document.createElement('article');
    card.className = 'cart-item';
    card.dataset.id = item.id;
    card.innerHTML = `
      <div class="cart-product">
        <img src="assets/${image}" width="76" height="76" alt="">
        <div>
          <h3>${productName}</h3>
          <p></p>
        </div>
        <button type="button" title="Remove ${productName.toLowerCase()}">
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
    const caption = card.querySelector('p');
    if (sample) {
      card.classList.add('sample-item');
      const price = document.createElement('strong');
      price.textContent = sampleTotal(1);
      caption.append('Price: ', price);
    } else {
      caption.textContent = description;
    }
    const values = card.querySelector('dl');
    for (const [name, value] of Object.entries(fields)) {
      const label = document.createElement('dt');
      const text = document.createElement('dd');
      label.textContent = name;
      text.textContent = value;
      values.append(label, text);
    }
    const photos = card.querySelector('.photo-list');
    if (container === summary && item.photos.length) {
      const title = document.createElement('h4');
      title.textContent = cupcakes ? 'Inspiration Photos' : 'Design Inspiration';
      photos.append(title);
    }
    for (const photo of item.photos) {
      const img = new Image();
      img.loading = 'lazy';
      img.src = URL.createObjectURL(photo);
      img.alt = photo.name;
      photos.append(img);
    }
    if (sample) {
      card.querySelector('details').remove();
      renderQuantity(container, card, boxes);
    }
    const remove = card.querySelector('button');
    remove.setAttribute('aria-label', sample ? 'Remove all sample boxes' : 'Remove ' + productName.toLowerCase() + ', ' + description);
    remove.onclick = async () => {
      remove.disabled = true;
      try {
        await run('readwrite', store => {
          if (sample) {
            for (const box of boxes.slice(1)) store.delete(box.id);
          }
          return store.delete(item.id);
        });
        badgePop.disconnect();
        await refresh();
        const next = container.children[index] || container.lastElementChild;
        const fallback = container === list ? closeButton : document.querySelector('#order-empty a');
        (next?.querySelector('summary') || next?.querySelector('button') || fallback).focus();
      } catch {
        remove.disabled = false;
        const status = container === list ? message : document.querySelector('#order-status');
        status.textContent = 'Could not remove this item. Please try again.';
      }
    };
    container.append(card);
  }

  async function show(addedId) {
    if (dialog.open) return;
    message.textContent = 'Loading your cart…';
    dialog.showModal();
    dialog.classList.add('is-open');
    body.scrollTop = 0;
    try {
      await refresh();
      message.textContent = '';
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
    sampleLink.remove();
  }

  if (summary) {
    (sampleCheckout ? sampleLink : checkout).onclick = event => {
      event.preventDefault();
      closeCart();
    };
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
    if (summary || dialog.open) {
      refresh().catch(() => {
        const status = summary ? document.querySelector('#order-status') : message;
        status.textContent = 'Could not load your cart. Please allow site storage and reload.';
      });
    } else {
      run('readonly', store => store.count()).then(countItems).catch(() => { badge.hidden = true; });
    }
  });
  return {
    add,
    sampleLimit,
    show,
    sampleCheckout,
    sampleTotal,
    clearReviewed
  };
})();
