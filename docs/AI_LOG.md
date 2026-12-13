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

![My prompt to Code0 and the code search it ran](screenshots/code0-1-trace.png)
*My prompt, and Code0 searching and reading the request-path files.*

![The start of Code0's trace, with file:line links](screenshots/code0-1-trace-2.png)
*The start of the trace: the browser steps, from ExpenseForm to the API client and the Vite proxy, then the server steps begin.*

---

## Activity 2: Review which inputs could break the money logic

- **What I asked Code0:** Which inputs could break splitting, balances or settlements, with `file:line` references, without changing any code. (Code0 chat.)
- **How it helped:** It listed possible bugs and, separately, things that are not bugs but are worth knowing: a ₹0 exact share, deleting an expense after a payment has been recorded, and `formatRupees` with negative amounts. The two main claims to check were:
  1. A member id written in **uppercase** in a payment could crash the server.
  2. An exact split with a **repeated member** or a **wrong total** might get through.
- **What I checked myself:** I did not trust either claim yet. I tested both in Activity 3.
- **What it got wrong or missed:** Claim 2 turned out to be a **false alarm** (see Activity 3). Claim 1 was a real bug.
- **Final outcome and commit link:** Two claims to test. No code was changed in this step.

![My review prompt and the files Code0 read](screenshots/code0-2-review.png)
*My prompt, and the files Code0 read before answering.*

![Code0's main claim: an uppercase member id crashes recording a payment](screenshots/code0-2-review-2.png)
*Its main claim: an uppercase member id crashes recording a payment (500), with file:line references.*

![Inputs Code0 said were already handled, part 1](screenshots/code0-2-review-3.png)
![Inputs Code0 said were already handled, part 2](screenshots/code0-2-review-4.png)
*Inputs it said were already handled, and where.*

![Not bugs but worth knowing, and the suggestion to test each claim](screenshots/code0-3-tests.png)
*The end of the review: things that are not bugs but worth knowing, and its suggestion to write one test per claim.*

---

## Activity 3: Prove the claims with tests, then fix the real bug

- **What I asked Code0:** Write API tests for both claims from Activity 2, run `npm test`, and do **not** fix the app code yet. After that, fix the real bug. I read and approved its plan before it made changes. (Code0 chat.)
- **How it helped:**
  - The new tests gave **44 passed, 2 failed**. Both failures were the uppercase-id bug:
    - **Recording a payment with an uppercase id:** the server returned `500` with `TypeError: Cannot read properties of undefined (reading 'balancePaise') at balanceOf (controllers/settlements.js:23)`.
    - **Paying yourself with an uppercase id:** the "cannot pay themselves" check was skipped, because it compares the two ids as plain text and `65ab…` is not the same text as `65AB…`. I saw this in Code0's test results. After the fix it correctly returns `400`.
  - The exact-split test **passed** with the correct `400`, so that claim was a false alarm.
  - **Cause:** the shared id validator accepted uppercase ids. Mongoose's `members.id()` still found the member, but `balances.find(b => b.memberId === id)` compares plain text, so it found nothing.
  - **Fix:** lowercase member ids in the shared id validator (`server/src/validators/common.js`). A one-line change. Only the validator and the tests changed.
- **What I checked myself:** I read the failing test output and the stack trace. In Source Control I checked that only 2 files changed. I saw all tests pass after the fix.
- **What it got wrong or missed:** I asked it to tighten the test so that it expects `201`.
- **Final outcome and commit link:** Real bug found, proved by two failing tests, and fixed. All 46 tests pass.
  Commit: [c7808a5: Lowercase member ids in validation so uppercase ids no longer crash settlements](https://github.com/puranjai26/hisaab/commit/c7808a5e43f774ba5758e753b3bc91180dc69bbb)

![My prompt to write the tests, and Code0 adding them to api.test.js](screenshots/code0-3-tests-2.png)
*My prompt to write tests for both claims without fixing any app code, and Code0 adding them to `server/tests/api.test.js`.*

I do not have screenshots of the failing test run or of the run after the fix. The test names and the fix are in commit c7808a5.
