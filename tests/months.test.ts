import { describe, expect, it } from 'vitest';
import {
  addMonths,
  getCurrentMonth,
  getRollingMonths,
  isValidMonth,
  monthToDateString,
} from '../src/lib/months.js';

describe('rolling months in Asia/Kuala_Lumpur', () => {
  it('returns the current KL month and the following five months', () => {
    const now = new Date('2026-12-14T03:00:00.000Z');
    expect(getRollingMonths(now)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
    ]);
  });

  it('uses the KL month after the UTC month boundary', () => {
    const now = new Date('2027-02-28T16:30:00.000Z');
    expect(getCurrentMonth(now)).toBe('2027-03');
    expect(getRollingMonths(now)).toEqual([
      '2027-03',
      '2027-04',
      '2027-05',
      '2027-06',
      '2027-07',
      '2027-08',
    ]);
  });

  it('uses the previous KL month before the boundary', () => {
    expect(getCurrentMonth(new Date('2027-02-28T15:59:59.000Z'))).toBe('2027-02');
  });

  it('rolls across year boundaries', () => {
    expect(addMonths('2027-11', 3)).toBe('2028-02');
  });

  it('converts valid months to first-day database dates', () => {
    expect(monthToDateString('2028-02')).toBe('2028-02-01');
  });

  it('rejects invalid month values', () => {
    expect(isValidMonth('2027-00')).toBe(false);
    expect(isValidMonth('2027-13')).toBe(false);
    expect(isValidMonth('2027-1')).toBe(false);
    expect(() => addMonths('2027-02-02', 1)).toThrow('Invalid month or offset');
  });

  it('rejects invalid rolling-window sizes', () => {
    expect(() => getRollingMonths(new Date(), 0)).toThrow();
    expect(() => getRollingMonths(new Date(), 1.5)).toThrow();
  });
});
