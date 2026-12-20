import {
  ApiError,
  academyLogin,
  academyLogout,
  getAcademyBooking,
  getAcademyMe,
  getAcademyOverview,
  getAcademySlots,
  listAcademyBookings,
  updateAcademyBooking,
  updateAcademySlot,
} from './api.js';
import { escapeHtml, formatDate, formatMonth, formatTransmission } from './format.js';
import { getIcon } from './icons.js';

const root = document.querySelector('#root');
if (!root) throw new Error('Missing academy admin root');

const state = {
  me: undefined,
  month: '',
  status: '',
  search: '',
  page: 1,
  limit: 10,
  total: 0,
  overview: undefined,
  slots: [],
  drawerBooking: undefined,
};

let bookingRequest = 0;

function statusLabel(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function renderLoading() {
  root.innerHTML = '<div class="admin-loading" aria-busy="true"><div class="skeleton-block skeleton-image"></div></div>';
}

function renderLogin(message = '') {
  document.title = 'Academy login — DriveJe Prototype';
  root.innerHTML = `
    <main class="admin-login-page">
      <section class="admin-login-card" aria-labelledby="login-title">
        <span class="admin-brand-mark"><img src="/assets/brand/logo-horizontal.png" alt="DriveJe!"></span>
        <h1 id="login-title">Academy login</h1>
        <p>Sign in with a seeded synthetic academy credential.</p>
        <form id="academy-login-form" autocomplete="off">
          <label for="academy-email">Email</label>
          <input id="academy-email" name="email" type="email" autocomplete="off" required>
          <label for="academy-password">Password</label>
          <input id="academy-password" name="password" type="password" maxlength="200" autocomplete="off" required>
          <p id="login-error" class="admin-form-error" role="alert">${escapeHtml(message)}</p>
          <button class="admin-primary-button" type="submit">Sign in</button>
        </form>
        <p class="admin-login-note">Monthly slot administration · no payment in this demo</p>
      </section>
    </main>
  `;

  const form = document.querySelector('#academy-login-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Signing in…';

    try {
      const email = document.querySelector('#academy-email').value.trim().toLowerCase();
      const password = document.querySelector('#academy-password').value;
      await academyLogin(email, password);
      await initializeDashboard();
    } catch (error) {
      const text = error instanceof ApiError && error.status === 401
        ? 'Email or password is incorrect.'
        : 'Unable to sign in. Check the local server and try again.';
      renderLogin(text);
    }
  });
}

