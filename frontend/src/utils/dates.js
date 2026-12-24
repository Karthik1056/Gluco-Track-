export function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalMonth() {
  return getLocalToday().slice(0, 7);
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const month = Number(match[2]);
  const day = Number(match[3]);
  return `${day} ${MONTH_NAMES[month - 1]}`;
}

export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return '';
  if (startDate === endDate) return formatDisplayDate(startDate);
  const startYear = startDate.slice(0, 4);
  const endYear = endDate.slice(0, 4);
  if (startYear === endYear) {
    return `${formatShortDate(startDate)} – ${formatShortDate(endDate)} ${endYear}`;
  }
  return `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
}

export function formatMonthLabel(monthStr) {
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr || '');
  if (!match) return monthStr;
  return `${MONTH_NAMES[Number(match[2]) - 1]} ${match[1]}`;
}

export function shiftMonth(monthStr, delta) {
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr || '');
  if (!match) return getCurrentLocalMonth();
  let year = Number(match[1]);
  let month = Number(match[2]) + delta;
  while (month < 1) {
    month += 12;
    year -= 1;
  }
  while (month > 12) {
    month -= 12;
    year += 1;
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}
