import { getLocalToday } from '@/utils/dates';

export function validateReadingForm({ date, slot, value }) {
  const errors = {};

  if (!date) {
    errors.date = 'Please select a date.';
  } else if (date > getLocalToday()) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot) {
    errors.slot = 'Please select a time slot.';
  }

  const raw = value === null || value === undefined ? '' : String(value).trim();
  if (raw === '') {
    errors.value = 'Please enter a glucose value.';
  } else if (!/^-?\d+$/.test(raw)) {
    errors.value = 'Value must be between 40 and 600 mg/dl.';
  } else {
    const num = Number(raw);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
}
