import { z } from 'zod';
import { MAX_AMOUNT_PAISE } from '../models/Expense.js';

// Lowercased first, so "65AB…" and "65ab…" are the same member everywhere after validation.
export const objectId = z.string({ error: 'Choose a member' }).toLowerCase().regex(/^[0-9a-f]{24}$/, 'Invalid id');

export const amountPaise = z
  .number({ error: 'Enter an amount' })
  .int('Amount can have at most 2 decimal places')
  .min(1, 'Amount must be more than ₹0')
  .max(MAX_AMOUNT_PAISE, 'Amount cannot be more than ₹10,00,000');

// "2026-12-10" -> Date at midnight UTC. Rejects dates like 2026-02-31.
export const dateOnly = z
  .string({ error: 'Choose a date' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
  .refine((text) => {
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
  }, 'This date does not exist')
  .transform((text) => new Date(`${text}T00:00:00Z`));
