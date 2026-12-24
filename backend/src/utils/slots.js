export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', article: 'a', order: 1 },
  { key: 'after_breakfast', label: 'After breakfast', article: 'an', order: 2 },
  { key: 'after_lunch', label: 'After lunch', article: 'an', order: 3 },
  { key: 'after_dinner', label: 'After dinner', article: 'an', order: 4 },
];

export const SLOT_KEYS = SLOTS.map((s) => s.key);

export const SLOT_MAP = Object.fromEntries(SLOTS.map((s) => [s.key, s]));

export function getSlotLabel(slotKey) {
  return SLOT_MAP[slotKey]?.label ?? slotKey;
}

export function getSlotOrder(slotKey) {
  return SLOT_MAP[slotKey]?.order ?? 99;
}

export function duplicateSlotMessage(slotKey) {
  const slot = SLOT_MAP[slotKey];
  if (!slot) {
    return 'You already have a reading for this slot and date.';
  }
  return `You already have ${slot.article} ${slot.label} reading for this date.`;
}
