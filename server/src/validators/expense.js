import { z } from 'zod';
import { CATEGORIES } from '../models/Expense.js';
import { MAX_MEMBERS } from '../models/Group.js';
import { objectId, amountPaise, dateOnly } from './common.js';

const commonFields = {
  description: z
    .string({ error: 'Enter a description' })
    .trim()
    .min(1, 'Enter a description')
    .max(100, 'Description is too long'),
  amountPaise,
  category: z.enum(CATEGORIES, { error: 'Choose a category' }),
  date: dateOnly,
  paidBy: objectId,
};

const equalSplit = z.object({
  ...commonFields,
  splitType: z.literal('equal'),
  participants: z
    .array(objectId, { error: 'Choose who shared this' })
    .min(1, 'Choose at least one person')
    .max(MAX_MEMBERS),
});

const exactSplit = z.object({
  ...commonFields,
  splitType: z.literal('exact'),
  shares: z
    .array(
      z.object({
        member: objectId,
        amountPaise: z.number({ error: 'Enter an amount' }).int('At most 2 decimal places').min(0, 'Cannot be negative'),
      }),
      { error: 'Enter the shares' },
    )
    .min(1, 'Add at least one share')
    .max(MAX_MEMBERS),
});

// splitType decides which of the two shapes is expected.
export const expenseSchema = z.discriminatedUnion('splitType', [equalSplit, exactSplit], {
  error: 'Choose how to split',
});
