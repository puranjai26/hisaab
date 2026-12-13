// Pure logic: no Express, no Mongoose. All ids are strings.

// balance = total paid for expenses
//         - total of own shares
//         + settlements sent
//         - settlements received
// Positive: gets money back. Negative: owes money.
// => [{ memberId, balancePaise }] in group order. Adds up to 0.
export function calculateBalances(memberIds, expenses, settlements) {
  const balances = new Map(memberIds.map((id) => [id, 0]));

  function add(memberId, paise) {
    if (!balances.has(memberId)) {
      throw new Error(`Unknown member ${memberId} in group data`);
    }
    balances.set(memberId, balances.get(memberId) + paise);
  }

  for (const expense of expenses) {
    add(expense.paidBy, expense.amountPaise);
    for (const share of expense.shares) {
      add(share.member, -share.amountPaise);
    }
  }

  for (const settlement of settlements) {
    add(settlement.from, settlement.amountPaise);
    add(settlement.to, -settlement.amountPaise);
  }

  return memberIds.map((memberId) => ({ memberId, balancePaise: balances.get(memberId) }));
}

// Greedy settle up. The person who owes the most pays the person owed the most,
// the smaller of the two amounts. Repeat until everyone is at 0.
// On a tie, the member earlier in group order is picked.
// => [{ from, to, amountPaise }]. Does not change the array it receives.
export function suggestPayments(balances) {
  const total = balances.reduce((sum, b) => sum + b.balancePaise, 0);
  if (total !== 0) {
    throw new Error(`Balances must add up to 0, but they add up to ${total}`);
  }

  const left = balances.map((b) => ({ memberId: b.memberId, balancePaise: b.balancePaise }));
  const payments = [];

  while (true) {
    let creditor = left[0];
    let debtor = left[0];
    for (const person of left) {
      // Strict > and < keep the first person on a tie.
      if (person.balancePaise > creditor.balancePaise) creditor = person;
      if (person.balancePaise < debtor.balancePaise) debtor = person;
    }

    if (creditor === undefined || creditor.balancePaise === 0) break;

    const pay = Math.min(creditor.balancePaise, -debtor.balancePaise);
    payments.push({ from: debtor.memberId, to: creditor.memberId, amountPaise: pay });
    creditor.balancePaise -= pay;
    debtor.balancePaise += pay;
  }

  return payments;
}
