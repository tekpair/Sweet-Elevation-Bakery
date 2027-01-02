(() => {
  const byId = id => document.getElementById(id);
  const form = byId('event-inquiry');
  const add = byId('add-sample');
  const status = byId('sample-status');

  add.disabled = false;
  add.onclick = async () => {
    add.disabled = true;
    status.textContent = '';
    try {
      const id = await cakeCart.add({ product: 'wholesale-sample', fields: {}, photos: [] });
      if (id == null) {
        status.textContent = `You can have up to ${cakeCart.sampleLimit} sample boxes in your cart.`;
        return;
      }
      await cakeCart.show(id);
    } catch {
      status.textContent = 'Could not add your sample box. Please allow site storage and try again.';
    } finally {
      add.disabled = false;
    }
  };

  document.querySelector('.cart-open').addEventListener('click', () => { status.textContent = ''; });

  // Use the catalog names and illustrations for the application.
  for (const product of document.querySelectorAll('.collection article')) {
    const label = document.createElement('label');
    const name = product.querySelector('h3').textContent;
    const image = product.querySelector('img').cloneNode();
    image.width = image.height = 76;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'products';
    input.value = name;
    input.setAttribute('aria-describedby', 'products-error');
    label.append(image, name, input);
    byId('product-options').append(label);
  }

  const normalize = name => name.trim().replace(/\s+/g, ' ').toLowerCase();
  setupInquiry(form, {
    submitLabel: 'Sign & Submit Application',
    beforeValidate() {
      for (const field of form.querySelectorAll('[data-copy]')) {
        field.value = byId(field.dataset.copy).value.trim();
      }
      byId('signed-date').value = bakeryDate.format(new Date());
    },
    validateExtra(field, value) {
      if (field.id === 'zip' && field.validity.patternMismatch) return 'Enter a valid ZIP code.';
      if (field.type === 'url' && (!field.validity.valid || !/^https?:\/\/[^/\s]+/i.test(value))) {
        return 'Enter a URL starting with https:// or http://.';
      }
      if (field.id === 'signature' && normalize(value) !== normalize(byId('legal-name').value)) {
        return 'Type your full legal name as shown above.';
      }
      return '';
    }
  });
})();
