// Classes and class-details share the same catalog and gallery.
(() => {
  const $ = selector => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const { sessions, favorites, preview, gallery } = bakeryClasses;
  const sample = preview && !sessions.length;
  const classes = sample ? [preview] : sessions.filter(c => Number.isFinite(Date.parse(c.start)))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric',
    year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 });
  const price = amount => money.format(Math.round(amount * 100) / 100);
  const end = c => Date.parse(c.start) + c.minutes * 60000;
  const past = c => end(c) <= Date.now();
  const started = c => Date.parse(c.start) <= Date.now();
  const date = c => c.start ? format.format(new Date(c.start)) : 'Date & time to be announced';
  function duration(c) {
    const hours = Math.floor(c.minutes / 60);
    const minutes = c.minutes % 60;
    return [hours && (hours + (hours === 1 ? ' hour' : ' hours')), minutes && (minutes + ' min')].filter(Boolean).join(' ');
  }
  const spots = c => c.spots + (c.spots === 1 ? ' spot left' : ' spots left');
  const url = c => 'class-details.html?id=' + encodeURIComponent(c.id);
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const photos = c => c.photos?.length ? c.photos : [favorites.find(t => t.id === c.topic)?.image || 'assets/classes/icing.svg'];
  const image = (src, alt = '') => `<img class="${src.endsWith('.svg') && !src.includes('/about/') ? 'drawing' : ''}" src="${esc(src)}" alt="${esc(alt)}">`;
  const status = c => {
    const state = past(c) ? 'Ended' : started(c) ? 'In Progress' : c.spots <= 0 ? 'Sold Out' : c.spots <= 3 ? 'Almost Full' : 'Available';
    return `<span class="badge" data-state="${state}">${state}</span>`;
  };
  const example = c => c === preview ? '<span class="sample">Preview only</span>' : '';
  const icons = {
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M7 3v4m10-4v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a7 6 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 3q4 1 4 6"/>',
    pin: '<path d="M20 10Q20 15 12 22Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
    heart: '<path d="M12 21 4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z"/>'
  };
  function fact(icon, text) {
    return `<li><svg viewBox="0 0 24 24" aria-hidden="true">${icons[icon]}</svg>${esc(text)}</li>`;
  }

  function setupDialog(dialog) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }
  document.querySelectorAll('.classes dialog').forEach(setupDialog);

  function showGallery(title, pictures, index = 0) {
    const dialog = $('#gallery');
    const prev = $('#gallery .previous');
    const next = $('#gallery .next');
    $('#photo-title').textContent = title;
    prev.hidden = next.hidden = pictures.length < 2;
    function change(step) {
      index = (index + step + pictures.length) % pictures.length;
      const photo = $('#large-photo');
      photo.src = pictures[index];
      photo.alt = title + ' — ' + (index + 1);
      $('#position').textContent = (index + 1) + ' of ' + pictures.length;
    }
    prev.onclick = () => change(-1);
    next.onclick = () => change(1);
    dialog.onkeydown = e => {
      if (e.key === 'ArrowLeft') change(-1);
      if (e.key === 'ArrowRight') change(1);
    };
    change(0);
    dialog.showModal();
  }

  function upcomingCard(c) {
    return `<article class="panel class-card">
      <div class="art">${image(photos(c)[0])}</div>
      <div class="card-body">
        <div class="badges">${status(c)}${example(c)}</div>
        <h3>${esc(c.title)}</h3>
        <ul class="facts">
          ${fact('calendar', date(c))}${fact('clock', duration(c))}${fact('people', spots(c))}
        </ul>
        <div class="card-foot"><span><strong>${price(c.price)}</strong> per person</span>
          <a class="pill" href="${url(c)}">View Class</a>
        </div>
      </div>
    </article>`;
  }

  function renderCatalog() {
    const upcoming = classes.filter(c => !past(c));
    const previous = classes.filter(past).reverse();
    $('#upcoming').innerHTML = upcoming.map(upcomingCard).join('');
    $('#empty-calendar').hidden = upcoming.length > 0;

    const track = $('#favorites');
    track.innerHTML = favorites.map(t => {
      const scheduled = upcoming.some(c => c.topic === t.id);
      return `<article class="panel favorite">
        <div class="art">${image(t.image)}</div>
        <div class="card-body">
          <span class="availability">${scheduled ? 'Upcoming Class' : 'No Upcoming Dates'}</span>
          <h3>${esc(t.title)}</h3><p>${esc(t.intro)}</p>
          <button type="button" class="pill">Learn More</button>
        </div>
      </article>`;
    }).join('');
    track.querySelectorAll('button').forEach((button, index) => {
      const topic = favorites[index];
      button.setAttribute('aria-label', 'Learn More about ' + topic.title);
      button.onclick = () => {
        const dates = upcoming.filter(c => c.topic === topic.id);
        $('#topic-info').innerHTML = `<div class="art">${image(topic.image)}</div>
          <h2 id="topic-title">${esc(topic.title)}</h2><p>${esc(topic.more)}</p>` +
          (dates.length ? dates.map(c => `<a class="pill" href="${url(c)}">${esc(c.title)} · ${date(c)}</a>`).join('')
          : '<p>No upcoming dates. Follow us for the next class announcement.</p>' + $('.follow').outerHTML);
        $('#topic').showModal();
      };
    });
    const single = favorites.length <= 1;
    $('.slider .previous').hidden = $('.slider .next').hidden = single;
    if (single) $('.slider').removeAttribute('aria-roledescription');
    function slide(direction) {
      if (single) return;
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      const max = track.scrollWidth - track.clientWidth;
      if (direction > 0 && track.scrollLeft >= max - 1) track.scrollLeft = 0;
      else if (direction < 0 && track.scrollLeft <= 1) track.scrollLeft = max;
      else track.scrollBy({ left: direction * step });
    }
    $('.slider .previous').onclick = () => slide(-1);
    $('.slider .next').onclick = () => slide(1);

    const history = $('#past');
    if (previous.length) {
      history.innerHTML = previous.map(c => `<article class="panel class-card">
        <div class="art">${image(photos(c)[0])}</div>
        <div class="card-body">
          <span class="availability">${date(c)}</span>
          <h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>
          <button type="button" class="pill">View Gallery</button>
        </div>
      </article>`).join('');
      history.querySelectorAll('article').forEach((card, i) => {
        const item = previous[i];
        card.onclick = () => showGallery(item.title, photos(item));
      });
    } else {
      if (!gallery.length) {
        history.innerHTML = '<div class="memory blank" aria-hidden="true"></div>'.repeat(3);
        return;
      }
      history.innerHTML = gallery.map((src, i) => `<button type="button" class="memory" aria-label="View Gallery, image ${i + 1}">${image(src)}</button>`).join('');
      history.insertAdjacentHTML('beforeend', '<button type="button" class="pill browse-photos">View Gallery</button>');
      history.querySelectorAll('.memory').forEach((button, i) => {
        button.onclick = () => showGallery('A Look Back', gallery, i);
      });
      history.querySelector('.browse-photos').onclick = () => showGallery('A Look Back', gallery);
    }
  }

  function renderDetails(c) {
    const details = $('#details');
    if (!c) {
      details.innerHTML = '<div class="missing"><h1>Class Unavailable</h1><p>Visit our class calendar for upcoming dates.</p><a class="pill" href="classes.html">Explore Classes</a></div>';
      return;
    }
    const pictures = photos(c);
    document.title = c.title + ' | Sweet Elevation Bakery';
    const noBooking = started(c) || c.spots <= 0;
    const button = past(c) ? 'Class Ended' : started(c) ? 'In Progress' : c.spots <= 0 ? 'Sold Out' : 'Reserve Your Spot';
    details.innerHTML = `<div class="class-photo">
        <button class="art main-photo" aria-label="Open gallery">${image(pictures[0], c.title)}</button>
        <div class="thumbs">${pictures.length === 1 ? '' : pictures.map((src, i) =>
          `<button class="art" aria-label="Show image ${i+1}" aria-pressed="${!i}">${image(src)}</button>`).join('')}</div>
      </div>
      <div class="overview">
        <div class="badges">${status(c)}${example(c)}</div>
        <h1>${esc(c.title)}</h1><p>${esc(c.description)}</p>
        <ul class="facts">${fact('calendar', date(c))}${fact('clock', duration(c))}
          ${fact('pin', c.location || bakeryClasses.location)}
          ${fact('heart', c.ages + ' · ' + c.level)}${started(c) ? '' : fact('people', spots(c))}</ul>
        <div class="card-foot"><span><strong>${price(c.price)}</strong> per person</span>
          <button type="button" class="pill" id="reserve" aria-controls="reservation" aria-expanded="false" ${noBooking ? 'disabled' : ''}>${button}</button>
        </div>
      </div>`;
    let selected = 0;
    $('.main-photo').onclick = () => showGallery(c.title, pictures, selected);
    const thumbnails = document.querySelectorAll('.thumbs button');
    thumbnails.forEach((thumb, index) => {
      thumb.onclick = () => {
        selected = index;
        $('.main-photo').innerHTML = image(pictures[index], c.title);
        thumbnails.forEach(b => b.setAttribute('aria-pressed', b === thumb));
      };
    });
    $('#class-info').innerHTML = [
      ['What You’ll Learn', c.learn], ['What’s Included', c.included], ['What You’ll Take Home', c.takeHome]
    ].map(([heading, copy]) => `<div><h2>${heading}</h2><p>${esc(copy)}</p></div>`).join('') +
      `<div id="policies"><h2>Important Information &amp; Class Policies</h2>
       <p>${esc(c.policies)} Please review our <a href="terms.html" target="_blank" rel="noopener">Terms &amp; Conditions</a> and <a href="terms.html#section-11" target="_blank" rel="noopener">allergy policy</a>.</p></div>`;
    if (!noBooking) setupReservation(c);
  }

  function setupReservation(c) {
    const form = $('#reservation-form');
    const qty = form.elements.quantity;
    const names = $('.names');
    qty.max = c.spots;
    $('#reserve').onclick = () => {
      $('#reserve').setAttribute('aria-expanded', 'true');
      $('#reservation').hidden = false;
      $('#reserve-title').focus({preventScroll:true});
      $('#reservation').scrollIntoView({block: 'start'});
    };
    $('#selected-class').textContent = c.title;
    $('#rate').textContent = price(c.price);

    function update() {
      const count = qty.validity.valid ? qty.valueAsNumber : 0;
      $('#headcount').textContent = count || '—';
      $('#total').textContent = count ? price(count * c.price) : '—';
      // Preserve typed names while the participant count is being edited.
      for (let i = names.children.length + 1; i <= count; i++) {
        names.insertAdjacentHTML('beforeend', `<label>
          <input class="checkout-input" name="participant${i}" type="text" aria-label="Participant ${i} full name" placeholder="Participant ${i} full name" required>
        </label>`);
      }
      [...names.children].forEach((label, i) => {
        label.hidden = label.querySelector('input').disabled = i >= count;
      });
      names.closest('fieldset').hidden = !count;
    }
    function validate(field) {
      const label = field.closest('label');
      let error = label.querySelector('.field-error');
      const value = field.value.trim();
      let message = '';
      if (field === qty && !field.validity.valid) message = c.spots === 1 ? 'Only one spot is available.' : 'Enter a whole number from 1 to ' + c.spots + '.';
      else if (field.type === 'checkbox' && !field.checked) message = 'Please agree to the class policies.';
      else if (field.required && !value) message = 'Please enter a name.';
      if (field.type === 'email' && (!field.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))) message = 'Enter a valid email address.';
      if (field.type === 'tel' && (!/^[+\d().\s-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, '')))) message = 'Enter a valid phone number.';
      if (!error && message) {
        error = document.createElement('span');
        error.className = 'field-error';
        error.id = field.name + '-error';
        label.append(error);
        field.setAttribute('aria-describedby', error.id);
      }
      if (error) error.textContent = message;
      field.setAttribute('aria-invalid', Boolean(message));
      return !message;
    }
    update();
    form.addEventListener('input', e => {
      if (e.target === qty) update();
      if (e.target.hasAttribute('aria-invalid')) validate(e.target);
    });
    form.onsubmit = event => {
      event.preventDefault();
      if (started(c) || c.spots < 1) {
        $('#reservation').hidden = true;
        renderDetails(c);
        return;
      }
      update();
      const invalid = [...form.querySelectorAll('input:enabled')].filter(input => !validate(input));
      if (invalid.length) return invalid[0].focus();
      const n = qty.valueAsNumber;
      $('#result').textContent = c.title + ' · ' + n + (n === 1 ? ' participant' : ' participants') + ' · ' + price(n * c.price);
      form.reset();
      $('#reservation').hidden = $('#reserve').hidden = true;
      $('#confirmation').hidden = false;
      $('#confirmation').focus();
    };
  }

  // Check the schedule again at the next start or end, including tabs left open.
  const active = classes.find(c => c.id === params.get('id'));
  const listing = Boolean($('#upcoming'));
  function refresh() {
    if (listing) renderCatalog();
    else {
      $('#reservation').hidden = true;
      renderDetails(active);
    }
    const changes = (listing ? classes : [active].filter(Boolean)).flatMap(c => [Date.parse(c.start), end(c)]);
    const now = Date.now();
    const next = Math.min(...changes.filter(time => time > now));
    if (Number.isFinite(next)) setTimeout(refresh, Math.min(next - now + 50, 2147483647));
  }
  refresh();
})();
