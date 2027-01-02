// Use the bakery's calendar date, even when the customer is in another time zone.
const bakeryDate = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York' });
function bakeryToday() {
  const [m, d, y] = bakeryDate.format(new Date()).split('/').map(Number);
  return new Date(y, m - 1, d);
}

function setupBakeryCalendar(trigger, onSelect, { eventDate = false } = {}) {
  const field = trigger.closest('.date-field');
  const calendar = field.querySelector('.bakery-calendar');
  const previous = calendar.querySelector('.calendar-header button:first-child');
  const next = calendar.querySelector('.calendar-header button:last-child');
  const days = calendar.querySelector('.calendar-days');
  const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });
  // Checkout remembers a date per method. Events uses one independent request date.
  const selected = new Map();
  let key = 'requested';
  let month;

  function available(date, current) {
    if (!date || date < current) return false;
    // The celebration may be on a day when the bakery is closed.
    return eventDate || (date.getDay() > 1 && !(date.getMonth() === 11 && date.getDate() === 25));
  }

  function showDate() {
    const date = selected.get(key);
    field.querySelector('.date-value').textContent = date ? fullDate.format(date) : 'Select a date';
    trigger.classList.toggle('has-date', !!date);
  }

  function closeCalendar() {
    calendar.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }

  function renderCalendar() {
    const current = bakeryToday();
    const year = month.getFullYear();
    const index = month.getMonth();
    calendar.querySelector('.calendar-header strong').textContent = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    previous.disabled = month <= current;
    days.replaceChildren();
    const lastDay = new Date(year, index + 1, 0).getDate();
    for (let day = 1; day <= lastDay; day++) {
      const date = new Date(year, index, day);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = day;
      button.setAttribute('aria-label', fullDate.format(date));
      button.setAttribute('aria-pressed', String(date.getTime() === selected.get(key)?.getTime()));
      if (day === 1) button.style.gridColumnStart = date.getDay() + 1;
      button.disabled = !available(date, current);
      button.onclick = () => {
        if (!available(date, bakeryToday())) return renderCalendar();
        selected.set(key, date);
        onSelect();
        showDate();
        closeCalendar();
        trigger.focus();
      };
      days.append(button);
    }
  }

  trigger.onclick = () => {
    if (!calendar.hidden) return closeCalendar();
    const current = bakeryToday();
    const chosen = selected.get(key);
    const start = available(chosen, current) ? chosen : current;
    month = new Date(start.getFullYear(), start.getMonth(), 1);
    renderCalendar();
    calendar.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
  };
  previous.onclick = () => {
    month.setMonth(month.getMonth() - 1);
    renderCalendar();
  };
  next.onclick = () => {
    month.setMonth(month.getMonth() + 1);
    renderCalendar();
  };
  document.addEventListener('click', event => {
    if (!field.contains(event.target)) closeCalendar();
  });
  field.addEventListener('focusout', event => {
    if (event.relatedTarget && !field.contains(event.relatedTarget)) closeCalendar();
  });
  field.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !calendar.hidden) {
      closeCalendar();
      trigger.focus();
    }
  });

  return {
    close: closeCalendar,
    weekday: () => selected.get(key)?.getDay(),
    valid: () => available(selected.get(key), bakeryToday()),
    useMethod(method) {
      closeCalendar();
      key = method;
      showDate();
    },
    reset() {
      selected.clear();
      showDate();
    }
  };
}
