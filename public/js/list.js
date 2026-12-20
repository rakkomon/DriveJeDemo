import { listAcademies } from './api.js';
import { escapeHtml, formatBadgeTag, formatCount, formatMYR } from './format.js';
import { getIcon } from './icons.js';

const categories = [
  { id: 'all', label: 'All', icon: 'list' },
  { id: 'PDL', label: 'PDL', icon: 'car' },
  { id: 'CDL', label: 'CDL', icon: 'van' },
  { id: 'Moto', label: 'Moto', icon: 'motorcycle' },
  { id: 'top-rated', label: 'Top rated', icon: 'star' },
  { id: 'new', label: 'New', icon: 'sparkle' },
];

const state = {
  category: 'all',
  q: '',
  city: '',
};

const root = document.querySelector('#root');
if (!root) throw new Error('Missing academy list root');

root.innerHTML = `
  <section class="list-shell" aria-label="Driving academies">
    <div class="list-top">
      <div class="list-hero-copy">
        <p class="hero-eyebrow">MONTHLY SLOT BOOKING</p>
        <h1>Find your next driving school.</h1>
        <p>Compare synthetic academies, check real-time monthly capacity, and reserve a slot in a few steps.</p>
      </div>
      <div class="segment-row">
        <div class="segment-control" aria-label="View mode">
          <button class="segment-button active" type="button" aria-pressed="true">List</button>
          <button class="segment-button" type="button" disabled aria-disabled="true" title="Map view is coming soon">
            <span>Map</span><small>Coming soon</small>
          </button>
        </div>
        <button id="search-toggle" class="icon-button search-toggle" type="button" aria-label="Open search" aria-expanded="false">
          ${getIcon('search')}
        </button>
      </div>
      <div id="search-panel" class="search-panel" hidden>
        <input id="search-input" class="search-input" type="search" maxlength="100" autocomplete="off" placeholder="Search name or city" aria-label="Search academies by name or city">
      </div>
      <div class="location-row">
        ${getIcon('pin')}
        <select id="city-select" class="city-select" aria-label="Filter by city">
          <option value="">All cities</option>
        </select>
        <span class="location-chevron">${getIcon('chevron')}</span>
      </div>
      <aside class="hero-note">
        <strong>Reserve without the guesswork.</strong>
        <span>Live monthly capacity · no payment in this demo</span>
      </aside>
      <div class="road-band" aria-hidden="true"><span class="road-car">${getIcon('car')}</span></div>
    </div>
    <nav id="category-rail" class="category-rail" aria-label="Academy categories">
      ${categories.map((category) => `
        <button class="rail-button${category.id === 'all' ? ' active' : ''}" type="button" data-category="${category.id}" aria-pressed="${category.id === 'all'}">
          <span class="rail-tile">${getIcon(category.icon)}</span>
          <span>${category.label}</span>
        </button>
      `).join('')}
    </nav>
    <div class="content-header">
      <h2>All Schools</h2>
      <span id="result-count" class="result-count">(…)</span>
    </div>
    <div id="academy-list" class="card-column" aria-live="polite"></div>
  </section>
`;

const listElement = document.querySelector('#academy-list');
const countElement = document.querySelector('#result-count');
const railElement = document.querySelector('#category-rail');
const searchToggle = document.querySelector('#search-toggle');
const searchPanel = document.querySelector('#search-panel');
const searchInput = document.querySelector('#search-input');
const citySelect = document.querySelector('#city-select');

let latestRequest = 0;
let searchTimer;
let citiesLoaded = false;

