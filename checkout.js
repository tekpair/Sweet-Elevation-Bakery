const byId = id => document.getElementById(id);
const form = byId('checkout-form');
const summary = byId('order-items');
const submit = byId('submit-quote');
const statusMessage = byId('checkout-status');
const methods = form.elements.fulfillment;
const address = byId('delivery-address');
const trigger = byId('date-trigger');
const datePicker = setupFulfillmentCalendar(form, () => showError(trigger, ''));
let saving = false;

summary.addEventListener('cartchange', event => {
  const count = event.detail;
  byId('order-count').hidden = !count;
  byId('order-count').textContent = count;
  byId('order-empty').hidden = !!count;
  byId('order-status').textContent = '';
  submit.disabled = saving || !count;
  if (count) {
    form.hidden = false;
    byId('preview-complete').hidden = true;
  }
  statusMessage.textContent = count ? '' : 'Add an item to your cart before submitting a quote.';
});

function showError(control, text) {
  const fields = control.name === 'fulfillment' ? methods : [control];
  for (const field of fields) {
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
  byId(control.getAttribute('aria-describedby')).textContent = text;
}

function syncMethod() {
  const delivery = methods.value === 'delivery';
  byId('method-fields').hidden = !methods.value;
  address.disabled = address.hidden = !delivery;
  byId('date-label').textContent = delivery ? 'Delivery Date' : 'Pickup Date';
  datePicker.useMethod(methods.value);
  showError(trigger, '');
  if (!delivery) {
    address.querySelectorAll('[aria-invalid]').forEach(field => showError(field, ''));
  }
}
window.addEventListener('pageshow', syncMethod);
form.addEventListener('change', event => {
  if (event.target.name !== 'fulfillment') return;
  showError(event.target, '');
  syncMethod();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    byId('method-fields').animate(
      [{ opacity: 0, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'ease-out' }
    );
  }
});

const missing = {
  'full-name': 'Enter your full name.',
  email: 'Enter your email address.',
  phone: 'Enter your phone number.',
  street: 'Enter your street address.',
  city: 'Enter your city.',
  state: 'Enter your state.',
  country: 'Enter your country.',
  postal: 'Enter your ZIP or postal code.'
};

function validateField(field) {
  const value = field.value.trim();
  let error = '';
  if (field.id === 'terms') {
    if (!field.checked) error = 'Please agree to the order terms and conditions.';
  } else if (!value) {
    error = missing[field.id];
  } else if (field.type === 'email' && (field.validity.typeMismatch || !/@[^@]+\.[^@.]+$/.test(value))) {
    error = 'Enter a valid email address.';
  } else if (field.type === 'tel') {
    const digits = value.replace(/\D/g, '');
    if (!/^\+?[\d\s().-]+$/.test(value) || digits.length < 7 || digits.length > 15) {
      error = 'Enter a valid phone number.';
    }
  }
  showError(field, error);
}

form.addEventListener('input', event => {
  if (event.target.matches('input[aria-invalid]:not([type="radio"])')) validateField(event.target);
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving || !summary.childElementCount) return;
  datePicker.close();
  form.querySelectorAll('input:enabled:required:not([type="radio"])').forEach(validateField);
  showError(methods[0], methods.value ? '' : 'Choose local pickup or local delivery.');
  if (methods.value && !datePicker.valid()) {
    showError(trigger, 'Select an available ' + methods.value + ' date.');
  }
  const invalid = form.querySelector('[aria-invalid]');
  if (invalid) return invalid.focus();

  // Preview only. Never send or persist the customer's contact or delivery details.
  saving = true;
  submit.disabled = true;
  try {
    if (!await cakeCart.clearReviewed()) {
      if (summary.childElementCount) statusMessage.textContent = 'Your cart changed. Review the updated items before submitting.';
      return;
    }
    form.reset();
    datePicker.reset();
    syncMethod();
    form.hidden = true;
    byId('preview-complete').hidden = false;
    byId('preview-complete').focus();
  } catch {
    statusMessage.textContent = 'Could not clear your cart. Please try again.';
  } finally {
    saving = false;
    submit.disabled = !summary.childElementCount;
  }
});
