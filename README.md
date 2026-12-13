# Hisaab: shared expenses for flatmates

Flatmates pay for things at different times. One pays rent, another buys groceries, another pays for a dinner that only two people ate. By the end of the month nobody knows who owes whom.

**Hisaab** records each expense, works out everyone's balance, and gives a short list of payments that clears all the debts, such as "Diya pays Aman ₹3,700.00".

Built with MongoDB, Express, React and Node.js (MERN).

---

## Features

- Register and log in (passwords hashed with bcrypt, login with a JWT)
- Create groups such as "Flat 302" and add members by name (members do not need accounts)
- Add expenses with a payer, amount, category and date
  - **Equal split:** leftover paise go one each to the first members, so the shares always add up exactly
  - **Exact split:** type each person's share; it must add up to the total
- See each member's balance: **gets back**, **owes** or **settled up**
- **Settle up:** a short list of suggested payments; mark one as paid, or undo it
- Remove members who have no expenses or payments; delete expenses and groups
- Works on desktop and on a 375px-wide phone screen; every screen handles loading, empty and error states

## Technologies used

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, plain CSS |
| Backend | Node.js (22.22 or newer), Express 5 |
| Database | MongoDB with Mongoose 9 |
| Validation | Zod |
| Login | bcryptjs, jsonwebtoken |
| Tests | Node's built-in test runner, supertest, mongodb-memory-server |
| Helpers | dotenv, concurrently |

---

## Architecture

```mermaid
flowchart LR
    U[Browser] --> R[React app]
    R -->|HTTP + JSON| E[Express API]
    E --> A[Middleware: login, group access, validation]
    A --> C[Controllers]
    C --> S[Services: split.js and balances.js]
    C --> M[Mongoose models]
    M --> D[(MongoDB)]
```

**React shows the data, Express checks and calculates, MongoDB stores.**

- **Layers:** each request goes route → middleware → controller → service / model. The money logic lives in `server/src/services/` as plain functions with no Express or Mongoose, so it is tested on its own.
- **Money is stored as whole paise** (₹10.50 is `1050`), because decimal numbers give rounding errors in JavaScript. The browser reads typed amounts as text and never does `Number(text) * 100`.
- **Balances are calculated each time and never saved**, so they cannot fall out of step with the expenses:
  `balance = paid for expenses − own shares + payments sent − payments received`. All balances in a group add up to 0.
- **Members are stored inside the group** (few, always needed with it). **Expenses and settlements have their own collections** (they keep growing).
- **Access control:** every group route finds the group by id **and** owner. Another user's group gives `404`, so nobody learns it exists.
- **One address:** in development Vite forwards `/api` to Express. In production Express serves the built React app, so no CORS setup is needed.

### How settle up works

It uses a greedy method:

