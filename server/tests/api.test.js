import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Set before the app is imported, because env.js reads it on import.
// The tests use a temporary in-memory database, never MONGODB_URI.
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

let mongo;
let app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // Imported here (not at the top) so JWT_SECRET is already set.
  const { createApp } = await import('../src/app.js');
  app = createApp();
  await mongoose.connection.syncIndexes(); // the unique email index must exist
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
});

// ---- helpers ----

async function registerUser(email = 'puranjai@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Puranjai', email, password: 'password123' });
  assert.equal(res.status, 201);
  return res.body.token;
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createFlat(token) {
  const res = await request(app)
    .post('/api/groups')
    .set(auth(token))
    .send({ name: 'Flat 302', members: ['Aman', 'Bhavya', 'Chirag', 'Diya'] });
  assert.equal(res.status, 201);
  const group = res.body.group;
  const id = Object.fromEntries(group.members.map((m) => [m.name, m._id]));
  return { group, id };
}

// Adds the three expenses from the worked example.
async function addWorkedExample(token, group, id) {
  const url = `/api/groups/${group._id}/expenses`;
  const base = { category: 'Other', date: '2026-12-10' };
  const expenses = [
    { ...base, description: 'Rent', category: 'Rent', amountPaise: 1200000, paidBy: id.Aman, splitType: 'equal', participants: [id.Aman, id.Bhavya, id.Chirag, id.Diya] },
    { ...base, description: 'Groceries', category: 'Groceries', amountPaise: 100000, paidBy: id.Bhavya, splitType: 'equal', participants: [id.Aman, id.Bhavya, id.Chirag] },
    { ...base, description: 'Dinner', category: 'Food', amountPaise: 90000, paidBy: id.Chirag, splitType: 'exact', shares: [{ member: id.Chirag, amountPaise: 20000 }, { member: id.Diya, amountPaise: 70000 }] },
  ];
  for (const expense of expenses) {
    const res = await request(app).post(url).set(auth(token)).send(expense);
    assert.equal(res.status, 201, JSON.stringify(res.body));
  }
}

// ---- tests ----

test('health check', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('register, log in and get the current user', async () => {
  const reg = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Puranjai', email: '  Puranjai@Example.com ', password: 'password123' });
  assert.equal(reg.status, 201);
  assert.ok(reg.body.token);
  assert.equal(reg.body.user.email, 'puranjai@example.com');
  assert.equal(reg.body.user.passwordHash, undefined);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'puranjai@example.com', password: 'password123' });
  assert.equal(login.status, 200);

  const me = await request(app).get('/api/auth/me').set(auth(login.body.token));
  assert.equal(me.status, 200);
  assert.equal(me.body.user.name, 'Puranjai');
  assert.equal(me.body.user.passwordHash, undefined);
});

test('registering the same email twice gives 409', async () => {
  await registerUser();
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Other', email: 'puranjai@example.com', password: 'password123' });
  assert.equal(res.status, 409);
});

test('register checks the fields', async () => {
  const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: 'short' });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.error.fields).sort(), ['email', 'name', 'password']);
});

test('wrong password and unknown email give the same message', async () => {
  await registerUser();
  const wrongPassword = await request(app)
    .post('/api/auth/login')
    .send({ email: 'puranjai@example.com', password: 'wrong-password' });
  const wrongEmail = await request(app)
    .post('/api/auth/login')
    .send({ email: 'nobody@example.com', password: 'password123' });
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongEmail.status, 401);
  assert.equal(wrongPassword.body.error.message, wrongEmail.body.error.message);
});

test('an object sent as email is rejected', async () => {
  await registerUser();
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: { $gt: '' }, password: 'password123' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error.fields.email);
  assert.equal(res.body.token, undefined);
});

