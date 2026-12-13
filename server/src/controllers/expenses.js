import { Expense } from '../models/Expense.js';
import { buildShares } from '../services/split.js';
import { ApiError } from '../utils/ApiError.js';

export async function listExpenses(req, res) {
  const expenses = await Expense.find({ group: req.group._id }).sort({ date: -1, createdAt: -1 });
  res.json({ expenses });
}

export async function createExpense(req, res) {
  const body = req.body;
  const memberIds = req.group.members.map((m) => m._id.toString());

  // The server works out the shares itself and never trusts the browser's numbers.
  const shares = buildShares(body, memberIds);

  const expense = await Expense.create({
    group: req.group._id,
    description: body.description,
    amountPaise: body.amountPaise,
    category: body.category,
    date: body.date,
    paidBy: body.paidBy,
    splitType: body.splitType,
    shares,
  });
  res.status(201).json({ expense });
}

export async function deleteExpense(req, res) {
  // Matching on the group too means an expense from another group cannot be deleted.
  const expense = await Expense.findOneAndDelete({ _id: req.params.expenseId, group: req.group._id });
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }
  res.status(204).end();
}
