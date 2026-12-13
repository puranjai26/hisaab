import { Group, MAX_MEMBERS } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { ApiError } from '../utils/ApiError.js';

export async function listGroups(req, res) {
  const groups = await Group.find({ owner: req.userId }).sort({ createdAt: -1 });
  res.json({ groups });
}

export async function createGroup(req, res) {
  const { name, members } = req.body;
  const group = await Group.create({
    name,
    owner: req.userId,
    members: members.map((memberName) => ({ name: memberName })),
  });
  res.status(201).json({ group });
}

export async function getGroup(req, res) {
  res.json({ group: req.group });
}

// Deletes the group's expenses and settlements, then the group.
// Not one transaction: see "Known limitations" in the README.
export async function deleteGroup(req, res) {
  const groupId = req.group._id;
  await Expense.deleteMany({ group: groupId });
  await Settlement.deleteMany({ group: groupId });
  await req.group.deleteOne();
  res.status(204).end();
}

export async function addMember(req, res) {
  const group = req.group;
  const name = req.body.name;

  if (group.members.length >= MAX_MEMBERS) {
    throw new ApiError(409, `A group can have at most ${MAX_MEMBERS} members`);
  }
  const taken = group.members.some((m) => m.name.toLowerCase() === name.toLowerCase());
  if (taken) {
    throw new ApiError(409, `${name} is already in this group`, { name: 'This name is already in the group' });
  }

  group.members.push({ name });
  await group.save();
  res.status(201).json({ group });
}

export async function removeMember(req, res) {
  const group = req.group;
  const member = group.members.id(req.params.memberId);
  if (!member) {
    throw new ApiError(404, 'Member not found');
  }
  if (group.members.length === 1) {
    throw new ApiError(409, 'A group needs at least one member');
  }

  const memberId = member._id;
  const [usedInExpense, usedInSettlement] = await Promise.all([
    Expense.exists({ group: group._id, $or: [{ paidBy: memberId }, { 'shares.member': memberId }] }),
    Settlement.exists({ group: group._id, $or: [{ from: memberId }, { to: memberId }] }),
  ]);
  if (usedInExpense || usedInSettlement) {
    throw new ApiError(409, `${member.name} has expenses or payments, so they cannot be removed`);
  }

  group.members.pull(memberId);
  await group.save();
  res.json({ group });
}
