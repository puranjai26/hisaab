# AI development log

I built Hisaab with **Claude Code**. After the app was working, I used **Code0** (Frigga Cloud's VS Code extension) for three activities: tracing how the code works, reviewing risky inputs, and proving a real bug with tests before fixing it.

Everything below is what I actually did and checked.

---

## Activity 1: Trace "Add expense" from click to new balance

- **What I asked Code0:** Trace what happens from clicking "Add expense" in `ExpenseForm` until the balances update on screen, file by file, without changing any code. (Code0 chat with code search.)
- **How it helped:** In about 32 seconds it listed the full path with `file:line` references: `ExpenseForm` → the API client → `requireAuth` → `loadGroup` → `validate` → `createExpense` → `buildShares` → `Expense.create`, then `GroupPage` reloading and calling `calculateBalances` / `suggestPayments`. It pointed out something useful: the new balances come from a **separate GET request**, not from the POST response.
- **What I checked myself:** I opened `ExpenseForm.jsx:79`, `split.js:62`, `routes/groups.js:25` and `GroupPage.jsx:23` and confirmed that each one matched what it said.
- **What it got wrong or missed:** It referred to "the GET in step 15", but its own list had no step 15. It also used code search rather than the Code Graph or Feature Mapping features.
- **Final outcome and commit link:** I understood the full flow. No code was changed, so there is no commit.

---

## Activity 2: Review which inputs could break the money logic

- **What I asked Code0:** Which inputs could break splitting, balances or settlements, with `file:line` references, without changing any code. (Code0 chat.)
- **How it helped:** It listed possible bugs and, separately, things that are not bugs but are worth knowing: a ₹0 exact share, deleting an expense after a payment has been recorded, and `formatRupees` with negative amounts. The two main claims to check were:
  1. A member id written in **uppercase** in a payment could crash the server.
  2. An exact split with a **repeated member** or a **wrong total** might get through.
- **What I checked myself:** I did not trust either claim yet. I tested both in Activity 3.
- **What it got wrong or missed:** Claim 2 turned out to be a **false alarm** (see Activity 3). Claim 1 was a real bug.
- **Final outcome and commit link:** Two claims to test. No code was changed in this step.

---

## Activity 3: Prove the claims with tests, then fix the real bug

- **What I asked Code0:** Write API tests for both claims from Activity 2, run `npm test`, and do **not** fix the app code yet. After that, fix the real bug. I read and approved its plan before it made changes. (Code0 chat.)
- **How it helped:**
  - The new tests gave **44 passed, 2 failed**. Both failures were the uppercase-id bug. The server returned `500` with `TypeError: Cannot read properties of undefined (reading 'balancePaise') at balanceOf (controllers/settlements.js:23)`.
  - The exact-split test **passed** with the correct `400`, so that claim was a false alarm.
  - **Cause:** the shared id validator accepted uppercase ids. Mongoose's `members.id()` still found the member, but `balances.find(b => b.memberId === id)` compares plain text, so it found nothing.
  - **Fix:** lowercase member ids in the shared id validator (`server/src/validators/common.js`). A one-line change. Only the validator and the tests changed.
- **What I checked myself:** I read the failing test output and the stack trace. In Source Control I checked that only 2 files changed. I saw all tests pass after the fix.
- **What it got wrong or missed:** I asked it to tighten the test so that it expects `201`.
- **Final outcome and commit link:** Real bug found, proved by a failing test, and fixed. All 46 tests pass.
  Commit: [c7808a5: Lowercase member ids in validation so uppercase ids no longer crash settlements](https://github.com/puranjai26/hisaab/commit/c7808a5e43f774ba5758e753b3bc91180dc69bbb)

---

## Screenshots

The screenshots for these activities have not been added to `docs/screenshots/` yet.
