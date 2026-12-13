import { z } from 'zod';

// Every field must be a string. This blocks query injection such as
// { "email": { "$gt": "" } }, which would otherwise reach the database query.
const email = z
  .string({ error: 'Enter your email' })
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .pipe(z.email('Enter a valid email'));

export const registerSchema = z.object({
  name: z.string({ error: 'Enter your name' }).trim().min(1, 'Enter your name').max(50, 'Name is too long'),
  email,
  // bcrypt ignores anything after 72 bytes, so we stop there.
  password: z
    .string({ error: 'Enter a password' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export const loginSchema = z.object({
  email: z.string({ error: 'Enter your email' }).trim().toLowerCase().min(1, 'Enter your email'),
  password: z.string({ error: 'Enter your password' }).min(1, 'Enter your password'),
});