function renderShell() {
  document.title = `${state.me.academy.name} admin — DriveJe Prototype`;
  root.innerHTML = `
    <div class="admin-layout">
      <aside class="admin-sidebar">
        <div class="admin-brand"><img src="/assets/brand/logo-horizontal.png" alt="DriveJe!"><span>Academy</span></div>
        <nav class="admin-nav" aria-label="Academy administration">
          <a href="#bookings-panel">${getIcon('list')} Bookings</a>
          <a href="#capacity-panel">${getIcon('sparkle')} Monthly capacity</a>
        </nav>
        <button id="logout-button" class="admin-logout" type="button">Log out</button>
      </aside>
      <div class="admin-workspace">
        <header class="admin-topbar">
          <div>
            <h1>${escapeHtml(state.me.academy.name)}</h1>
            <p>Monthly slot reservation · no payment in this demo</p>
          </div>
          <span class="admin-user">${escapeHtml(state.me.user.email)}</span>
        </header>
        <section id="metric-cards" class="admin-metrics" aria-label="Monthly metrics"></section>
        <section id="bookings-panel" class="admin-panel">
          <div class="admin-panel-heading">
            <div><h2>Bookings</h2><p>Only bookings belonging to this academy appear here.</p></div>
          </div>
          <form id="booking-filters" class="booking-filters">
            <label>Month<select id="filter-month">${state.slots.map((slot) => `<option value="${slot.month}">${formatMonth(slot.month)}</option>`).join('')}</select></label>
            <label>Status<select id="filter-status">
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select></label>
            <label class="filter-search">Booking reference<input id="filter-search-input" type="search" maxlength="64" placeholder="Search reference" autocomplete="off"></label>
            <button class="admin-secondary-button" type="submit">Apply</button>
          </form>
          <div id="bookings-table" aria-live="polite"></div>
          <div class="admin-pagination">
            <button id="page-previous" class="admin-secondary-button" type="button">Previous</button>
            <span id="page-label"></span>
            <button id="page-next" class="admin-secondary-button" type="button">Next</button>
          </div>
        </section>
        <section id="capacity-panel" class="admin-panel">
          <div class="admin-panel-heading">
            <div><h2>Monthly capacity</h2><p>Pending and confirmed bookings reserve seats. Zero means Not open.</p></div>
          </div>
          <div id="capacity-grid" class="capacity-grid"></div>
        </section>
      </div>
    </div>
    <div id="drawer-root"></div>
  `;

  document.querySelector('#filter-month').value = state.month;
  document.querySelector('#logout-button').addEventListener('click', async () => {
    try { await academyLogout(); } catch { state.me = undefined; }
    state.me = undefined;
    renderLogin();
  });

  document.querySelector('#booking-filters').addEventListener('submit', (event) => {
    event.preventDefault();
    state.month = document.querySelector('#filter-month').value;
    state.status = document.querySelector('#filter-status').value;
    state.search = document.querySelector('#filter-search-input').value.trim();
    state.page = 1;
    renderMetrics();
    loadOverview();
    loadBookings();
  });

  document.querySelector('#filter-month').addEventListener('change', (event) => {
    state.month = event.target.value;
    state.page = 1;
    loadOverview();
    loadBookings();
  });
  document.querySelector('#filter-status').addEventListener('change', (event) => {
    state.status = event.target.value;
    state.page = 1;
    loadBookings();
  });
  document.querySelector('#page-previous').addEventListener('click', () => {
    if (state.page <= 1) return;
    state.page -= 1;
    loadBookings();
  });
  document.querySelector('#page-next').addEventListener('click', () => {
    if (state.page >= Math.max(1, Math.ceil(state.total / state.limit))) return;
    state.page += 1;
    loadBookings();
  });
}

function renderMetrics() {
  const container = document.querySelector('#metric-cards');
  if (!container || !state.overview) return;
  const metrics = [
    ['Total', state.overview.total],
    ['Confirmed', state.overview.confirmed],
    ['Pending', state.overview.pending],
    ['Cancelled', state.overview.cancelled],
  ];
  container.innerHTML = metrics.map(([label, value]) => `
    <article class="admin-metric-card">
      <strong>${value}</strong>
      <span>${label}</span>
      <small>${formatMonth(state.month)}</small>
    </article>
  `).join('');
}

async function loadOverview() {
  try {
    state.overview = await getAcademyOverview(state.month);
    renderMetrics();
  } catch (error) {
    handleProtectedError(error);
  }
}

