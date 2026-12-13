import { useState } from 'react';
import { api } from '../api/client.js';
import { formatPaise } from '../utils/money.js';
import { formatDate } from '../utils/date.js';
import ConfirmButton from './ConfirmButton.jsx';
import StatusMessage from './StatusMessage.jsx';

export default function ExpenseList({ expenses, group, onChanged }) {
  const [error, setError] = useState(null);
  const nameOf = new Map(group.members.map((m) => [m._id, m.name]));

  async function deleteExpense(expenseId) {
    setError(null);
    try {
      await api(`/groups/${group._id}/expenses/${expenseId}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <h2>Expenses</h2>
      {error && <p className="form-error" role="alert">{error}</p>}

      {expenses.length === 0 ? (
        <StatusMessage type="empty">No expenses yet. Add the first one with the form above.</StatusMessage>
      ) : (
        <ul className="expense-list">
          {expenses.map((expense) => (
            <li key={expense._id} className="expense">
              <div className="expense-top">
                <span className="expense-description">{expense.description}</span>
                <span className="expense-amount">{formatPaise(expense.amountPaise)}</span>
              </div>
              <p className="muted expense-meta">
                {expense.category} · {formatDate(expense.date)} · Paid by {nameOf.get(expense.paidBy)} ·{' '}
                {expense.splitType === 'equal' ? `Split equally among ${expense.shares.length}` : 'Exact amounts'}
              </p>
              <div className="expense-bottom">
                <details>
                  <summary>Shares</summary>
                  <ul className="share-list">
                    {expense.shares.map((share) => (
                      <li key={share.member}>
                        {nameOf.get(share.member)}: {formatPaise(share.amountPaise)}
                      </li>
                    ))}
                  </ul>
                </details>
                <ConfirmButton label="Delete" question="Delete this expense?" onConfirm={() => deleteExpense(expense._id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
