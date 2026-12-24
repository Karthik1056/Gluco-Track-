export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', shortLabel: 'Morning', article: 'a', color: '#0284c7' },
  { key: 'after_breakfast', label: 'After breakfast', shortLabel: 'Breakfast', article: 'an', color: '#d97706' },
  { key: 'after_lunch', label: 'After lunch', shortLabel: 'Lunch', article: 'an', color: '#7c3aed' },
  { key: 'after_dinner', label: 'After dinner', shortLabel: 'Dinner', article: 'an', color: '#e11d48' },
];

export const SLOT_MAP = Object.fromEntries(SLOTS.map((s) => [s.key, s]));

export function getSlotLabel(slotKey) {
  return SLOT_MAP[slotKey]?.label ?? slotKey;
}

export function getGlucoseStatus(value) {
  if (value === null || value === undefined) return { label: '—', variant: 'secondary' };
  if (value < 70) return { label: 'Low', variant: 'destructive' };
  if (value > 180) return { label: 'High', variant: 'warning' };
  return { label: 'In range', variant: 'success' };
}
