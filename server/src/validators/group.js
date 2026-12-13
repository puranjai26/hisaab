import { z } from 'zod';
import { MAX_MEMBERS } from '../models/Group.js';

const memberName = z
  .string({ error: 'Enter a name' })
  .trim()
  .min(1, 'Enter a name')
  .max(40, 'Name is too long');

export const createGroupSchema = z.object({
  name: z.string({ error: 'Enter a group name' }).trim().min(1, 'Enter a group name').max(60, 'Name is too long'),
  members: z
    .array(memberName, { error: 'Add at least one member' })
    .min(1, 'Add at least one member')
    .max(MAX_MEMBERS, `A group can have at most ${MAX_MEMBERS} members`)
    .refine(
      (names) => new Set(names.map((n) => n.toLowerCase())).size === names.length,
      'Member names must be different',
    ),
});

export const addMemberSchema = z.object({
  name: memberName,
});
