import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { calculateBalances, suggestPayments } from '../services/balances.js';

// Loads a group's expenses and settlements and works out the balances.
// Also used by the settlements controller to check a payment is not too large.
export async function getGroupBalances(group) {
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: group._id }).lean(),
    Settlement.find({ group: group._id }).lean(),
  ]);

  // The services work with plain strings, not database ids.
  const memberIds = group.members.map((m) => m._id.toString());
  const plainExpenses = expenses.map((e) => ({
    paidBy: e.paidBy.toString(),
    amountPaise: e.amountPaise,
    shares: e.shares.map((s) => ({ member: s.member.toString(), amountPaise: s.amountPaise })),
  }));
  const plainSettlements = settlements.map((s) => ({
    from: s.from.toString(),
    to: s.to.toString(),
    amountPaise: s.amountPaise,
  }));

  const balances = calculateBalances(memberIds, plainExpenses, plainSettlements);
  const totalSpentPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  return { balances, totalSpentPaise };
}

export async function getBalances(req, res) {
  const group = req.group;
  const { balances, totalSpentPaise } = await getGroupBalances(group);

  const nameOf = new Map(group.members.map((m) => [m._id.toString(), m.name]));
  const payments = suggestPayments(balances).map((p) => ({
    from: { _id: p.from, name: nameOf.get(p.from) },
    to: { _id: p.to, name: nameOf.get(p.to) },
    amountPaise: p.amountPaise,
  }));

  res.json({
    totalSpentPaise,
    balances: balances.map((b) => ({ ...b, name: nameOf.get(b.memberId) })),
    payments,
  });
}