function renderBookingsTable(response) {
  const container = document.querySelector('#bookings-table');
  if (!container) return;

  if (response.data.length === 0) {
    container.innerHTML = '<div class="admin-empty">No bookings match these filters.</div>';
  } else {
    container.innerHTML = `
      <div class="admin-table-scroll">
        <table class="admin-table">
          <thead><tr><th>Student</th><th>Contact</th><th>Month</th><th>Licence</th><th>Status</th><th>Created</th><th></th></tr></thead>
          <tbody>
            ${response.data.map((booking) => `
              <tr>
                <td><strong>${escapeHtml(booking.student_name)}</strong></td>
                <td><span>${escapeHtml(booking.phone)}</span><small>${escapeHtml(booking.email)}</small></td>
                <td>${formatMonth(booking.month)}</td>
                <td>${escapeHtml(booking.license_type)}<small>${formatTransmission(booking.transmission)}</small></td>
                <td><span class="admin-status ${booking.status}">${statusLabel(booking.status)}</span></td>
                <td>${formatDate(booking.created_at)}</td>
                <td><button class="admin-table-action" type="button" data-booking-id="${booking.id}">View</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  const pages = Math.max(1, Math.ceil(state.total / state.limit));
  document.querySelector('#page-label').textContent = `Page ${state.page} of ${pages} · ${state.total} bookings`;
  document.querySelector('#page-previous').disabled = state.page <= 1;
  document.querySelector('#page-next').disabled = state.page >= pages;
}

async function loadBookings() {
  const requestId = ++bookingRequest;
  const container = document.querySelector('#bookings-table');
  if (container) container.innerHTML = '<div class="admin-empty" aria-busy="true">Loading bookings…</div>';

  try {
    const response = await listAcademyBookings({
      month: state.month,
      status: state.status,
      search: state.search,
      page: state.page,
      limit: state.limit,
    });
    if (requestId !== bookingRequest) return;
    state.total = response.total;
    renderBookingsTable(response);
  } catch (error) {
    if (requestId !== bookingRequest) return;
    if (!handleProtectedError(error) && container) {
      container.innerHTML = '<div class="admin-empty">Unable to load bookings. Try again.</div>';
    }
  }
}

function renderCapacity() {
  const container = document.querySelector('#capacity-grid');
  if (!container) return;

  container.innerHTML = state.slots.map((slot) => {
    const stateLabel = !slot.allocated ? 'Unallocated' : slot.capacity === 0 ? 'Not open' : slot.remaining === 0 ? 'Full' : `${slot.remaining} remaining`;
    return `
      <article class="capacity-card" data-slot-card="${slot.month}">
        <div class="capacity-heading"><h3>${formatMonth(slot.month)}</h3><span class="capacity-state">${stateLabel}</span></div>
        <div class="capacity-counts"><span>Capacity <strong>${slot.capacity}</strong></span><span>Reserved <strong>${slot.reserved}</strong></span><span>Remaining <strong>${slot.remaining}</strong></span></div>
        <div class="capacity-editor">
          <button type="button" data-slot-step="-1" data-month="${slot.month}" aria-label="Decrease ${formatMonth(slot.month)} capacity">−</button>
          <input type="number" min="0" max="10000" step="1" value="${slot.capacity}" data-slot-input="${slot.month}" aria-label="${formatMonth(slot.month)} capacity">
          <button type="button" data-slot-step="1" data-month="${slot.month}" aria-label="Increase ${formatMonth(slot.month)} capacity">+</button>
          <button class="admin-primary-button" type="button" data-slot-save="${slot.month}">Save</button>
        </div>
        <p class="slot-feedback" data-slot-feedback="${slot.month}" aria-live="polite"></p>
      </article>
    `;
  }).join('');
}

function closeDrawer() {
  state.drawerBooking = undefined;
  const container = document.querySelector('#drawer-root');
  if (container) container.innerHTML = '';
}

function renderDrawer(booking, message = '') {
  state.drawerBooking = booking;
  const container = document.querySelector('#drawer-root');
  const actions = booking.status === 'pending'
    ? `<button class="admin-primary-button" data-transition="confirm">Confirm</button><button class="admin-danger-button" data-transition="reject">Reject</button><button class="admin-secondary-button" data-transition="cancel">Cancel</button>`
    : booking.status === 'confirmed'
      ? '<button class="admin-secondary-button" data-transition="cancel">Cancel booking</button>'
      : '';

  container.innerHTML = `
    <div class="drawer-backdrop" data-drawer-close></div>
    <aside class="booking-drawer" aria-label="Booking details">
      <div class="drawer-heading"><div><span class="admin-status ${booking.status}">${statusLabel(booking.status)}</span><h2>Booking details</h2></div><button class="drawer-close" type="button" data-drawer-close aria-label="Close booking details">×</button></div>
      <dl class="drawer-fields">
        ${[
          ['Student', booking.student_name],
          ['Phone', booking.phone],
          ['Email', booking.email],
          ['Month', formatMonth(booking.month)],
          ['Licence', booking.license_type],
          ['Transmission', formatTransmission(booking.transmission)],
          ['Reference', booking.id],
          ['Created', formatDate(booking.created_at)],
          ['Updated', formatDate(booking.updated_at)],
        ].map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}
      </dl>
      <p class="drawer-feedback" role="status">${escapeHtml(message)}</p>
      <div class="drawer-actions">${actions}</div>
      <p class="drawer-note">No payment is collected. Rejecting or cancelling releases the reserved seat.</p>
    </aside>
  `;
}

async function openDrawer(id) {
  const container = document.querySelector('#drawer-root');
  container.innerHTML = '<div class="drawer-backdrop" data-drawer-close></div><aside class="booking-drawer" aria-busy="true"><p class="admin-empty">Loading booking…</p></aside>';
  try {
    const booking = await getAcademyBooking(id);
    renderDrawer(booking);
  } catch (error) {
    if (!handleProtectedError(error)) {
      container.innerHTML = '<div class="drawer-backdrop" data-drawer-close></div><aside class="booking-drawer"><p class="admin-empty">Unable to load this booking.</p><button class="admin-secondary-button" data-drawer-close>Close</button></aside>';
    }
  }
}

function handleProtectedError(error) {
  if (error instanceof ApiError && error.status === 401) {
    renderLogin('Your session expired. Sign in again.');
    return true;
  }
  return false;
}

root.addEventListener('click', async (event) => {
  const close = event.target.closest('[data-drawer-close]');
  if (close) {
    closeDrawer();
    return;
  }

  const view = event.target.closest('[data-booking-id]');
  if (view) {
    await openDrawer(view.dataset.bookingId);
    return;
  }

  const transition = event.target.closest('[data-transition]');
  if (transition && state.drawerBooking) {
    transition.disabled = true;
    try {
      const result = await updateAcademyBooking(state.drawerBooking.id, transition.dataset.transition);
      if (state.month === result.data.month) {
        state.overview = result.overview;
        renderMetrics();
      }
      state.slots = state.slots.map((slot) => slot.month === result.slot.month ? result.slot : slot);
      renderCapacity();
      renderDrawer(result.data, `Booking ${result.data.status}. Seat counts updated.`);
      await loadBookings();
    } catch (error) {
      if (!handleProtectedError(error)) {
        renderDrawer(state.drawerBooking, error instanceof ApiError ? error.message : 'Unable to update this booking.');
      }
    }
    return;
  }

  const step = event.target.closest('[data-slot-step]');
  if (step) {
    const input = document.querySelector(`[data-slot-input="${step.dataset.month}"]`);
    const value = Number(input.value) || 0;
    input.value = String(Math.max(0, Math.min(10_000, value + Number(step.dataset.slotStep))));
    return;
  }

  const save = event.target.closest('[data-slot-save]');
  if (save) {
    const month = save.dataset.slotSave;
    const input = document.querySelector(`[data-slot-input="${month}"]`);
    const feedback = document.querySelector(`[data-slot-feedback="${month}"]`);
    const capacity = Number(input.value);
    if (!Number.isInteger(capacity) || capacity < 0 || capacity > 10_000) {
      feedback.textContent = 'Enter a whole number from 0 to 10,000.';
      feedback.className = 'slot-feedback conflict';
      return;
    }

    save.disabled = true;
    feedback.textContent = 'Saving…';
    feedback.className = 'slot-feedback';
    try {
      const slot = await updateAcademySlot(month, capacity);
      state.slots = state.slots.map((item) => item.month === month ? slot : item);
      renderCapacity();
      document.querySelector(`[data-slot-feedback="${month}"]`).textContent = 'Capacity saved. Student availability is updated.';
      document.querySelector(`[data-slot-feedback="${month}"]`).className = 'slot-feedback success';
      if (state.month === month) await loadOverview();
    } catch (error) {
      if (!handleProtectedError(error)) {
        feedback.textContent = error instanceof ApiError ? error.message : 'Unable to save capacity.';
        feedback.className = 'slot-feedback conflict';
        save.disabled = false;
      }
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeDrawer();
});

async function initializeDashboard() {
  renderLoading();
  try {
    const [me, slots] = await Promise.all([getAcademyMe(), getAcademySlots()]);
    state.me = me;
    state.slots = slots;
    if (!state.month || !slots.some((slot) => slot.month === state.month)) {
      state.month = slots[0]?.month ?? '';
    }
    renderShell();
    renderCapacity();
    await Promise.all([loadOverview(), loadBookings()]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) renderLogin();
    else renderLogin('Unable to load the academy dashboard. Check the local server.');
  }
}

initializeDashboard();