function renderSkeletons() {
  listElement.setAttribute('aria-busy', 'true');
  listElement.innerHTML = Array.from({ length: 3 }, () => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton-block skeleton-image"></div>
      <div class="skeleton-block skeleton-line"></div>
      <div class="skeleton-block skeleton-line short"></div>
    </div>
  `).join('');
}

function renderState(icon, title, message, retry = false) {
  listElement.setAttribute('aria-busy', 'false');
  listElement.innerHTML = `
    <div role="status">
      <div class="state-card">
        ${getIcon(icon)}
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(message)}</p>
        ${retry ? '<button class="primary-button" type="button" data-action="retry">Try again</button>' : ''}
      </div>
    </div>
  `;
}

function renderCities(academies) {
  if (citiesLoaded) return;
  citiesLoaded = true;

  const cities = [...new Set(academies.map((academy) => academy.city))]
    .sort((a, b) => a.localeCompare(b));

  citySelect.innerHTML = `
    <option value="">All cities</option>
    ${cities.map((city) => `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`).join('')}
  `;
}

function renderCards(academies) {
  listElement.setAttribute('aria-busy', 'false');
  listElement.innerHTML = academies.map((academy) => {
    const badge = formatBadgeTag(academy.badge_tag);
    const academyUrl = `/academy/${encodeURIComponent(academy.id)}`;

    return `
      <a class="academy-card" href="${academyUrl}" aria-label="View ${escapeHtml(academy.name)}">
        <div class="card-image-wrap">
          <img class="card-image" src="${escapeHtml(academy.hero_image)}" alt="" width="640" height="360" loading="lazy">
          ${badge ? `<span class="image-pill badge-pill">${escapeHtml(badge)}</span>` : ''}
          ${academy.is_verified ? `<span class="image-pill verified-pill">${getIcon('shield-check')} Verified</span>` : ''}
        </div>
        <div class="card-body">
          <div class="card-name-row">
            <h2 class="card-name">${escapeHtml(academy.name)}</h2>
            <span class="card-rating">
              ${getIcon('star')}
              ${Number(academy.rating_avg).toFixed(1)}
              <span class="rating-count">(${formatCount(academy.rating_count)})</span>
            </span>
          </div>
          <p class="card-location">${getIcon('pin')} ${escapeHtml(academy.city)}, ${escapeHtml(academy.state)}</p>
          <p class="card-price">
            ${formatMYR(academy.price_min_sen)} – ${formatMYR(academy.price_max_sen)}
            <span class="package-label">/ package</span>
          </p>
        </div>
        <div class="stat-strip">
          <div class="stat-item">
            <strong class="stat-value">~${academy.days_to_first_lesson}d</strong>
            <span class="stat-label">to lesson</span>
          </div>
          <div class="stat-item">
            <strong class="stat-value">${academy.years_operating} yrs</strong>
            <span class="stat-label">operating</span>
          </div>
          <div class="stat-item">
            <strong class="stat-value">${formatCount(academy.students_trained)}</strong>
            <span class="stat-label">trained</span>
          </div>
        </div>
      </a>
    `;
  }).join('');
}

async function loadAcademies() {
  const requestId = ++latestRequest;
  countElement.textContent = '(…)';
  renderSkeletons();

  const filters = {
    sort: state.category === 'new' ? 'newest' : 'rating',
    limit: 20,
    offset: 0,
  };

  if (['PDL', 'CDL', 'Moto'].includes(state.category)) {
    filters.license_type = state.category;
  }
  if (state.q) filters.q = state.q;
  if (state.city) filters.city = state.city;

  try {
    const response = await listAcademies(filters);
    if (requestId !== latestRequest) return;

    countElement.textContent = `(${response.total})`;
    renderCities(response.data);

    if (response.data.length === 0) {
      renderState('search', 'No schools found', 'Try changing your search or filters.');
      return;
    }

    renderCards(response.data);
  } catch {
    if (requestId !== latestRequest) return;
    countElement.textContent = '(0)';
    renderState('info', 'Unable to load schools', 'Check the local server and try again.', true);
  }
}

railElement.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;

  state.category = button.dataset.category;
  for (const item of railElement.querySelectorAll('[data-category]')) {
    const active = item.dataset.category === state.category;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  }
  loadAcademies();
});

searchToggle.addEventListener('click', () => {
  const opening = searchPanel.hidden;
  searchPanel.hidden = !opening;
  searchToggle.setAttribute('aria-expanded', String(opening));
  searchToggle.setAttribute('aria-label', opening ? 'Close search' : 'Open search');
  if (opening) searchInput.focus();
});

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.q = searchInput.value.trim();
    loadAcademies();
  }, 250);
});

searchInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  searchInput.value = '';
  state.q = '';
  searchPanel.hidden = true;
  searchToggle.setAttribute('aria-expanded', 'false');
  searchToggle.setAttribute('aria-label', 'Open search');
  loadAcademies();
});

citySelect.addEventListener('change', () => {
  state.city = citySelect.value;
  loadAcademies();
});

listElement.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="retry"]')) loadAcademies();
});

loadAcademies();
