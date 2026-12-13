import { useState } from 'react';
import { api } from '../api/client.js';
import { formatPaise } from '../utils/money.js';
import { formatDate, todayLocal } from '../utils/date.js';
import ConfirmButton from './ConfirmButton.jsx';

// Suggested payments (from the server's greedy settle up) and recorded payments.
export default function SettleUp({ payments, settlements, group, onChanged }) {
  const [savingKey, setSavingKey] = useState(null);
  const [error, setError] = useState(null);
  const nameOf = new Map(group.members.map((m) => [m._id, m.name]));
  const url = `/groups/${group._id}/settlements`;

  async function markPaid(payment, key) {
    setSavingKey(key);
    setError(null);
    try {
      await api(url, {
        method: 'POST',
        body: { from: payment.from._id, to: payment.to._id, amountPaise: payment.amountPaise, date: todayLocal() },
      });
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingKey(null);
    }
  }

  async function undo(settlementId) {
    setError(null);
    try {
      await api(`${url}/${settlementId}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card settle-card" aria-labelledby="settle-heading">
      <h2 id="settle-heading">Settle up</h2>
      {error && <p className="form-error" role="alert">{error}</p>}

      {payments.length === 0 ? (
        <p className="settle-done">All settled. Nobody owes anything.</p>
      ) : (
        <ol className="payment-list">
          {payments.map((payment) => {
            // One person never pays the same person twice, so this key is unique.
            const key = `${payment.from._id}-${payment.to._id}`;
            return (
              <li key={key} className="payment">
                <p className="payment-text">
                  <strong>{payment.from.name}</strong> pays <strong>{payment.to.name}</strong>
                </p>
                <p className="payment-amount">{formatPaise(payment.amountPaise)}</p>
                <button type="button" className="button-accent" onClick={() => markPaid(payment, key)} disabled={savingKey !== null}>
                  {savingKey === key ? 'Saving…' : 'Mark as paid'}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <h3>Recorded payments</h3>
      {settlements.length === 0 ? (
        <p className="muted">No payments recorded yet.</p>
      ) : (
        <ul className="settlement-list">
          {settlements.map((s) => (
            <li key={s._id}>
              <span>
                {nameOf.get(s.from)} paid {nameOf.get(s.to)} {formatPaise(s.amountPaise)}
                <span className="muted"> · {formatDate(s.date)}</span>
              </span>
              <ConfirmButton label="Undo" confirmLabel="Yes, undo" question="Undo this payment?" onConfirm={() => undo(s._id)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