1. Take the person who is owed the most and the person who owes the most (on a tie, the one earlier in the group's member order).
2. The debtor pays the creditor the smaller of the two amounts.
3. Update both balances and repeat until everyone is at 0.

Each payment brings at least one person to 0, so there are **at most n − 1 payments** for n people. Each round scans all members, so the work is **O(n²)**, which is instant for a group of up to 20.

**Example** (the seeded "Flat 302"): balances Aman +₹8,666.66, Bhavya −₹2,333.33, Chirag −₹2,633.33, Diya −₹3,700.00 give:
Diya pays Aman ₹3,700.00 → Chirag pays Aman ₹2,633.33 → Bhavya pays Aman ₹2,333.33.

Greedy gives few payments, but **not always the fewest**. See [Known limitations](#known-limitations).

---

## Setup and installation

**You need:** Node.js 22.22 or newer, npm, Git, and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local MongoDB).

```bash
git clone https://github.com/puranjai26/hisaab.git
cd hisaab
npm run setup                          # installs root, server and client packages
cp server/.env.example server/.env
```

Then edit `server/.env`:

| Name | Value |
|---|---|
| `PORT` | Optional, default `4000` |
| `MONGODB_URI` | Your MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/hisaab` or your Atlas `mongodb+srv://…/hisaab` string |
| `JWT_SECRET` | A long random string, at least 32 characters. The server refuses to start with the example value. You can make one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

`server/.env` is ignored by Git. Never commit it.

## How to run it

```bash
npm run seed     # adds the demo login and the "Flat 302" example
npm run dev      # starts the API (port 4000) and React (port 5173) together
```

Open **http://localhost:5173** and log in with the demo account:

- **Email:** `demo@hisaab.app`
- **Password:** `demo12345`

Running `npm run seed` again resets the demo data.

**Production build:**

```bash
npm run build    # builds React into client/dist
npm start        # Express serves the API and the React app on http://localhost:4000
```

**Tests:**

```bash
npm test
```

This runs 50 tests: unit tests for the split and settle-up logic (including the worked example and 200 random groups where balances must add up to 0 and the payments must clear every debt), checks that the server refuses missing or example settings, and API tests on a temporary in-memory MongoDB that never touches your real data. The first run downloads a MongoDB binary, so it needs internet and is slower.

---

## Screenshots

These are from my work with Code0. Screenshots of the app itself are not included yet.

**Code0 tracing the "Add expense" flow, with file:line links**

![Code0 tracing the Add expense flow](docs/screenshots/code0-1-trace-2.png)

**Code0's review: an uppercase member id crashes recording a payment**

![Code0 review claim about uppercase member ids](docs/screenshots/code0-2-review-2.png)

**Code0 writing tests for its claims, without changing app code**

![Code0 adding tests to api.test.js](docs/screenshots/code0-3-tests-2.png)

All Code0 screenshots, with captions, are in [`docs/AI_LOG.md`](docs/AI_LOG.md).

---

## AI development experience

**I built this app with Claude Code** (Anthropic's coding assistant), working phase by phase: setup, core logic with tests, backend API with tests, then the React frontend. I reviewed the code and tested the app in the browser myself.

After the app was working, I used **Code0** (Frigga Cloud's VS Code extension) to understand and check the code:

- **Tracing the code:** Code0 traced the path from clicking "Add expense" to the balances changing, with file and line references. I opened each file to confirm it. It also pointed out that the new balances come from a separate GET request, not from the POST response. One mistake: it referred to a step that was not in its own list.
- **Reviewing risky inputs:** Code0 listed inputs that might break the money logic. I did not trust the claims until I had tested them.
- **Proving a bug with tests, then fixing it:** Code0 wrote tests for its two main claims. One was a **real bug**: a member id in uppercase made `POST /settlements` crash with a `500`, and let someone skip the "cannot pay themselves" check. After the fix, these give `201` and `400`. The other was a **false alarm**: bad exact splits were already rejected with `400`. I approved the plan, checked the stack trace, and confirmed that the fix changed only 2 files and that all tests passed.

My full notes, including what Code0 got wrong, are in [`docs/AI_LOG.md`](docs/AI_LOG.md).

## Tasks where I used Code0

| # | Task | Result |
|---|---|---|
| 1 | Trace "Add expense" from the click to the new balance, file by file | Understood the full flow; checked the file:line references myself. No code change |
| 2 | Review which inputs could break splitting, balances or settlements | Two claims to test: uppercase member ids, and bad exact splits |
| 3 | Prove those claims with tests, then fix the real one | Uppercase ids crashed settlements (500) and skipped the "cannot pay themselves" check. Fixed by lowercasing ids in the shared validator. Commit [`c7808a5`](https://github.com/puranjai26/hisaab/commit/c7808a5e43f774ba5758e753b3bc91180dc69bbb) |

---

## API

All routes except register and login need the header `Authorization: Bearer <token>`. Amounts are whole paise; dates are `YYYY-MM-DD`.

| Method | URL | What it does |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Create an account, return a token |
| POST | `/api/auth/login` | Log in, return a token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/groups` | My groups |
| POST | `/api/groups` | Create a group with members |
| GET | `/api/groups/:groupId` | One group |
| DELETE | `/api/groups/:groupId` | Delete a group with its expenses and settlements |
| POST | `/api/groups/:groupId/members` | Add a member |
| DELETE | `/api/groups/:groupId/members/:memberId` | Remove a member with no expenses or settlements (not the last member) |
| GET | `/api/groups/:groupId/expenses` | List expenses, newest first |
| POST | `/api/groups/:groupId/expenses` | Add an expense |
| DELETE | `/api/groups/:groupId/expenses/:expenseId` | Delete an expense |
| GET | `/api/groups/:groupId/balances` | Balances, suggested payments and total spent |
| GET | `/api/groups/:groupId/settlements` | List recorded payments |
| POST | `/api/groups/:groupId/settlements` | Record a payment |
| DELETE | `/api/groups/:groupId/settlements/:settlementId` | Undo a payment |

Errors always look like `{ "error": { "message": "...", "fields": { } } }`, with status codes `400` bad input, `401` not logged in, `404` not found, `409` conflict, `413` request too large and `500` unexpected. Stack traces are never sent to the browser.

---

## Known limitations

- **Greedy settle up is not always the minimum.** For balances `+6, +4, −4, −3, −3` it gives 4 payments, but 3 are enough (the −4 pays the +4, and the two −3s pay the +6). Finding the true minimum is NP-hard; greedy is a sensible choice for a flat-sized group.
- **Only the group owner logs in.** Other members are names only and cannot see the group themselves.
- **The login token is stored in `localStorage`**, so it would be exposed if the site ever had a script-injection (XSS) bug. An httpOnly cookie would be safer.
- **No rate limiting on login**, so passwords could be guessed by trying many times.
- **Deleting a group is not one database transaction.** It deletes expenses, then settlements, then the group; a failure halfway could leave some data behind.
- Editing, filtering and exporting expenses are not included.
