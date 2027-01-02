// Keep the select as the form value and event source for each existing form.
(() => {
  for (const select of document.querySelectorAll('select:not([multiple])')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'bakery-choice';
    wrapper.innerHTML = `
      <button type="button" class="checkout-input choice-trigger" role="combobox"
        aria-expanded="false" aria-haspopup="listbox"><span></span></button>
      <div class="choice-list" role="listbox" hidden></div>`;
    const button = wrapper.querySelector('button');
    const list = wrapper.querySelector('.choice-list');
    const label = select.labels[0];
    button.id = select.id + '-trigger';
    list.id = select.id + '-list';
    label.id ||= select.id + '-label';
    label.htmlFor = button.id;
    button.setAttribute('aria-labelledby', label.id);
    button.setAttribute('aria-controls', list.id);
    button.setAttribute('aria-required', String(select.required));
    button.setAttribute('aria-describedby', select.getAttribute('aria-describedby') || '');
    list.setAttribute('aria-labelledby', label.id);
    select.before(wrapper);
    wrapper.prepend(select);
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.addEventListener('focus', () => button.focus());

    let active;
    let search = '';
    let timer;

    function sync() {
      button.querySelector('span').textContent = select.selectedOptions[0]?.text || '';
      button.classList.toggle('is-empty', !select.value);
      button.disabled = select.disabled;
      if (select.hasAttribute('aria-invalid')) button.setAttribute('aria-invalid', 'true');
      else button.removeAttribute('aria-invalid');
    }

    function close() {
      list.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      button.removeAttribute('aria-activedescendant');
      search = '';
    }

    function highlight(row, scroll = true) {
      if (!row) return;
      active?.classList.remove('active');
      active = row;
      row.classList.add('active');
      button.setAttribute('aria-activedescendant', row.id);
      if (scroll) row.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }

    function choose(row) {
      select.selectedIndex = Number(row.dataset.index);
      close();
      button.focus({ preventScroll: true });
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function open() {
      list.replaceChildren();
      for (const option of select.options) {
        if (option.disabled || option.hidden || (select.required && !option.value)) continue;
        const row = document.createElement('div');
        row.id = list.id + '-' + option.index;
        row.dataset.index = option.index;
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(option.selected));
        row.textContent = option.text;
        row.onpointermove = () => highlight(row, false);
        row.onclick = () => choose(row);
        list.append(row);
      }
      button.setAttribute('aria-expanded', 'true');
      list.hidden = false;
      wrapper.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      highlight(list.querySelector('[aria-selected="true"]') || list.firstElementChild);
    }

    button.onclick = () => list.hidden ? open() : close();
    button.onkeydown = event => {
      const key = event.key;
      if (key === 'Tab') return close();
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (key === 'Escape') return close();
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        return list.hidden ? open() : choose(active);
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key) && key.length !== 1) return;
      event.preventDefault();
      const opening = list.hidden;
      if (opening) open();
      if (key === 'Home') return highlight(list.firstElementChild);
      if (key === 'End') return highlight(list.lastElementChild);
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        if (!opening) highlight(key === 'ArrowDown' ? active.nextElementSibling : active.previousElementSibling);
        return;
      }
      clearTimeout(timer);
      search += key.toLowerCase();
      timer = setTimeout(() => { search = ''; }, 650);
      highlight([...list.children].find(row => row.textContent.toLowerCase().startsWith(search)));
    };
    list.onmousedown = event => event.preventDefault();
    document.addEventListener('click', event => {
      if (!list.hidden && !wrapper.contains(event.target)) close();
    }, true);
    select.addEventListener('change', sync);
    select.form.addEventListener('reset', () => { close(); setTimeout(sync); });
    window.addEventListener('pageshow', sync);
    new MutationObserver(sync).observe(select, {
      attributes: true, attributeFilter: ['disabled', 'aria-invalid'], childList: true, subtree: true
    });
    sync();
  }
})();
