import { useState } from 'react';
import { api, fieldMessage } from '../api/client.js';
import { checkAmount, formatPaise } from '../utils/money.js';
import { todayLocal } from '../utils/date.js';

const CATEGORIES = ['Rent', 'Groceries', 'Food', 'Utilities', 'Travel', 'Other'];

export default function ExpenseForm({ group, onChanged }) {
  const members = group.members;
  const allIds = members.map((m) => m._id);

  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState('Other');
  const [date, setDate] = useState(todayLocal());
  const [paidBy, setPaidBy] = useState(allIds[0]);
  const [splitType, setSplitType] = useState('equal');
  const [participants, setParticipants] = useState(allIds);
  const [exactTexts, setExactTexts] = useState({}); // { memberId: "200" }

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  function toggleParticipant(id) {
    setParticipants((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  // Exact shares typed so far: list of shares, total, and the first problem found.
  function readExactShares() {
    const shares = [];
    let total = 0;
    let problem = null;
    for (const member of members) {
      const text = (exactTexts[member._id] ?? '').trim();
      if (text === '') continue;
      const result = checkAmount(text, { allowZero: true });
      if (result.error) {
        problem ??= `${member.name}: ${result.error}`;
        continue;
      }
      shares.push({ member: member._id, amountPaise: result.paise });
      total += result.paise;
    }
    return { shares, total, problem };
  }

  // Checks everything the browser can check. Returns { body } or { errors }.
  function buildRequest() {
    const found = {};
    if (description.trim() === '') found.description = 'Enter a description';

    const amount = checkAmount(amountText);
    if (amount.error) found.amountPaise = amount.error;
    if (!date) found.date = 'Choose a date';

    const body = { description, amountPaise: amount.paise, category, date, paidBy, splitType };

    if (splitType === 'equal') {
      if (participants.length === 0) found.participants = 'Choose at least one person';
      body.participants = participants;
    } else {
      const { shares, total, problem } = readExactShares();
      if (problem) found.shares = problem;
      else if (shares.length === 0) found.shares = 'Enter at least one share';
      else if (!amount.error && total !== amount.paise) {
        found.shares = `Shares add up to ${formatPaise(total)} but the expense is ${formatPaise(amount.paise)}`;
      }
      body.shares = shares;
    }

    return Object.keys(found).length > 0 ? { errors: found } : { body };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError(null);
    setNotice('');

    const { body, errors: found } = buildRequest();
    if (found) {
      setErrors(found);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await api(`/groups/${group._id}/expenses`, { method: 'POST', body });
      setDescription('');
      setAmountText('');
      setExactTexts({});
      setNotice(`Added "${body.description.trim()}".`);
      await onChanged();
    } catch (err) {
      setServerError(err);
    } finally {
      setSaving(false);
    }
  }

  // Browser checks first, then anything the server said.
  const errorFor = (field) => errors[field] ?? fieldMessage(serverError, field);

  const exactSummary = (() => {
    if (splitType !== 'exact') return null;
    const { total } = readExactShares();
    const amount = checkAmount(amountText);
    return amount.error ? `Shares so far: ${formatPaise(total)}` : `Shares so far: ${formatPaise(total)} of ${formatPaise(amount.paise)}`;
  })();

  return (
    <section className="card">
      <h2>Add expense</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <div className="field field-grow">
            <label htmlFor="expense-description">Description</label>
            <input id="expense-description" value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Groceries" maxLength={100} aria-invalid={Boolean(errorFor('description'))}
              aria-describedby={errorFor('description') ? 'expense-description-error' : undefined} />
            {errorFor('description') && <p className="field-error" id="expense-description-error">{errorFor('description')}</p>}
          </div>
          <div className="field">
            <label htmlFor="expense-amount">Amount (₹)</label>
            <input id="expense-amount" inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)}
              placeholder="1000.00" aria-invalid={Boolean(errorFor('amountPaise'))}
              aria-describedby={errorFor('amountPaise') ? 'expense-amount-error' : undefined} />
            {errorFor('amountPaise') && <p className="field-error" id="expense-amount-error">{errorFor('amountPaise')}</p>}
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="expense-paid-by">Paid by</label>
            <select id="expense-paid-by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}
              aria-describedby={errorFor('paidBy') ? 'expense-paid-by-error' : undefined}>
              {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
            {errorFor('paidBy') && <p className="field-error" id="expense-paid-by-error">{errorFor('paidBy')}</p>}
          </div>
          <div className="field">
            <label htmlFor="expense-category">Category</label>
            <select id="expense-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="expense-date">Date</label>
            <input id="expense-date" type="date" value={date} onChange={(e) => setDate(e.target.value)}
              aria-invalid={Boolean(errorFor('date'))} aria-describedby={errorFor('date') ? 'expense-date-error' : undefined} />
            {errorFor('date') && <p className="field-error" id="expense-date-error">{errorFor('date')}</p>}
          </div>
        </div>

        <fieldset className="field">
          <legend>Split</legend>
          <div className="choice-row">
            <label className="choice">
              <input type="radio" name="split-type" value="equal" checked={splitType === 'equal'} onChange={() => setSplitType('equal')} />
              Equally
            </label>
            <label className="choice">
              <input type="radio" name="split-type" value="exact" checked={splitType === 'exact'} onChange={() => setSplitType('exact')} />
              Exact amounts
            </label>
          </div>
        </fieldset>

        {splitType === 'equal' ? (
          <fieldset className="field" aria-describedby={errorFor('participants') ? 'participants-error' : undefined}>
            <legend>Shared by</legend>
            <div className="choice-row">
              {members.map((m) => (
                <label key={m._id} className="choice">
                  <input type="checkbox" checked={participants.includes(m._id)} onChange={() => toggleParticipant(m._id)} />
                  {m.name}
                </label>
              ))}
            </div>
            {errorFor('participants') && <p className="field-error" id="participants-error">{errorFor('participants')}</p>}
          </fieldset>
        ) : (
          <fieldset className="field" aria-describedby={errorFor('shares') ? 'shares-error' : 'shares-summary'}>
            <legend>Each person&apos;s share (₹)</legend>
            <div className="exact-grid">
              {members.map((m) => (
                <div key={m._id} className="exact-row">
                  <label htmlFor={`share-${m._id}`}>{m.name}</label>
                  <input id={`share-${m._id}`} inputMode="decimal" placeholder="0.00" value={exactTexts[m._id] ?? ''}
                    onChange={(e) => setExactTexts((current) => ({ ...current, [m._id]: e.target.value }))} />
                </div>
              ))}
            </div>
            <p className="hint" id="shares-summary">{exactSummary}. Leave blank for people who did not share.</p>
            {errorFor('shares') && <p className="field-error" id="shares-error">{errorFor('shares')}</p>}
          </fieldset>
        )}

        {serverError && <p className="form-error" role="alert">{serverError.message}</p>}
        {notice && <p className="form-notice" role="status">{notice}</p>}

        <button type="submit" className="button-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Add expense'}
        </button>
      </form>
    </section>
  );
}
