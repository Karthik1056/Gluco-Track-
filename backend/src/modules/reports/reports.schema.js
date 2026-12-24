import { z } from 'zod';
import { parseIsoDate, parseMonth } from '../../utils/dateUtils.js';

export const reportsQuerySchema = {
  query: z.object({
    date: z
      .string()
      .trim()
      .refine((val) => parseIsoDate(val) !== null, {
        message: 'Please select a valid date (YYYY-MM-DD).',
      })
      .optional(),
  }),
};

export const trendQuerySchema = {
  query: z.object({
    month: z
      .string()
      .trim()
      .refine((val) => parseMonth(val) !== null, {
        message: 'Please select a valid month (YYYY-MM).',
      })
      .optional(),
  }),
};
