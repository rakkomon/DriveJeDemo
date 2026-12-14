import { ApiError, getBooking } from './api.js';
import { escapeHtml, formatMonth, formatTransmission } from './format.js';
import { getIcon } from './icons.js';

const root = document.querySelector('#root');
if (!root) throw new Error('Missing booking confirmation root');

const bookingId = decodeURIComponent(window.location.pathname.split('/').pop() ?? '');
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function statusLabel(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function renderLoading() {
  root.innerHTML = `
    <section class="confirmation-shell" aria-busy="true">
      <div class="skeleton-block skeleton-line short"></div>
      <div class="skeleton-block skeleton-line"></div>
      <div class="skeleton-block skeleton-image"></div>
    </section>
  `;
}

function renderNotFound() {
  document.title = 'Booking not found — DriveJe Prototype';
  root.innerHTML = `
    <section class="detail-shell list-state" role="status">
      <div class="state-card">
        ${getIcon('info')}
        <h1>Booking not found</h1>
        <p>The booking reference is invalid or no longer available.</p>
        <a class="primary-button" href="/">Back to schools</a>
      </div>
    </section>
  `;
}

function renderError() {
  root.innerHTML = `
    <section class="detail-shell list-state" role="alert">
      <div class="state-card">
        ${getIcon('info')}
        <h1>Unable to load booking</h1>
        <p>Check the local server and try again.</p>
        <button class="primary-button" type="button" data-action="retry">Try again</button>
      </div>
    </section>
  `;
}

function renderConfirmation(booking) {
  document.title = 'Slot reserved — DriveJe Prototype';
  root.innerHTML = `
    <section class="confirmation-shell">
      <span class="success-pill">${getIcon('check')} Slot reserved</span>
      <h1 class="confirmation-title">Your monthly slot is reserved</h1>
      <p class="confirmation-intro">Keep this synthetic booking reference for the demo.</p>
      <dl class="confirmation-card">
        <div class="summary-row">
          <dt>Academy</dt>
          <dd>${escapeHtml(booking.academy.name)}<br><span class="rating-count">${escapeHtml(booking.academy.city)}, ${escapeHtml(booking.academy.state)}</span></dd>
        </div>
        <div class="summary-row"><dt>Month</dt><dd>${escapeHtml(formatMonth(booking.month))}</dd></div>
        <div class="summary-row"><dt>Licence</dt><dd>${escapeHtml(booking.license_type)}</dd></div>
        <div class="summary-row"><dt>Transmission</dt><dd>${formatTransmission(booking.transmission)}</dd></div>
        <div class="summary-row"><dt>Reference</dt><dd class="reference-value">${escapeHtml(booking.id)}</dd></div>
        <div class="summary-row"><dt>Status</dt><dd><span class="status-pill ${escapeHtml(booking.status)}">${statusLabel(booking.status)}</span></dd></div>
      </dl>
      <p class="no-payment-note">This reserves a monthly demonstration slot. No payment is taken in this prototype.</p>
      <div class="confirmation-actions">
        <a class="primary-button" href="/bookings">View my bookings</a>
        <a class="secondary-button" href="/">Back to schools</a>
      </div>
    </section>
  `;
}

async function loadBooking() {
  if (!uuidPattern.test(bookingId)) {
    renderNotFound();
    return;
  }

  renderLoading();
  try {
    const booking = await getBooking(bookingId);
    renderConfirmation(booking);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
      renderNotFound();
      return;
    }
    renderError();
  }
}

root.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="retry"]')) loadBooking();
});

loadBooking();
