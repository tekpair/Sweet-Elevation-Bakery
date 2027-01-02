const byId = id => document.getElementById(id);
const form = byId('checkout-form');
const summary = byId('order-items');
const submit = byId('submit-quote');
const statusMessage = byId('checkout-status');
const methods = form.elements.fulfillment;
const address = byId('delivery-address');
const trigger = byId('date-trigger');
const pickupTime = byId('pickup-time');
const datePicker = setupBakeryCalendar(trigger, () => {
  showError(trigger, '');
  syncPickupTime();
});
let saving = false;
const sample = cakeCart.sampleCheckout;
const empty = byId('order-empty');
const complete = byId('preview-complete');

if (sample) {
  document.querySelector('.checkout-page').classList.add('sample-checkout');
  submit.textContent = 'Place Order';
  byId('business-field').hidden = byId('business-name').disabled = false;
  methods[1].closest('label').hidden = methods[1].disabled = true;
  empty.querySelector('img').src = complete.querySelector('img').src = 'assets/wholesale/treats.svg#sample';
}

let overLimit = false;
summary.addEventListener('cartchange', event => {
  const { count, other } = event.detail;
  if (sample) {
    byId('sample-total').hidden = !count;
    byId('sample-total').querySelector('strong').textContent = cakeCart.sampleTotal(count);
  }
  const otherLink = sample ? 'checkout.html' : 'checkout.html?order=sample';
  const otherLabel = sample ? 'Review custom quote →' : 'Review sample box →';
  empty.querySelector('p').textContent = other || sample
    ? (sample ? 'No sample boxes to review.' : 'No custom items to review.') : 'Your cart is empty.';
  for (const link of [empty.querySelector('a'), complete.querySelector('a')]) {
    link.href = other ? otherLink : sample ? 'wholesale.html#sample-box' : 'get-a-quote.html';
    link.textContent = other ? otherLabel : sample ? 'Back to wholesale →' : 'Browse treats →';
  }
  byId('completion-message').textContent = sample
    ? 'No order was placed or payment taken.' + (other ? ' Your custom items are still in the cart.' : '')
    : other ? 'No quote was sent. Your sample box is still in the cart.' : 'Your cart has been cleared. No quote was sent.';
  byId('order-count').hidden = !count;
  byId('order-count').textContent = count;
  byId('order-empty').hidden = !!count;
  overLimit = sample && count > cakeCart.sampleLimit;
  byId('order-status').textContent = overLimit ? `Reduce your order to ${cakeCart.sampleLimit} sample boxes or fewer.` : '';
  submit.disabled = saving || overLimit || !count;
  if (count) {
    form.hidden = false;
    byId('preview-complete').hidden = true;
  }
  statusMessage.textContent = count || other || sample ? '' : 'Add an item to your cart before submitting a quote.';
});

function showError(control, text) {
  const fields = control.name === 'fulfillment' ? methods : [control];
  for (const field of fields) {
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
  byId(control.getAttribute('aria-describedby')).textContent = text;
}

function syncPickupTime() {
  const pickup = methods.value === 'pickup';
  byId('pickup-time-field').hidden = !pickup;
  pickupTime.disabled = !pickup || !datePicker.valid();
  showError(pickupTime, '');
  if (!pickup) return;

  pickupTime.options[0].text = pickupTime.disabled ? 'Select a pickup date first' : 'Select a pickup time';
  const last = byId('last-pickup');
  const windowLabel = datePicker.weekday() === 6 ? '2 PM – 5 PM' : '2 PM – 6 PM';
  // Ask again if changing the date would change the requested hours.
  if (last.selected && last.text !== windowLabel) pickupTime.value = '';
  last.text = windowLabel;
}

function syncMethod() {
  if (sample) methods.value = 'pickup';
  const delivery = !sample && methods.value === 'delivery';
  byId('method-fields').hidden = !methods.value;
  address.disabled = address.hidden = !delivery;
  byId('date-label').textContent = delivery ? 'Delivery Date' : 'Pickup Date';
  datePicker.useMethod(methods.value);
  syncPickupTime();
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
  'pickup-time': 'Select a pickup time.',
  'business-name': 'Enter your business name.',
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
    if (!field.checked) error = 'Please accept the order terms.';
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
  if (event.target.matches('input[aria-invalid]:not([type="radio"]), select[aria-invalid]')) validateField(event.target);
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving || overLimit || !summary.childElementCount) return;
  if (sample && methods.value !== 'pickup') syncMethod();
  datePicker.close();
  form.querySelectorAll('input:enabled:required:not([type="radio"]), select:enabled:required').forEach(validateField);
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
    submit.disabled = overLimit || !summary.childElementCount;
  }
});
