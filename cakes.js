const form = document.querySelector('#cake-form');
const submit = form.querySelector('.add-cake');
const error = document.querySelector('#cake-error');
const upload = setupPhotoUpload(form, submit);
let saving = false;

const singleLayer = document.querySelector('#single-layer');
const fillings = document.querySelector('#filling-options');

const fillingHelp = document.querySelector('#filling-help');
const fillingDescription = fillingHelp.textContent;

function syncFilling() {
  document.querySelector('#filling-required').hidden = singleLayer.checked;
  fillingHelp.textContent = singleLayer.checked
    ? 'The single-layer half sheet comes without filling. Choose another size to select a filling.'
    : fillingDescription;
  if (singleLayer.checked) clearError(fillings.closest('fieldset'));
  for (const choice of fillings.querySelectorAll('input')) {
    choice.disabled = singleLayer.checked;
    if (singleLayer.checked) choice.checked = false;
  }
}
document.querySelector('#size-options').addEventListener('change', syncFilling);
window.addEventListener('pageshow', syncFilling);

// Show one message per choice group, including the two sets of cake flavors.
form.noValidate = true;
const groups = form.querySelectorAll('fieldset, .text-field');

function clearError(group) {
  group.querySelector('.field-error').textContent = '';
  group.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
}

function validateGroup(group) {
  clearError(group);
  const input = group.querySelector(':required:enabled');
  if (!input) return;
  if (input.validity.valid && input.value.trim()) return;

  let message = 'Please complete this field.';
  if (input.type === 'radio' || input.tagName === 'SELECT') message = 'Choose an option.';
  if (input.type === 'number') message = 'Enter a positive whole number.';
  group.querySelector('.field-error').textContent = message;
  input.setAttribute('aria-invalid', 'true');
  return input;
}

form.addEventListener('input', event => {
  const group = event.target.closest('fieldset, .text-field');
  if (group?.querySelector('[aria-invalid]')) validateGroup(group);
});

form.onsubmit = async event => {
  event.preventDefault();
  if (upload.pending || saving) return;
  let firstInvalid;
  for (const group of groups) {
    const invalid = validateGroup(group);
    if (invalid && !firstInvalid) firstInvalid = invalid;
  }
  if (firstInvalid) return firstInvalid.focus();

  saving = true;
  submit.disabled = true;
  error.textContent = '';
  const fields = Object.fromEntries(new FormData(form));
  if (singleLayer.checked) fields['Cake Filling'] = 'No filling';
  form.inert = true;
  try {
    const id = await cakeCart.add({ fields, photos: upload.files });
    form.reset();
    syncFilling();
    upload.reset();
    cakeCart.show(id);
  } catch {
    error.textContent = 'Your cake could not be saved. Check browser storage or try smaller photos, then try again.';
  } finally {
    form.inert = false;
    saving = false;
    submit.disabled = false;
  }
};
