import { useState } from 'react';

// A delete button that asks "Are you sure?" inside the page
// instead of using window.confirm.
// onConfirm can be async; the buttons stay disabled until it finishes.
export default function ConfirmButton({ label, confirmLabel = 'Yes, delete', question = 'Are you sure?', onConfirm, disabled }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setAsking(false);
    }
  }

  if (!asking) {
    return (
      <button type="button" className="button-danger-quiet" onClick={() => setAsking(true)} disabled={disabled}>
        {label}
      </button>
    );
  }

  return (
    <span className="confirm" role="group" aria-label={question}>
      <span className="confirm-question">{question}</span>
      <button type="button" className="button-danger" onClick={confirm} disabled={busy}>
        {busy ? 'Working…' : confirmLabel}
      </button>
      <button type="button" className="button-secondary" onClick={() => setAsking(false)} disabled={busy}>
        Cancel
      </button>
    </span>
  );
}
