import { z } from 'zod';
import { objectId, amountPaise, dateOnly } from './common.js';

export const settlementSchema = z
  .object({
    from: objectId,
    to: objectId,
    amountPaise,
    date: dateOnly,
  })
  .refine((s) => s.from !== s.to, { message: 'A person cannot pay themselves', path: ['to'] });
