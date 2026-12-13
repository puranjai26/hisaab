import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateBalances, suggestPayments } from '../src/services/balances.js';
import { splitEqual } from '../src/services/split.js';

const members = ['aman', 'bhavya', 'chirag', 'diya'];

// The worked example from the brief.
const expenses = [
  { paidBy: 'aman', amountPaise: 1200000, shares: splitEqual(1200000, members) },
  { paidBy: 'bhavya', amountPaise: 100000, shares: splitEqual(100000, ['aman', 'bhavya', 'chirag']) },
  {
    paidBy: 'chirag',
    amountPaise: 90000,
    shares: [
      { member: 'chirag', amountPaise: 20000 },
      { member: 'diya', amountPaise: 70000 },
    ],
  },
];

test('worked example: balances', () => {
  assert.deepEqual(calculateBalances(members, expenses, []), [
    { memberId: 'aman', balancePaise: 866666 },
    { memberId: 'bhavya', balancePaise: -233333 },
    { memberId: 'chirag', balancePaise: -263333 },
    { memberId: 'diya', balancePaise: -370000 },
  ]);
});

test('worked example: suggested payments in order', () => {
  const balances = calculateBalances(members, expenses, []);
  assert.deepEqual(suggestPayments(balances), [
    { from: 'diya', to: 'aman', amountPaise: 370000 },
    { from: 'chirag', to: 'aman', amountPaise: 263333 },
    { from: 'bhavya', to: 'aman', amountPaise: 233333 },
  ]);
});

test('worked example: after Diya pays Aman', () => {
  const settlements = [{ from: 'diya', to: 'aman', amountPaise: 370000 }];
  const balances = calculateBalances(members, expenses, settlements);
  assert.deepEqual(balances, [
    { memberId: 'aman', balancePaise: 496666 },
    { memberId: 'bhavya', balancePaise: -233333 },
    { memberId: 'chirag', balancePaise: -263333 },
    { memberId: 'diya', balancePaise: 0 },
  ]);
  assert.equal(suggestPayments(balances).length, 2);
});

test('empty group: no balances and no payments', () => {
  assert.deepEqual(calculateBalances([], [], []), []);
  assert.deepEqual(suggestPayments([]), []);
});

test('group with no expenses: everyone at 0', () => {
  const balances = calculateBalances(members, [], []);
  assert.ok(balances.every((b) => b.balancePaise === 0));
  assert.deepEqual(suggestPayments(balances), []);
});

test('everyone already settled: no payments', () => {
  const settlements = [
    { from: 'diya', to: 'aman', amountPaise: 370000 },
    { from: 'chirag', to: 'aman', amountPaise: 263333 },
    { from: 'bhavya', to: 'aman', amountPaise: 233333 },
  ];
  const balances = calculateBalances(members, expenses, settlements);
  assert.ok(balances.every((b) => b.balancePaise === 0));
  assert.deepEqual(suggestPayments(balances), []);
});

test('ties are broken by group order', () => {
  const balances = [
    { memberId: 'a', balancePaise: 100 },
    { memberId: 'b', balancePaise: 100 },
    { memberId: 'c', balancePaise: -100 },
    { memberId: 'd', balancePaise: -100 },
  ];
  assert.deepEqual(suggestPayments(balances), [
    { from: 'c', to: 'a', amountPaise: 100 },
    { from: 'd', to: 'b', amountPaise: 100 },
  ]);
});

test('known limit: greedy is not always the fewest payments', () => {
  // +6, +4, -4, -3, -3: greedy gives 4 payments, but 3 are enough.
  const balances = [
    { memberId: 'a', balancePaise: 6 },
    { memberId: 'b', balancePaise: 4 },
    { memberId: 'c', balancePaise: -4 },
    { memberId: 'd', balancePaise: -3 },
    { memberId: 'e', balancePaise: -3 },
  ];
  assert.equal(suggestPayments(balances).length, 4);
});

test('suggestPayments does not change its input', () => {
  const balances = calculateBalances(members, expenses, []);
  const copy = structuredClone(balances);
  suggestPayments(balances);
  assert.deepEqual(balances, copy);
});

test('suggestPayments refuses balances that do not add up to 0', () => {
  assert.throws(() => suggestPayments([{ memberId: 'a', balancePaise: 5 }]), /add up to 0/);
});

test('calculateBalances refuses an unknown member', () => {
  const bad = [{ paidBy: 'stranger', amountPaise: 100, shares: [{ member: 'aman', amountPaise: 100 }] }];
  assert.throws(() => calculateBalances(members, bad, []), /Unknown member/);
});

// Small seeded random generator, so a failure can be repeated.
function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

test('200 random groups: balances add up to 0 and payments clear every debt', () => {
  const random = makeRandom(42);
  const randomInt = (min, max) => min + Math.floor(random() * (max - min + 1));

  for (let round = 0; round < 200; round++) {
    const ids = Array.from({ length: randomInt(1, 20) }, (_, i) => `m${i}`);

    const groupExpenses = [];
    for (let e = 0; e < randomInt(0, 30); e++) {
      const amountPaise = randomInt(1, 100000000);
      const sharers = ids.filter(() => random() < 0.6);
      if (sharers.length === 0) sharers.push(ids[0]);
      groupExpenses.push({
        paidBy: ids[randomInt(0, ids.length - 1)],
        amountPaise,
        shares: splitEqual(amountPaise, sharers),
      });
    }

    const balances = calculateBalances(ids, groupExpenses, []);
    assert.equal(balances.reduce((s, b) => s + b.balancePaise, 0), 0);

    const payments = suggestPayments(balances);
    assert.ok(payments.length <= Math.max(ids.length - 1, 0), 'at most n - 1 payments');
    for (const p of payments) {
      assert.ok(Number.isInteger(p.amountPaise) && p.amountPaise > 0);
      assert.notEqual(p.from, p.to);
    }

    // Recording every suggested payment must bring everyone to 0.
    const after = calculateBalances(ids, groupExpenses, payments);
    assert.ok(after.every((b) => b.balancePaise === 0), `round ${round} left someone unsettled`);
  }
});
