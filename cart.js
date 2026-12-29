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
      <button type="button" aria-label="Close cart" autofocus>×</button>
    </div>
    <p class="cart-message" role="status"></p>
    <div class="cart-items"></div>
    <a class="store-link" href="https://sweetelevationbakery.com/store/">Visit the bakery store ↗</a>`;
  document.body.append(dialog);
  const list = dialog.querySelector('.cart-items');
  const message = dialog.querySelector('.cart-message');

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

  function countItems(count) {
    badge.hidden = count === 0;
    badge.textContent = count;
    openButton.setAttribute('aria-label', 'Open cart, ' + count + (count === 1 ? ' cake' : ' cakes'));
  }

  function clearItems() {
    list.querySelectorAll('.photo-list img').forEach(img => URL.revokeObjectURL(img.src));
    list.replaceChildren();
  }

  function renderItem(item, expanded) {
    const details = document.createElement('details');
    details.open = expanded;
    details.innerHTML = `
      <summary>Custom Cake · <span></span></summary>
      <dl></dl>
      <div class="photo-list"></div>
      <button type="button">Remove cake</button>`;
    const servings = item.fields['Total Servings'];
    details.querySelector('span').textContent = servings + (servings === '1' ? ' serving' : ' servings');
    const values = details.querySelector('dl');
    for (const [name, value] of Object.entries(item.fields)) {
      const label = document.createElement('dt');
      const text = document.createElement('dd');
      label.textContent = name;
      text.textContent = value;
      values.append(label, text);
    }
    for (const photo of item.photos) {
      const img = new Image();
      img.src = URL.createObjectURL(photo);
      img.alt = photo.name;
      details.querySelector('.photo-list').append(img);
    }
    details.querySelector('button').onclick = async () => {
      try {
        await run('readwrite', store => store.delete(item.id));
        await show();
        dialog.querySelector('button').focus();
      } catch {
        message.textContent = 'Could not remove this cake. Please try again.';
      }
    };
    list.append(details);
  }

  async function show(addedId) {
    clearItems();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    message.textContent = 'Loading your cart…';
    try {
      const items = await run('readonly', store => store.getAll());
      if (!dialog.open) return;
      countItems(items.length);
      if (!items.length) {
        message.textContent = 'Your cart is empty.';
        return;
      }
      message.textContent = addedId ? 'Cake added to your cart on this device.' : 'Saved on this device.';
      items.reverse().forEach((item, i) => renderItem(item, i === 0));
    } catch {
      message.textContent = 'Could not open your cart. Please allow site storage and try again.';
    }
  }

  openButton.onclick = () => show();
  dialog.querySelector('.cart-heading button').onclick = () => dialog.close();
  dialog.onclose = clearItems;
  window.addEventListener('pageshow', () => {
    run('readonly', store => store.count()).then(countItems).catch(() => { badge.hidden = true; });
  });
  return {
    add: item => run('readwrite', store => store.add(item)),
    show
  };
})();
