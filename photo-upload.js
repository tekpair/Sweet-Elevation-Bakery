// Shared by the cake order and the event inquiry. Photos stay in this form until it is reset.
function setupPhotoUpload(form, action) {
  const picker = form.querySelector('#photos');
  const zone = form.querySelector('.drop-zone');
  const previews = form.querySelector('#previews');
  const photoStatus = form.querySelector('#photo-status');
  const photos = new Map();
  let pending = 0;

  function removePhoto(url) {
    URL.revokeObjectURL(url);
    photos.delete(url);
  }

  async function addPhotos(files) {
    if (form.inert || !files.length) return;
    photoStatus.textContent = '';
    pending++;
    action.disabled = true;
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
          if (form.inert) return;
          removePhoto(url);
          preview.remove();
        };
        preview.append(img, remove);
        previews.append(preview);
      }
    } finally {
      pending--;
      action.disabled = pending > 0;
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

  return {
    get pending() { return pending > 0; },
    get files() { return [...photos.values()]; },
    reset() {
      photos.forEach((file, url) => removePhoto(url));
      previews.replaceChildren();
      photoStatus.textContent = '';
    }
  };
}
