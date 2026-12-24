import { z } from 'zod';
import { env } from '../../config/env.js';
import { parseIsoDate, getTodayInTimezone } from '../../utils/dateUtils.js';
import { SLOT_KEYS } from '../../utils/slots.js';

const REQUIRED_VALUE_MSG = 'Please enter a glucose value.';
const RANGE_VALUE_MSG = 'Value must be between 40 and 600 mg/dl.';
const FUTURE_DATE_MSG = 'Date cannot be in the future.';

const glucoseValueSchema = z.any().superRefine((raw, ctx) => {
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: REQUIRED_VALUE_MSG });
    return;
  }

  if (typeof raw === 'boolean') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: RANGE_VALUE_MSG });
    return;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: RANGE_VALUE_MSG });
      return;
    }
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: RANGE_VALUE_MSG });
    }
    return;
  }

  if (typeof raw !== 'number' || !Number.isFinite(raw) || !Number.isInteger(raw) || raw < 40 || raw > 600) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: RANGE_VALUE_MSG });
  }
}).transform((raw) => (typeof raw === 'string' ? Number(raw.trim()) : raw));

const readingDateSchema = z
  .string({ required_error: 'Please select a date.' })
  .trim()
  .refine((val) => parseIsoDate(val) !== null, {
    message: 'Please select a valid date (YYYY-MM-DD).',
  })
  .refine((val) => val <= getTodayInTimezone(env.APP_TIMEZONE), {
    message: FUTURE_DATE_MSG,
  });

const optionalDateFilter = z
  .string()
  .trim()
  .refine((val) => parseIsoDate(val) !== null, {
    message: 'Date filter must be a valid YYYY-MM-DD date.',
  })
  .optional();

export const readingIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Reading ID must be a positive integer.'),
});

export const createReadingSchema = {
  body: z.object({
    date: readingDateSchema,
    slot: z.enum(SLOT_KEYS, {
      errorMap: () => ({ message: 'Please select a valid time slot.' }),
    }),
    value: glucoseValueSchema,
  }),
};

export const updateReadingSchema = {
  params: readingIdParamSchema,
  body: z.object({
    date: readingDateSchema,
    slot: z.enum(SLOT_KEYS, {
      errorMap: () => ({ message: 'Please select a valid time slot.' }),
    }),
    value: glucoseValueSchema,
  }),
};

export const getReadingSchema = {
  params: readingIdParamSchema,
};

export const deleteReadingSchema = {
  params: readingIdParamSchema,
};

export const listReadingsSchema = {
  query: z.object({
    date: optionalDateFilter,
    from: optionalDateFilter,
    to: optionalDateFilter,
    slot: z.enum(SLOT_KEYS).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};