test('no token or a bad token gives 401', async () => {
  const noToken = await request(app).get('/api/groups');
  assert.equal(noToken.status, 401);
  assert.equal(noToken.body.error.message, 'Please log in again');

  const badToken = await request(app).get('/api/groups').set(auth('not-a-real-token'));
  assert.equal(badToken.status, 401);
});

test("another user's group gives 404", async () => {
  const ownerToken = await registerUser('owner@example.com');
  const { group, id } = await createFlat(ownerToken);
  const otherToken = await registerUser('other@example.com');

  const get = await request(app).get(`/api/groups/${group._id}`).set(auth(otherToken));
  assert.equal(get.status, 404);

  const del = await request(app).delete(`/api/groups/${group._id}`).set(auth(otherToken));
  assert.equal(del.status, 404);

  const add = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .set(auth(otherToken))
    .send({ description: 'x', amountPaise: 100, category: 'Other', date: '2026-12-10', paidBy: id.Aman, splitType: 'equal', participants: [id.Aman] });
  assert.equal(add.status, 404);

  const list = await request(app).get('/api/groups').set(auth(otherToken));
  assert.deepEqual(list.body.groups, []);
});

test('an invalid group id gives 404', async () => {
  const token = await registerUser();
  const res = await request(app).get('/api/groups/not-an-id').set(auth(token));
  assert.equal(res.status, 404);
});

test('full flow: group, expenses, balances, settlement', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  await addWorkedExample(token, group, id);

  const expenses = await request(app).get(`/api/groups/${group._id}/expenses`).set(auth(token));
  assert.equal(expenses.body.expenses.length, 3);

  const balances = await request(app).get(`/api/groups/${group._id}/balances`).set(auth(token));
  assert.equal(balances.status, 200);
  assert.equal(balances.body.totalSpentPaise, 1390000);
  assert.deepEqual(
    balances.body.balances.map((b) => [b.name, b.balancePaise]),
    [['Aman', 866666], ['Bhavya', -233333], ['Chirag', -263333], ['Diya', -370000]],
  );
  assert.deepEqual(
    balances.body.payments.map((p) => [p.from.name, p.to.name, p.amountPaise]),
    [['Diya', 'Aman', 370000], ['Chirag', 'Aman', 263333], ['Bhavya', 'Aman', 233333]],
  );

  const settle = await request(app)
    .post(`/api/groups/${group._id}/settlements`)
    .set(auth(token))
    .send({ from: id.Diya, to: id.Aman, amountPaise: 370000, date: '2026-12-11' });
  assert.equal(settle.status, 201);

  const after = await request(app).get(`/api/groups/${group._id}/balances`).set(auth(token));
  assert.deepEqual(
    after.body.balances.map((b) => [b.name, b.balancePaise]),
    [['Aman', 496666], ['Bhavya', -233333], ['Chirag', -263333], ['Diya', 0]],
  );
  assert.equal(after.body.totalSpentPaise, 1390000, 'settlements do not count as spending');

  // Undo the payment
  const undo = await request(app)
    .delete(`/api/groups/${group._id}/settlements/${settle.body.settlement._id}`)
    .set(auth(token));
  assert.equal(undo.status, 204);
  const list = await request(app).get(`/api/groups/${group._id}/settlements`).set(auth(token));
  assert.deepEqual(list.body.settlements, []);
});

test('the server works out equal shares itself', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  const res = await request(app)
    .post(`/api/groups/${group._id}/expenses`)
    .set(auth(token))
    .send({
      description: 'Snacks', amountPaise: 100000, category: 'Food', date: '2026-12-10',
      paidBy: id.Aman, splitType: 'equal', participants: [id.Chirag, id.Aman, id.Bhavya],
      shares: [{ member: id.Aman, amountPaise: 100000 }], // ignored for an equal split
    });
  assert.equal(res.status, 201);
  assert.deepEqual(res.body.expense.shares.map((s) => s.amountPaise), [33334, 33333, 33333]);
  assert.deepEqual(res.body.expense.shares.map((s) => s.member), [id.Aman, id.Bhavya, id.Chirag]);
});

