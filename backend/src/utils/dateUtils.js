export function parseIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function parseMonth(monthStr) {
  if (typeof monthStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;

  return { year, month };
}

export function formatIsoDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getDaysInMonth(year, month) {
  // month is 1-12; day 0 of next month gives last day of `month`
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(dateStr, deltaDays) {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) {
    throw new Error(`Invalid ISO date: ${dateStr}`);
  }
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  return formatIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getTodayInTimezone(timeZone = 'Asia/Kolkata') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function getReportRanges(selectedDate) {
  const parsed = parseIsoDate(selectedDate);
  if (!parsed) {
    throw new Error(`Invalid selected date: ${selectedDate}`);
  }

  const { year, month } = parsed;
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthLastDay = getDaysInMonth(prevYear, prevMonth);

  return {
    daily: {
      startDate: selectedDate,
      endDate: selectedDate,
    },
    monthToDate: {
      startDate: formatIsoDate(year, month, 1),
      endDate: selectedDate,
    },
    monthly: {
      startDate: formatIsoDate(prevYear, prevMonth, 1),
      endDate: formatIsoDate(prevYear, prevMonth, prevMonthLastDay),
    },
  };
}

export function getMonthRange(monthStr) {
  const parsed = parseMonth(monthStr);
  if (!parsed) {
    throw new Error(`Invalid month: ${monthStr}`);
  }
  const lastDay = getDaysInMonth(parsed.year, parsed.month);
  return {
    month: `${String(parsed.year).padStart(4, '0')}-${String(parsed.month).padStart(2, '0')}`,
    startDate: formatIsoDate(parsed.year, parsed.month, 1),
    endDate: formatIsoDate(parsed.year, parsed.month, lastDay),
  };
}
