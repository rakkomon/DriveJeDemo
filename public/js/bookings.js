import { lookupBookings } from './api.js';
import { escapeHtml, formatDate, formatMonth, isValidEmail, normalizeMalaysianPhone } from './format.js';
import { getIcon } from './icons.js';

const root = document.querySelector('#root');
if (!root) throw new Error('Missing bookings root');

root.innerHTML = `
  <section class="bookings-shell">
    <h1 class="lookup-title">My Bookings</h1>
    <p class="lookup-intro">Find synthetic bookings using the phone or email used during reservation.</p>
    <form id="lookup-form" class="lookup-card" autocomplete="off" novalidate>
      <label for="lookup-value">Phone or email</label>
      <input id="lookup-value" name="lookup" type="text" maxlength="320" autocomplete="off" required>
      <p id="lookup-message" class="lookup-message" aria-live="polite">Your lookup details stay out of the URL.</p>
      <button id="lookup-submit" class="primary-button" type="submit">Find my bookings</button>
    </form>
    <div id="lookup-results" class="lookup-results" aria-live="polite"></div>
  </section>
`;

const form = document.querySelector('#lookup-form');
const input = document.querySelector('#lookup-value');
const message = document.querySelector('#lookup-message');
const button = document.querySelector('#lookup-submit');
const results = document.querySelector('#lookup-results');
let searching = false;

function statusLabel(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function renderBookings(bookings) {
  if (bookings.length === 0) {
    results.innerHTML = `
      <div class="state-card" role="status">
        ${getIcon('search')}
        <h2>No bookings found</h2>
        <p>No bookings match those details.</p>
      </div>
    `;
    return;
  }

  results.innerHTML = bookings.map((booking) => `
    <a class="booking-result-card" href="/booking/${encodeURIComponent(booking.id)}">
      <div class="booking-result-top">
        <h2 class="booking-result-name">${escapeHtml(booking.academy.name)}</h2>
        <span class="status-pill ${escapeHtml(booking.status)}">${statusLabel(booking.status)}</span>
      </div>
      <p class="booking-result-meta">${getIcon('pin')} ${escapeHtml(booking.academy.city)}, ${escapeHtml(booking.academy.state)}</p>
      <p class="booking-result-meta">${getIcon('list')} ${escapeHtml(formatMonth(booking.month))} · ${escapeHtml(booking.license_type)}</p>
      <p class="booking-result-meta">${getIcon('info')} Reserved ${escapeHtml(formatDate(booking.created_at))}</p>
    </a>
  `).join('');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (searching) return;

  const value = input.value.trim();
  const phone = normalizeMalaysianPhone(value);
  const email = isValidEmail(value) ? value.toLowerCase() : '';

  if (!phone && !email) {
    message.textContent = 'Enter a valid Malaysian mobile number or email address.';
    message.classList.add('error');
    results.innerHTML = '';
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }

  searching = true;
  button.disabled = true;
  button.textContent = 'Finding bookings…';
  message.classList.remove('error');
  message.textContent = 'Searching…';
  input.setAttribute('aria-invalid', 'false');
  results.innerHTML = '<div class="skeleton-block skeleton-image" aria-hidden="true"></div>';

  try {
    const bookings = await lookupBookings(phone ? { phone } : { email });
    message.textContent = bookings.length === 0 ? 'Search complete.' : `${bookings.length} booking${bookings.length === 1 ? '' : 's'} found.`;
    renderBookings(bookings);
  } catch {
    message.textContent = 'Unable to search right now. Check the local server and try again.';
    message.classList.add('error');
    results.innerHTML = '<button class="secondary-button" type="button" data-action="retry">Try again</button>';
  } finally {
    searching = false;
    button.disabled = false;
    button.textContent = 'Find my bookings';
  }
});

results.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="retry"]')) {
    form.requestSubmit();
  }
});
