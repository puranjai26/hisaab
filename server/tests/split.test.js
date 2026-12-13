import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitEqual, checkExactShares, buildShares } from '../src/services/split.js';
import { ApiError } from '../src/utils/ApiError.js';

const sum = (shares) => shares.reduce((total, s) => total + s.amountPaise, 0);

test('equal split with no leftover', () => {
  assert.deepEqual(splitEqual(1200000, ['a', 'b', 'c', 'd']), [
    { member: 'a', amountPaise: 300000 },
    { member: 'b', amountPaise: 300000 },
    { member: 'c', amountPaise: 300000 },
    { member: 'd', amountPaise: 300000 },
  ]);
});

test('leftover paise go one each to the first members', () => {
  assert.deepEqual(splitEqual(100000, ['a', 'b', 'c']), [
    { member: 'a', amountPaise: 33334 },
    { member: 'b', amountPaise: 33333 },
    { member: 'c', amountPaise: 33333 },
  ]);
  // 101 paise among 4: 26 + 25 + 25 + 25
  assert.deepEqual(
    splitEqual(101, ['a', 'b', 'c', 'd']).map((s) => s.amountPaise),
    [26, 25, 25, 25],
  );
  // 2 paise among 3: someone gets 0
  assert.deepEqual(splitEqual(2, ['a', 'b', 'c']).map((s) => s.amountPaise), [1, 1, 0]);
});

test('equal split with nobody selected is rejected', () => {
  assert.throws(() => splitEqual(100, []), (error) => error instanceof ApiError && error.status === 400);
});

test('equal shares always add up to the amount', () => {
  for (let amount = 1; amount <= 2000; amount += 7) {
    for (let people = 1; people <= 20; people++) {
      const ids = Array.from({ length: people }, (_, i) => `m${i}`);
      assert.equal(sum(splitEqual(amount, ids)), amount);
    }
  }
});

test('exact shares that add up are returned unchanged', () => {
  const shares = [
    { member: 'c', amountPaise: 20000 },
    { member: 'd', amountPaise: 70000 },
  ];
  assert.deepEqual(checkExactShares(90000, shares), shares);
});

test('exact shares that do not add up are rejected with a clear message', () => {
  assert.throws(
    () =>
      checkExactShares(90000, [
        { member: 'c', amountPaise: 20000 },
        { member: 'd', amountPaise: 60000 },
      ]),
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.message === 'Shares add up to ₹800.00 but the expense is ₹900.00',
  );
});

test('exact shares with a repeated member are rejected', () => {
  assert.throws(
    () =>
      checkExactShares(200, [
        { member: 'c', amountPaise: 100 },
        { member: 'c', amountPaise: 100 },
      ]),
    (error) => error instanceof ApiError && error.status === 400,
  );
});

test('exact split with no shares is rejected', () => {
  assert.throws(() => checkExactShares(100, []), ApiError);
});

const group = ['aman', 'bhavya', 'chirag', 'diya'];

test('buildShares puts equal participants in group order', () => {
  const shares = buildShares(
    { amountPaise: 100000, paidBy: 'bhavya', splitType: 'equal', participants: ['chirag', 'aman', 'bhavya'] },
    group,
  );
  assert.deepEqual(shares, [
    { member: 'aman', amountPaise: 33334 },
    { member: 'bhavya', amountPaise: 33333 },
    { member: 'chirag', amountPaise: 33333 },
  ]);
});

test('buildShares ignores a repeated participant', () => {
  const shares = buildShares(
    { amountPaise: 100, paidBy: 'aman', splitType: 'equal', participants: ['aman', 'aman', 'diya'] },
    group,
  );
  assert.deepEqual(shares, [
    { member: 'aman', amountPaise: 50 },
    { member: 'diya', amountPaise: 50 },
  ]);
});

test('buildShares puts exact shares in group order', () => {
  const shares = buildShares(
    {
      amountPaise: 90000,
      paidBy: 'chirag',
      splitType: 'exact',
      shares: [
        { member: 'diya', amountPaise: 70000 },
        { member: 'chirag', amountPaise: 20000 },
      ],
    },
    group,
  );
  assert.deepEqual(shares, [
    { member: 'chirag', amountPaise: 20000 },
    { member: 'diya', amountPaise: 70000 },
  ]);
});

test('buildShares rejects a payer from outside the group', () => {
  assert.throws(
    () => buildShares({ amountPaise: 100, paidBy: 'stranger', splitType: 'equal', participants: ['aman'] }, group),
    (error) => error instanceof ApiError && error.status === 400 && 'paidBy' in error.fields,
  );
});

test('buildShares rejects a participant from outside the group', () => {
  assert.throws(
    () => buildShares({ amountPaise: 100, paidBy: 'aman', splitType: 'equal', participants: ['stranger'] }, group),
    (error) => error instanceof ApiError && error.status === 400,
  );
  assert.throws(
    () =>
      buildShares(
        { amountPaise: 100, paidBy: 'aman', splitType: 'exact', shares: [{ member: 'stranger', amountPaise: 100 }] },
        group,
      ),
    (error) => error instanceof ApiError && error.status === 400,
  );
});
