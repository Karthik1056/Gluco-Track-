import { z } from 'zod';
import { parseIsoDate, parseMonth } from '../../utils/dateUtils.js';

export const assignPatientSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Patient email is required.' })
      .trim()
      .toLowerCase()
      .email('Please enter a valid patient email address.'),
  }),
};

export const patientIdParamSchema = {
  params: z.object({
    patientId: z.coerce.number().int().positive('Patient ID must be a positive integer.'),
  }),
};

export const patientReportsSchema = {
  params: patientIdParamSchema.params,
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

export const patientTrendSchema = {
  params: patientIdParamSchema.params,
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
