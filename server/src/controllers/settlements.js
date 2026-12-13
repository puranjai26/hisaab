import { Settlement } from '../models/Settlement.js';
import { formatRupees } from '../services/split.js';
import { ApiError } from '../utils/ApiError.js';
import { getGroupBalances } from './balances.js';

export async function listSettlements(req, res) {
  const settlements = await Settlement.find({ group: req.group._id }).sort({ date: -1, createdAt: -1 });
  res.json({ settlements });
}

export async function createSettlement(req, res) {
  const { from, to, amountPaise, date } = req.body;
  const group = req.group;

  const fromMember = group.members.id(from);
  const toMember = group.members.id(to);
  if (!fromMember || !toMember) {
    throw new ApiError(400, 'Both people must be members of this group');
  }

  // The payment cannot be more than the payer owes, or more than the receiver is owed.
  const { balances } = await getGroupBalances(group);
  const balanceOf = (id) => balances.find((b) => b.memberId === id).balancePaise;
  const payerOwes = Math.max(-balanceOf(from), 0);
  const receiverIsOwed = Math.max(balanceOf(to), 0);
  const largestAllowed = Math.min(payerOwes, receiverIsOwed);

  if (amountPaise > largestAllowed) {
    const message =
      largestAllowed === 0
        ? `${fromMember.name} does not owe ${toMember.name} anything right now`
        : `This is more than what is owed. The most ${fromMember.name} can pay ${toMember.name} is ${formatRupees(largestAllowed)}`;
    throw new ApiError(409, message, { amountPaise: message });
  }

  const settlement = await Settlement.create({ group: group._id, from, to, amountPaise, date });
  res.status(201).json({ settlement });
}

export async function deleteSettlement(req, res) {
  const settlement = await Settlement.findOneAndDelete({ _id: req.params.settlementId, group: req.group._id });
  if (!settlement) {
    throw new ApiError(404, 'Payment not found');
  }
  res.status(204).end();
}
