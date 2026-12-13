import { ApiError } from '../utils/ApiError.js';

// Pure logic: no Express, no Mongoose. All ids are strings.

// 12345 paise -> "₹123.45", using only whole numbers.
export function formatRupees(paise) {
  const rupees = Math.floor(paise / 100);
  const rest = String(paise % 100).padStart(2, '0');
  return `₹${rupees}.${rest}`;
}

// Divides equally. memberIds must be in group order.
// Leftover paise go one each to the first members.
// splitEqual(100000, ['a', 'b', 'c'])
//   => [{ member: 'a', amountPaise: 33334 }, { member: 'b', amountPaise: 33333 }, { member: 'c', amountPaise: 33333 }]
export function splitEqual(amountPaise, memberIds) {
  if (memberIds.length === 0) {
    throw new ApiError(400, 'Choose at least one person to share this expense', {
      participants: 'Choose at least one person',
    });
  }

  const count = memberIds.length;
  const baseShare = Math.floor(amountPaise / count);
  const leftover = amountPaise - baseShare * count; // always less than count

  return memberIds.map((member, index) => ({
    member,
    amountPaise: index < leftover ? baseShare + 1 : baseShare,
  }));
}

// Returns shares unchanged if they add up to amountPaise and no member repeats.
// Otherwise throws ApiError(400).
export function checkExactShares(amountPaise, shares) {
  if (shares.length === 0) {
    throw new ApiError(400, 'Add at least one share', { shares: 'Add at least one share' });
  }

  const seen = new Set();
  for (const share of shares) {
    if (seen.has(share.member)) {
      throw new ApiError(400, 'Each person can appear only once in the shares', {
        shares: 'Each person can appear only once',
      });
    }
    seen.add(share.member);
  }

  const total = shares.reduce((sum, share) => sum + share.amountPaise, 0);
  if (total !== amountPaise) {
    const message = `Shares add up to ${formatRupees(total)} but the expense is ${formatRupees(amountPaise)}`;
    throw new ApiError(400, message, { shares: message });
  }

  return shares;
}

// Used by the controller. Checks everyone is a group member, puts them in
// group order, then calls one of the functions above.
// expense is the validated request body.
export function buildShares(expense, groupMemberIds) {
  if (!groupMemberIds.includes(expense.paidBy)) {
    throw new ApiError(400, 'The payer must be a member of this group', {
      paidBy: 'Choose a member of this group',
    });
  }

  if (expense.splitType === 'equal') {
    for (const id of expense.participants) {
      if (!groupMemberIds.includes(id)) {
        throw new ApiError(400, 'Everyone sharing the expense must be a member of this group', {
          participants: 'Choose members of this group',
        });
      }
    }
    // Walking the group list keeps group order and drops repeated ids.
    const ordered = groupMemberIds.filter((id) => expense.participants.includes(id));
    return splitEqual(expense.amountPaise, ordered);
  }

  // Exact split
  for (const share of expense.shares) {
    if (!groupMemberIds.includes(share.member)) {
      throw new ApiError(400, 'Everyone sharing the expense must be a member of this group', {
        shares: 'Choose members of this group',
      });
    }
  }
  const checked = checkExactShares(expense.amountPaise, expense.shares);
  return [...checked].sort(
    (a, b) => groupMemberIds.indexOf(a.member) - groupMemberIds.indexOf(b.member),
  );
}
