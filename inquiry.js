// The events and wholesale forms share this four-step preview. Answers stay in the form.
function setupInquiry(form, {
  submitLabel = 'Submit Inquiry',
  beforeValidate = () => {},
  pending = () => false,
  validateExtra = () => ''
} = {}) {
  const byId = id => document.getElementById(id);
  const steps = [...form.querySelectorAll('.inquiry-step')];
  const progress = form.querySelectorAll('.inquiry-progress li');
  const back = byId('inquiry-back');
  const next = byId('inquiry-next');
  const preview = byId('inquiry-preview');
  const calendars = new Map();
  for (const trigger of form.querySelectorAll('.date-trigger')) {
    const calendar = setupBakeryCalendar(trigger, () => showError(trigger, ''), {
      eventDate: trigger.hasAttribute('data-any-day')
    });
    calendars.set(trigger, calendar);
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;

  function showError(control, message) {
    const grouped = control.name === 'products' || control.type === 'radio';
    const controls = grouped ? form.elements[control.name] : [control];
    for (const item of controls) {
      if (message) item.setAttribute('aria-invalid', 'true');
      else item.removeAttribute('aria-invalid');
    }
    byId(control.name + '-error').textContent = message;
  }

  function errorFor(control) {
    if (calendars.has(control)) {
      return calendars.get(control).valid() ? '' : control.dataset.dateError || 'Choose an available date.';
    }
    if (control.name === 'products') {
      return form.querySelector('[name="products"]:checked') ? '' : 'Select at least one product.';
    }
    if (control.type === 'radio') return form.elements[control.name].value ? '' : 'Select one option.';
    if (control.type === 'checkbox') return control.checked ? '' : 'Please check this box.';
    const value = control.value.trim();
    if (control.validity.badInput) return 'Enter a valid value.';
    if (!value && !control.required) return '';
    if (!value) return control.type === 'select-one' ? 'Choose an option.' : 'Please complete this field.';
    if (control.type === 'number' && !control.validity.valid) return 'Enter a positive whole number.';
    if (control.type === 'email' && (!control.validity.valid || !/@[^@]+\.[^@.]+$/.test(value))) {
      return 'Enter a valid email address.';
    }
    if (control.type === 'tel') {
      const count = value.replace(/\D/g, '').length;
      if (!/^\+?[\d\s().-]+$/.test(value) || count < 7 || count > 15) return 'Enter a valid phone number.';
    }
    const extra = validateExtra(control, value);
    if (extra) return extra;
    return control.validity.valid ? '' : 'Check the value entered.';
  }

  function validateStep(step) {
    const checked = new Set();
    for (const control of step.querySelectorAll(':required:enabled, input[type="url"]:enabled, [name="products"], .date-trigger')) {
      if (checked.has(control.name)) continue;
      checked.add(control.name);
      showError(control, errorFor(control));
    }
    return step.querySelector('[aria-invalid="true"]');
  }

  function showStep(index) {
    const direction = index > current ? 1 : -1;
    current = index;
    calendars.forEach(calendar => calendar.close());
    steps.forEach((step, i) => {
      step.hidden = i !== current;
      progress[i].classList.toggle('complete', i < current);
      if (i === current) progress[i].setAttribute('aria-current', 'step');
      else progress[i].removeAttribute('aria-current');
      progress[i].querySelector('span').textContent = i < current ? '✓' : i + 1;
    });
    const last = current === steps.length - 1;
    back.hidden = current === 0;
    next.querySelector('span').textContent = last ? submitLabel : 'Continue';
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

  form.addEventListener('input', event => {
    if (event.target.hasAttribute('aria-invalid')) showError(event.target, errorFor(event.target));
  });
  back.onclick = () => showStep(current - 1);

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (pending() || form.hidden) return;
    calendars.forEach(calendar => calendar.close());
    beforeValidate();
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

  next.disabled = false;
  return { showError };
}
