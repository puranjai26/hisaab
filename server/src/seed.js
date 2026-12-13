// Creates a demo login and the worked example from the brief.
// Run with: npm run seed. Safe to run again: it replaces the old demo data.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Group } from './models/Group.js';
import { Expense } from './models/Expense.js';
import { Settlement } from './models/Settlement.js';
import { buildShares } from './services/split.js';

const DEMO_EMAIL = 'demo@hisaab.app';
const DEMO_PASSWORD = 'demo12345';

if (!env.mongodbUri) {
  console.error('MONGODB_URI is missing. Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

await connectDB(env.mongodbUri);

// Remove the previous demo user and everything they own.
const oldUser = await User.findOne({ email: DEMO_EMAIL });
if (oldUser) {
  const oldGroups = await Group.find({ owner: oldUser._id });
  const groupIds = oldGroups.map((g) => g._id);
  await Expense.deleteMany({ group: { $in: groupIds } });
  await Settlement.deleteMany({ group: { $in: groupIds } });
  await Group.deleteMany({ owner: oldUser._id });
  await oldUser.deleteOne();
}

const user = await User.create({
  name: 'Demo User',
  email: DEMO_EMAIL,
  passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
});

const group = await Group.create({
  name: 'Flat 302',
  owner: user._id,
  members: ['Aman', 'Bhavya', 'Chirag', 'Diya'].map((name) => ({ name })),
});

const memberIds = group.members.map((m) => m._id.toString());
const [aman, bhavya, chirag, diya] = memberIds;

const expenses = [
  { description: 'Rent', amountPaise: 1200000, category: 'Rent', date: '2026-12-01', paidBy: aman, splitType: 'equal', participants: [aman, bhavya, chirag, diya] },
  { description: 'Groceries', amountPaise: 100000, category: 'Groceries', date: '2026-12-04', paidBy: bhavya, splitType: 'equal', participants: [aman, bhavya, chirag] },
  { description: 'Dinner', amountPaise: 90000, category: 'Food', date: '2026-12-07', paidBy: chirag, splitType: 'exact', shares: [{ member: chirag, amountPaise: 20000 }, { member: diya, amountPaise: 70000 }] },
];

for (const expense of expenses) {
  await Expense.create({
    group: group._id,
    description: expense.description,
    amountPaise: expense.amountPaise,
    category: expense.category,
    date: new Date(`${expense.date}T00:00:00Z`),
    paidBy: expense.paidBy,
    splitType: expense.splitType,
    shares: buildShares(expense, memberIds),
  });
}

console.log(`Seeded "${group.name}" with ${expenses.length} expenses.`);
console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
await mongoose.disconnect();
