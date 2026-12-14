const myrFormatter = new Intl.NumberFormat('en-MY', {
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'Asia/Kuala_Lumpur',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const monthFormatter = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'UTC',
  month: 'short',
  year: 'numeric',
});

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function formatBadgeTag(tag) {
  return {
    popular: 'Popular',
    top_rated: 'Top rated',
    best_price: 'Best price',
  }[tag] ?? '';
}

export function formatMonth(month) {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new TypeError('Invalid month');
  return monthFormatter.format(date);
}

export function normalizeMalaysianPhone(value) {
  const compact = String(value).trim().replace(/[\s()-]/g, '');
  const normalized = compact.startsWith('00')
    ? `+${compact.slice(2)}`
    : compact.startsWith('0')
      ? `+60${compact.slice(1)}`
      : compact;
  return /^\+601[0-9]{8,9}$/.test(normalized) ? normalized : '';
}

export function isValidEmail(value) {
  const email = String(value).trim();
  return email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function formatTransmission(value) {
  return value === 'AUTO' ? 'Automatic' : 'Manual';
}

export function formatMYR(sen) {
  const value = Number(sen);
  if (!Number.isFinite(value)) throw new TypeError('Invalid sen value');
  return `RM ${myrFormatter.format(Math.round(value / 100))}`;
}

export function formatCount(n) {
  const value = Number(n);
  if (!Number.isFinite(value)) throw new TypeError('Invalid count');
  if (Math.abs(value) < 1000) return String(value);
  return `${Number((value / 1000).toFixed(1))}k`;
}

export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new TypeError('Invalid ISO date');
  return dateFormatter.format(date);
}
