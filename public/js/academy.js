import { ApiError, getAcademy, getAvailability } from './api.js';
import { escapeHtml, formatBadgeTag, formatCount, formatMonth, formatMYR } from './format.js';
import { getIcon } from './icons.js';
import { mountBookingForm } from './booking-form.js';

const root = document.querySelector('#root');
if (!root) throw new Error('Missing academy detail root');

const pathId = decodeURIComponent(window.location.pathname.split('/').pop() ?? '');
let academy;
let availability = [];
let selectedMonth;
let updateBookingForm;

function renderSkeleton() {
  document.title = 'Loading academy — DriveJe Prototype';
  root.innerHTML = `
    <section class="detail-shell" aria-busy="true" aria-label="Loading academy">
      <div class="skeleton-block detail-skeleton-hero"></div>
      <div class="detail-skeleton-content">
        <div class="skeleton-block skeleton-line short"></div>
        <div class="skeleton-block skeleton-line"></div>
        <div class="skeleton-block skeleton-line short"></div>
        <div class="skeleton-block skeleton-image"></div>
      </div>
    </section>
  `;
}

function renderNotFound() {
  document.title = 'Academy not found — DriveJe Prototype';
  root.innerHTML = `
    <section class="detail-shell list-state" role="status">
      <div class="state-card">
        ${getIcon('info')}
        <h1>Academy not found</h1>
        <p>The academy may have been removed or the link is invalid.</p>
        <a class="primary-button" href="/">Back to schools</a>
      </div>
    </section>
  `;
}

function renderError() {
  document.title = 'Unable to load academy — DriveJe Prototype';
  root.innerHTML = `
    <section class="detail-shell list-state" role="alert">
      <div class="state-card">
        ${getIcon('info')}
        <h1>Unable to load academy</h1>
        <p>Check the local server and try again.</p>
        <button class="primary-button" type="button" data-action="retry">Try again</button>
      </div>
    </section>
  `;
}