test('bad expenses are rejected', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  const url = `/api/groups/${group._id}/expenses`;
  const good = { description: 'Dinner', amountPaise: 90000, category: 'Food', date: '2026-12-10', paidBy: id.Chirag, splitType: 'exact' };

  const notAddingUp = await request(app).post(url).set(auth(token))
    .send({ ...good, shares: [{ member: id.Chirag, amountPaise: 20000 }, { member: id.Diya, amountPaise: 60000 }] });
  assert.equal(notAddingUp.status, 400);
  assert.match(notAddingUp.body.error.message, /add up to ₹800.00/);

  const stranger = new mongoose.Types.ObjectId().toString();
  const outsider = await request(app).post(url).set(auth(token))
    .send({ ...good, paidBy: stranger, shares: [{ member: id.Diya, amountPaise: 90000 }] });
  assert.equal(outsider.status, 400);

  for (const amountPaise of [0, -5, 10.5, 100000001, '500']) {
    const res = await request(app).post(url).set(auth(token))
      .send({ ...good, amountPaise, shares: [{ member: id.Diya, amountPaise: 90000 }] });
    assert.equal(res.status, 400, `amount ${amountPaise} should be rejected`);
  }

  const badDate = await request(app).post(url).set(auth(token))
    .send({ ...good, date: '2026-02-31', shares: [{ member: id.Diya, amountPaise: 90000 }] });
  assert.equal(badDate.status, 400);
});

test('deleting an expense only works inside its own group', async () => {
  const token = await registerUser();
  const flatA = await createFlat(token);
  const flatB = await createFlat(token);
  const created = await request(app)
    .post(`/api/groups/${flatA.group._id}/expenses`)
    .set(auth(token))
    .send({ description: 'Milk', amountPaise: 5000, category: 'Groceries', date: '2026-12-10', paidBy: flatA.id.Aman, splitType: 'equal', participants: [flatA.id.Aman] });
  const expenseId = created.body.expense._id;

  const wrongGroup = await request(app).delete(`/api/groups/${flatB.group._id}/expenses/${expenseId}`).set(auth(token));
  assert.equal(wrongGroup.status, 404);

  const rightGroup = await request(app).delete(`/api/groups/${flatA.group._id}/expenses/${expenseId}`).set(auth(token));
  assert.equal(rightGroup.status, 204);
});

test('members: add, duplicate name, remove, and refuse to remove one with expenses', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  await addWorkedExample(token, group, id);
  const url = `/api/groups/${group._id}/members`;

  const added = await request(app).post(url).set(auth(token)).send({ name: 'Esha' });
  assert.equal(added.status, 201);
  const esha = added.body.group.members.find((m) => m.name === 'Esha');

  const duplicate = await request(app).post(url).set(auth(token)).send({ name: 'esha' });
  assert.equal(duplicate.status, 409);

  const removeAman = await request(app).delete(`${url}/${id.Aman}`).set(auth(token));
  assert.equal(removeAman.status, 409);

  const removeEsha = await request(app).delete(`${url}/${esha._id}`).set(auth(token));
  assert.equal(removeEsha.status, 200);
  assert.equal(removeEsha.body.group.members.length, 4);
});

test('the last member cannot be removed', async () => {
  const token = await registerUser();
  const res = await request(app).post('/api/groups').set(auth(token)).send({ name: 'Solo', members: ['Aman'] });
  const group = res.body.group;
  const remove = await request(app).delete(`/api/groups/${group._id}/members/${group.members[0]._id}`).set(auth(token));
  assert.equal(remove.status, 409);
});

