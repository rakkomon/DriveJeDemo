export const APP_TIME_ZONE = 'Asia/Kuala_Lumpur';
export const ROLLING_MONTH_COUNT = 6;

const monthPattern = /^(\d{4})-(\d{2})$/;

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
});

export function isValidMonth(value: string): boolean {
  const match = monthPattern.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function getCurrentMonth(now = new Date()): string {
  if (Number.isNaN(now.getTime())) {
    throw new Error('Invalid date');
  }

  const parts = formatter.formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;

  if (!year || !month) {
    throw new Error('Unable to calculate current month');
  }

  return `${year}-${month}`;
}

export function addMonths(value: string, offset: number): string {
  if (!isValidMonth(value) || !Number.isInteger(offset)) {
    throw new Error('Invalid month or offset');
  }

  const match = monthPattern.exec(value);
  if (!match) throw new Error('Invalid month');

  const year = Number(match[1]);
  const month = Number(match[2]);
  const result = new Date(Date.UTC(year, month - 1 + offset, 1));

  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getRollingMonths(now = new Date(), count = ROLLING_MONTH_COUNT): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 120) {
    throw new Error('Month count must be an integer between 1 and 120');
  }

  const currentMonth = getCurrentMonth(now);
  return Array.from({ length: count }, (_, index) => addMonths(currentMonth, index));
}

export function monthToDateString(value: string): string {
  if (!isValidMonth(value)) throw new Error('Invalid month');
  return `${value}-01`;
}