function renderAvailability() {
  const container = document.querySelector('#availability-content');
  if (!container) return;

  if (availability.length === 0) {
    container.innerHTML = '<p class="empty-inline">No monthly availability is currently open.</p>';
    return;
  }

  container.innerHTML = `
    <div class="month-pills" aria-label="Monthly slot availability">
      ${availability.map((slot) => {
        const notOpen = slot.capacity === 0;
        const full = !notOpen && slot.remaining === 0;
        const disabled = notOpen || full;
        const label = notOpen ? 'Not open' : full ? 'Full' : `${slot.remaining} slots`;
        const selected = !disabled && slot.month === selectedMonth;
        const classes = [
          'month-pill',
          notOpen ? 'not-open' : '',
          full ? 'full' : '',
          selected ? 'selected' : '',
        ].filter(Boolean).join(' ');

        return `
          <button
            class="${classes}"
            type="button"
            data-month="${slot.month}"
            aria-label="${escapeHtml(formatMonth(slot.month))}: ${label}"
            aria-pressed="${selected}"
            ${disabled ? 'disabled aria-disabled="true"' : ''}
          >
            <span class="month-name">${escapeHtml(formatMonth(slot.month))}</span>
            <strong class="month-status">${label}</strong>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderInstructors(instructors) {
  if (instructors.length === 0) {
    return '<p class="empty-inline">No instructor profiles are available.</p>';
  }

  const average = instructors.reduce((total, instructor) => total + Number(instructor.rating_avg), 0) / instructors.length;

  return `
    <div class="instructor-list">
      ${instructors.map((instructor) => `
        <article class="instructor-card">
          <span class="initials-circle" aria-hidden="true">${escapeHtml(instructor.initials)}</span>
          <div>
            <h3 class="instructor-name">${escapeHtml(instructor.name)}</h3>
            <div class="instructor-rating">
              ${getIcon('star')}
              <strong>${Number(instructor.rating_avg).toFixed(1)}</strong>
              <span>(${formatCount(instructor.rating_count)})</span>
              <span>·</span>
              <span>${instructor.years} yrs</span>
            </div>
          </div>
          <div class="language-list" aria-label="Languages">
            ${instructor.languages.map((language) => `<span class="language-pill">${escapeHtml(language)}</span>`).join('')}
          </div>
        </article>
      `).join('')}
    </div>
    <p class="instructor-note">
      ${getIcon('info')}
      <span>Avg. instructor rating: ${average.toFixed(1)} · Specific instructor assigned after enrolment.</span>
    </p>
  `;
}

function renderDetail() {
  const badge = formatBadgeTag(academy.badge_tag);
  selectedMonth = availability.find((slot) => slot.capacity > 0 && slot.remaining > 0)?.month;
  document.title = `${academy.name} — DriveJe Prototype`;

  root.innerHTML = `
    <article class="detail-shell">
      <header class="detail-hero">
        <img src="${escapeHtml(academy.hero_image)}" alt="${escapeHtml(academy.name)}" width="640" height="360">
        <a class="back-button" href="/" aria-label="Back to schools">${getIcon('chevron')}</a>
      </header>
      <div class="detail-content">
        <div class="chip-row" aria-label="Academy features">
          ${academy.license_types.map((type) => `<span class="detail-chip">${escapeHtml(type)}</span>`).join('')}
          ${badge ? `<span class="detail-chip badge">${escapeHtml(badge)}</span>` : ''}
          ${academy.is_verified ? `<span class="detail-chip verified">${getIcon('shield-check')} Verified</span>` : ''}
        </div>
        <h1 class="detail-title">${escapeHtml(academy.name)}</h1>
        <p class="detail-location">${getIcon('pin')} ${escapeHtml(academy.city)}, ${escapeHtml(academy.state)}</p>
        <div class="detail-rating-row">
          <span class="detail-rating">
            ${getIcon('star')}
            ${Number(academy.rating_avg).toFixed(1)}
            <span class="rating-count">(${formatCount(academy.rating_count)} reviews)</span>
          </span>
          <span class="pass-pill">${academy.pass_rate_pct}% pass</span>
          <span class="info-icon" title="Synthetic display statistics">${getIcon('info')}</span>
        </div>
        <div class="detail-main">
          <section class="instructors-section" aria-labelledby="instructors-title">
            <h2 id="instructors-title" class="section-title">Instructors</h2>
            ${renderInstructors(academy.instructors)}
          </section>
          <section class="about-section" aria-labelledby="about-title">
            <div class="about-tabs" role="tablist" aria-label="Academy information">
              <button class="about-tab" type="button" role="tab" aria-selected="true">About</button>
            </div>
            <h2 id="about-title" class="section-title" hidden>About</h2>
            <p class="about-text">${escapeHtml(academy.description)}</p>
          </section>
        </div>
        <aside class="detail-sidebar">
          <section class="price-panel" aria-label="Package price range">
            <p class="price-panel-label">Package price range</p>
            <p class="price-panel-value">${formatMYR(academy.price_min_sen)} – ${formatMYR(academy.price_max_sen)}</p>
            <p class="price-panel-note">Monthly slot reservation · no payment in this demo</p>
          </section>
          <section class="availability-section" aria-labelledby="availability-title">
            <h2 id="availability-title" class="section-title">Monthly availability</h2>
            <div id="availability-content"></div>
          </section>
          <div id="booking-form-root"></div>
        </aside>
      </div>
    </article>
  `;

  renderAvailability();
  updateBookingForm = mountBookingForm(
    document.querySelector('#booking-form-root'),
    academy,
    {
      getSelectedMonth: () => selectedMonth,
      refreshAvailability,
    },
  );
}

async function refreshAvailability() {
  availability = await getAvailability(pathId);
  const selectedIsAvailable = availability.some((slot) => (
    slot.month === selectedMonth && slot.capacity > 0 && slot.remaining > 0
  ));
  if (!selectedIsAvailable) {
    selectedMonth = availability.find((slot) => slot.capacity > 0 && slot.remaining > 0)?.month;
  }
  renderAvailability();
  updateBookingForm?.();
}

async function loadAcademy() {
  if (!/^[1-9][0-9]*$/.test(pathId)) {
    renderNotFound();
    return;
  }

  renderSkeleton();
  try {
    [academy, availability] = await Promise.all([
      getAcademy(pathId),
      getAvailability(pathId),
    ]);
    renderDetail();
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
      renderNotFound();
      return;
    }
    renderError();
  }
}

root.addEventListener('click', (event) => {
  const retry = event.target.closest('[data-action="retry"]');
  if (retry) {
    loadAcademy();
    return;
  }

  const monthButton = event.target.closest('[data-month]');
  if (!monthButton || monthButton.disabled) return;
  selectedMonth = monthButton.dataset.month;
  renderAvailability();
  updateBookingForm?.();
});

loadAcademy();