test('a settlement that is too large is refused', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  await addWorkedExample(token, group, id);
  const url = `/api/groups/${group._id}/settlements`;

  const tooMuch = await request(app).post(url).set(auth(token))
    .send({ from: id.Diya, to: id.Aman, amountPaise: 370001, date: '2026-12-11' });
  assert.equal(tooMuch.status, 409);

  // Bhavya owes, so Bhavya is not owed anything.
  const toADebtor = await request(app).post(url).set(auth(token))
    .send({ from: id.Diya, to: id.Bhavya, amountPaise: 100, date: '2026-12-11' });
  assert.equal(toADebtor.status, 409);

  const toSelf = await request(app).post(url).set(auth(token))
    .send({ from: id.Diya, to: id.Diya, amountPaise: 100, date: '2026-12-11' });
  assert.equal(toSelf.status, 400);
});

test('deleting a group also deletes its expenses and settlements', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  await addWorkedExample(token, group, id);
  await request(app).post(`/api/groups/${group._id}/settlements`).set(auth(token))
    .send({ from: id.Diya, to: id.Aman, amountPaise: 1000, date: '2026-12-11' });

  const del = await request(app).delete(`/api/groups/${group._id}`).set(auth(token));
  assert.equal(del.status, 204);
  assert.equal(await mongoose.connection.collection('expenses').countDocuments(), 0);
  assert.equal(await mongoose.connection.collection('settlements').countDocuments(), 0);
});

// ---- Activity 4: claims from the Code0 review ----

test('a settlement with an uppercase member id gives a clean answer, not a 500', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  await addWorkedExample(token, group, id);
  const url = `/api/groups/${group._id}/settlements`;

  // Same member as id.Aman, only the letters are uppercase.
  const res = await request(app).post(url).set(auth(token))
    .send({ from: id.Diya, to: id.Aman.toUpperCase(), amountPaise: 1000, date: '2026-12-11' });
  assert.notEqual(res.status, 500, JSON.stringify(res.body));
});

test('paying yourself is refused even when one id is uppercase', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  await addWorkedExample(token, group, id);

  const res = await request(app).post(`/api/groups/${group._id}/settlements`).set(auth(token))
    .send({ from: id.Diya, to: id.Diya.toUpperCase(), amountPaise: 100, date: '2026-12-11' });
  assert.equal(res.status, 400, JSON.stringify(res.body));
});

test('exact split: a repeated member or shares that do not add up are rejected', async () => {
  const token = await registerUser();
  const { group, id } = await createFlat(token);
  const url = `/api/groups/${group._id}/expenses`;
  const base = { description: 'Dinner', amountPaise: 90000, category: 'Food', date: '2026-12-10', paidBy: id.Chirag, splitType: 'exact' };

  // Adds up to the total, but Chirag appears twice.
  const repeated = await request(app).post(url).set(auth(token))
    .send({ ...base, shares: [{ member: id.Chirag, amountPaise: 20000 }, { member: id.Chirag, amountPaise: 70000 }] });
  assert.equal(repeated.status, 400);
  assert.match(repeated.body.error.message, /only once/);

  // ₹200 + ₹600 = ₹800, but the expense is ₹900.
  const short = await request(app).post(url).set(auth(token))
    .send({ ...base, shares: [{ member: id.Chirag, amountPaise: 20000 }, { member: id.Diya, amountPaise: 60000 }] });
  assert.equal(short.status, 400);
  assert.match(short.body.error.message, /add up to ₹800.00 but the expense is ₹900.00/);

  // Nothing was saved.
  assert.equal(await mongoose.connection.collection('expenses').countDocuments(), 0);
});

test('bad JSON, large bodies and unknown URLs give JSON errors', async () => {
  const badJson = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
  assert.equal(badJson.status, 400);
  assert.equal(badJson.body.error.message, 'Invalid JSON');

  const big = await request(app).post('/api/auth/login').send({ email: 'a'.repeat(60 * 1024), password: 'x' });
  assert.equal(big.status, 413);

  const unknown = await request(app).get('/api/nothing-here');
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.error.message, 'Not found');
});
