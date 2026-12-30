(() => {
  const byId = id => document.getElementById(id);
  const form = byId('event-inquiry');
  const steps = [...form.querySelectorAll('.inquiry-step')];
  const progress = form.querySelectorAll('.inquiry-progress li');
  const back = byId('inquiry-back');
  const next = byId('inquiry-next');
  const preview = byId('inquiry-preview');
  const dateTrigger = byId('date-trigger');
  const calendar = setupFulfillmentCalendar(form, () => showError(dateTrigger, ''));
  const upload = setupPhotoUpload(form, next);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;

  function updateMinimumDate() {
    const today = bakeryToday();
    const twoDigits = n => String(n).padStart(2, '0');
    byId('event-date').min = [today.getFullYear(), twoDigits(today.getMonth() + 1), twoDigits(today.getDate())].join('-');
  }

  // Keep values in place, but exclude closed panels from validation and keyboard navigation.
  function expand(panel, open) {
    const fields = panel.querySelector('fieldset');
    panel.inert = !open;
    fields.disabled = !open;
    if (!open) {
      fields.querySelectorAll('[aria-invalid]').forEach(control => showError(control, ''));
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

  function showError(control, message) {
    const grouped = control.name === 'products' || control.type === 'radio';
    const controls = grouped ? form.elements[control.name] : [control];
    for (const item of controls) {
      if (message) item.setAttribute('aria-invalid', 'true');
      else item.removeAttribute('aria-invalid');
    }
    const id = control === dateTrigger ? 'date' : control.name;
    byId(id + '-error').textContent = message;
  }

  function errorFor(control) {
    if (control === dateTrigger) return calendar.valid() ? '' : 'Choose an available pickup or delivery date.';
    if (control.name === 'products') {
      return form.querySelector('[name="products"]:checked') ? '' : 'Select at least one product.';
    }
    if (control.type === 'radio') return form.elements[control.name].value ? '' : 'Select one option.';
    if (control.type === 'checkbox') return control.checked ? '' : 'Please check this acknowledgment.';
    const value = control.value.trim();
    if (control.validity.badInput) return 'Enter a valid value.';
    if (!value) return control.type === 'select-one' ? 'Choose an option.' : 'Please complete this field.';
    if (control.type === 'number' && !control.validity.valid) return 'Enter a whole number of 1 or more.';
    if (control.type === 'date' && !control.validity.valid) return 'Choose today or a future event date.';
    if (control.type === 'email' && (!control.validity.valid || !/@[^@]+\.[^@.]+$/.test(value))) {
      return 'Enter a valid email address.';
    }
    if (control.type === 'tel') {
      const count = value.replace(/\D/g, '').length;
      if (!/^\+?[\d\s().-]+$/.test(value) || count < 7 || count > 15) return 'Enter a valid phone number.';
    }
    return control.validity.valid ? '' : 'Check the value entered.';
  }

  function validateStep(step) {
    const checked = new Set();
    for (const control of step.querySelectorAll(':required:enabled, [name="products"], #date-trigger')) {
      if (checked.has(control.name)) continue;
      checked.add(control.name);
      showError(control, errorFor(control));
    }
    return step.querySelector('[aria-invalid="true"]');
  }

  function showStep(index) {
    const direction = index > current ? 1 : -1;
    current = index;
    calendar.close();
    form.hidden = false;
    preview.hidden = true;
    steps.forEach((step, i) => {
      step.hidden = i !== current;
      progress[i].classList.toggle('complete', i < current);
      if (i === current) progress[i].setAttribute('aria-current', 'step');
      else progress[i].removeAttribute('aria-current');
      progress[i].querySelector('span').textContent = i < current ? '✓' : i + 1;
    });
    const last = current === steps.length - 1;
    back.hidden = current === 0;
    next.querySelector('span').textContent = last ? 'Submit Inquiry' : 'Continue';
    const icons = next.querySelectorAll('svg');
    icons[0].toggleAttribute('hidden', last);
    icons[1].toggleAttribute('hidden', !last);
    const active = steps[current];
    active.querySelector('h3').focus({ preventScroll: true });
    if (!reduceMotion.matches) {
      active.animate([{ opacity: 0, transform: 'translateX(' + direction * 12 + 'px)' },
        { opacity: 1, transform: 'none' }], { duration: 230, easing: 'ease-out' });
    }
    form.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  }

  form.addEventListener('change', event => {
    if (['products', 'fulfillment', 'venue-status'].includes(event.target.name)) syncPanels();
  });
  form.addEventListener('input', event => {
    if (event.target.hasAttribute('aria-invalid')) showError(event.target, errorFor(event.target));
  });
  back.onclick = () => showStep(current - 1);
  byId('inquiry-edit').onclick = () => showStep(0);

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (upload.pending || form.hidden) return;
    calendar.close();
    updateMinimumDate();
    syncPanels();
    const last = current === steps.length - 1;
    // Recheck earlier answers at the end in case the bakery date changed.
    for (let i = last ? 0 : current; i <= current; i++) {
      const invalid = validateStep(steps[i]);
      if (!invalid) continue;
      if (current !== i) showStep(i);
      invalid.focus();
      invalid.scrollIntoView({ block: 'center' });
      return;
    }
    if (!last) return showStep(current + 1);

    // Preview only. No request, storage, or changes to the shopping cart.
    form.hidden = true;
    preview.hidden = false;
    preview.focus({ preventScroll: true });
    preview.closest('section').scrollIntoView({ block: 'center' });
  });

  window.addEventListener('pageshow', () => {
    updateMinimumDate();
    syncPanels();
  });
  updateMinimumDate();
  syncPanels();
  next.disabled = false;
})();
