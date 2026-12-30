const byId = id => document.getElementById(id);
const form = byId('checkout-form');
const summary = byId('order-items');
const submit = byId('submit-quote');
const statusMessage = byId('checkout-status');
const methods = form.elements.fulfillment;
const address = byId('delivery-address');
const trigger = byId('date-trigger');
const calendar = byId('calendar');
const selected = { pickup: null, delivery: null };
let month;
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

// Use the bakery's calendar date, even when the customer is in another time zone.
const bakeryDate = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York' });
const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });
function today() {
  const [m, d, y] = bakeryDate.format(new Date()).split('/').map(Number);
  return new Date(y, m - 1, d);
}

function available(date, current) {
  return date && date >= current && date.getDay() > 1 &&
    !(date.getMonth() === 11 && date.getDate() === 25);
}

function showError(control, text) {
  const fields = control.name === 'fulfillment' ? methods : [control];
  for (const field of fields) {
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
  byId(control.getAttribute('aria-describedby')).textContent = text;
}

function showDate() {
  const date = selected[methods.value];
  byId('date-value').textContent = date ? fullDate.format(date) : 'Select a date';
  trigger.classList.toggle('has-date', !!date);
}

function closeCalendar() {
  calendar.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
}

function renderCalendar() {
  const current = today();
  const year = month.getFullYear();
  const index = month.getMonth();
  byId('month').textContent = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  byId('previous-month').disabled = month <= current;
  const days = byId('days');
  days.replaceChildren();
  const lastDay = new Date(year, index + 1, 0).getDate();
  for (let day = 1; day <= lastDay; day++) {
    const date = new Date(year, index, day);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = day;
    button.setAttribute('aria-label', fullDate.format(date));
    button.setAttribute('aria-pressed', String(date.getTime() === selected[methods.value]?.getTime()));
    if (day === 1) button.style.gridColumnStart = date.getDay() + 1;
    button.disabled = !available(date, current);
    button.onclick = () => {
      if (!available(date, today())) return renderCalendar();
      selected[methods.value] = date;
      showError(trigger, '');
      showDate();
      closeCalendar();
      trigger.focus();
    };
    days.append(button);
  }
}

trigger.onclick = () => {
  if (!calendar.hidden) return closeCalendar();
  const current = today();
  const chosen = selected[methods.value];
  const start = available(chosen, current) ? chosen : current;
  month = new Date(start.getFullYear(), start.getMonth(), 1);
  renderCalendar();
  calendar.hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
};
byId('previous-month').onclick = () => {
  month.setMonth(month.getMonth() - 1);
  renderCalendar();
};
byId('next-month').onclick = () => {
  month.setMonth(month.getMonth() + 1);
  renderCalendar();
};
document.addEventListener('click', event => {
  if (!event.target.closest('.date-field')) closeCalendar();
});
form.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !calendar.hidden) {
    closeCalendar();
    trigger.focus();
  }
});

function syncMethod() {
  closeCalendar();
  const delivery = methods.value === 'delivery';
  byId('method-fields').hidden = !methods.value;
  address.disabled = address.hidden = !delivery;
  byId('date-label').textContent = delivery ? 'Delivery Date' : 'Pickup Date';
  showDate();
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
  closeCalendar();
  form.querySelectorAll('input:enabled:required:not([type="radio"])').forEach(validateField);
  showError(methods[0], methods.value ? '' : 'Choose local pickup or local delivery.');
  if (methods.value && !available(selected[methods.value], today())) {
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
    selected.pickup = selected.delivery = null;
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
