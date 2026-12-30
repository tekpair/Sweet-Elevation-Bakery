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
  for (const choice of fillings.querySelectorAll('input')) {
    choice.disabled = singleLayer.checked;
    if (singleLayer.checked) choice.checked = false;
  }
}
document.querySelector('#size-options').addEventListener('change', syncFilling);
window.addEventListener('pageshow', syncFilling);

form.addEventListener('input', event => event.target.setCustomValidity(''));
form.onsubmit = async event => {
  event.preventDefault();
  if (upload.pending || saving) return;
  for (const field of form.querySelectorAll('textarea:required, input:required:not([type="radio"])')) {
    if (!field.value.trim()) {
      field.setCustomValidity('Please enter a value.');
      field.reportValidity();
      return;
    }
  }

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
