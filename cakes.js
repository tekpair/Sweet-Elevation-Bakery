const form = document.querySelector('#cake-form');
const picker = document.querySelector('#photos');
const zone = document.querySelector('.drop-zone');
const previews = document.querySelector('#previews');
const photoStatus = document.querySelector('#photo-status');
const submit = form.querySelector('.add-cake');
const error = document.querySelector('#cake-error');
const photos = new Map();
let pending = 0;
let saving = false;

function removePhoto(url) {
  URL.revokeObjectURL(url);
  photos.delete(url);
}

async function addPhotos(files) {
  if (saving || !files.length) return;
  photoStatus.textContent = '';
  pending++;
  submit.disabled = true;
  try {
    for (const file of files) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.alt = file.name;
      try {
        if (!file.type.startsWith('image/')) throw new Error();
        img.src = url;
        await img.decode();
      } catch {
        URL.revokeObjectURL(url);
        photoStatus.textContent = 'Some files could not be opened. Please choose valid photos.';
        continue;
      }
      photos.set(url, file);
      const preview = document.createElement('div');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      remove.textContent = '×';
      remove.onclick = () => {
        if (saving) return;
        removePhoto(url);
        preview.remove();
      };
      preview.append(img, remove);
      previews.append(preview);
    }
  } finally {
    pending--;
    submit.disabled = pending > 0;
  }
}

picker.onchange = () => {
  addPhotos(Array.from(picker.files));
  picker.value = '';
};
zone.ondragover = event => {
  event.preventDefault();
  zone.classList.add('dragging');
};
zone.ondragleave = () => zone.classList.remove('dragging');
zone.ondrop = event => {
  event.preventDefault();
  zone.classList.remove('dragging');
  addPhotos(Array.from(event.dataTransfer.files));
};

form.addEventListener('input', event => event.target.setCustomValidity(''));
form.onsubmit = async event => {
  event.preventDefault();
  if (pending || saving) return;
  // Disabled choice boxes are excluded from validation and FormData until enabled.
  for (const field of form.querySelectorAll(':required:enabled')) {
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
  form.inert = true;
  try {
    const id = await cakeCart.add({ fields, photos: [...photos.values()] });
    form.reset();
    photos.forEach((file, url) => removePhoto(url));
    previews.replaceChildren();
    photoStatus.textContent = '';
    cakeCart.show(id);
  } catch {
    error.textContent = 'Your cake could not be saved. Check browser storage or try smaller photos, then try again.';
  } finally {
    form.inert = false;
    saving = false;
    submit.disabled = false;
  }
};
