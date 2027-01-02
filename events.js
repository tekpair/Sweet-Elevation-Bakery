(() => {
  const byId = id => document.getElementById(id);
  const form = byId('event-inquiry');
  const upload = setupPhotoUpload(form, byId('inquiry-next'));
  const { showError } = setupInquiry(form, {
    beforeValidate: syncPanels,
    pending: () => upload.pending
  });

  // Keep values in place, but exclude closed panels from validation and keyboard navigation.
  function expand(panel, open) {
    const fields = panel.querySelector('fieldset');
    panel.inert = !open;
    fields.disabled = !open;
    if (!open) {
      fields.querySelectorAll('[aria-invalid][name]').forEach(control => showError(control, ''));
    }
  }

  function syncPanels() {
    for (const product of form.elements.products) {
      expand(byId(product.getAttribute('aria-controls')), product.checked);
    }
    const method = form.elements.fulfillment.value;
    const delivery = method === 'delivery' || method === 'setup';
    const status = byId('venue-status').value;
    expand(byId('venue-details'), delivery);
    expand(byId('confirmed-details'), delivery && status === 'Confirmed');
    byId('venue-later').hidden = status !== 'Not Yet Confirmed';
  }

  form.addEventListener('change', event => {
    if (['products', 'fulfillment', 'venue-status'].includes(event.target.name)) syncPanels();
  });

  window.addEventListener('pageshow', syncPanels);
  syncPanels();
})();
