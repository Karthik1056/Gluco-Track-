import { describe, expect, it } from 'vitest';
import {
  parseIsoDate,
  parseMonth,
  getDaysInMonth,
  getReportRanges,
  getMonthRange,
  addDays,
} from '../src/utils/dateUtils.js';

describe('dateUtils', () => {
  it('computes standard mid-month report ranges (15 Oct 2026)', () => {
    expect(getReportRanges('2026-10-15')).toEqual({
      daily: { startDate: '2026-10-15', endDate: '2026-10-15' },
      monthToDate: { startDate: '2026-10-01', endDate: '2026-10-15' },
      monthly: { startDate: '2026-09-01', endDate: '2026-09-30' },
    });
  });

  it('handles January year rollover cleanly', () => {
    expect(getReportRanges('2026-01-15')).toEqual({
      daily: { startDate: '2026-01-15', endDate: '2026-01-15' },
      monthToDate: { startDate: '2026-01-01', endDate: '2026-01-15' },
      monthly: { startDate: '2025-12-01', endDate: '2025-12-31' },
    });
  });

  it('handles leap-year February and 31st day without rollover bug', () => {
    expect(getReportRanges('2024-03-31')).toEqual({
      daily: { startDate: '2024-03-31', endDate: '2024-03-31' },
      monthToDate: { startDate: '2024-03-01', endDate: '2024-03-31' },
      monthly: { startDate: '2024-02-01', endDate: '2024-02-29' },
    });
  });

  it('handles non-leap-year February', () => {
    expect(getReportRanges('2026-03-10').monthly).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
  });

  it('handles 1st of month where MTD equals daily', () => {
    expect(getReportRanges('2026-10-01').monthToDate).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-01',
    });
  });

  it('rejects impossible calendar dates and malformed strings', () => {
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('15-10-2026')).toBeNull();
    expect(parseMonth('2026-13')).toBeNull();
    expect(parseMonth('2026-09')).toEqual({ year: 2026, month: 9 });
  });

  it('computes month bounds and day arithmetic accurately', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getMonthRange('2026-04')).toEqual({
      month: '2026-04',
      startDate: '2026-04-01',
      endDate: '2026-04-30',
    });
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
