import { useState } from 'react';
import { api, fieldMessage } from '../api/client.js';
import ConfirmButton from './ConfirmButton.jsx';

export default function MemberManager({ group, onChanged }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const url = `/groups/${group._id}/members`;

  async function addMember(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api(url, { method: 'POST', body: { name } });
      setName('');
      await onChanged();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(memberId) {
    setError(null);
    try {
      await api(`${url}/${memberId}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setError(err);
    }
  }

  const nameError = fieldMessage(error, 'name');

  return (
    <section className="card">
      <h2>Members</h2>
      <ul className="member-list">
        {group.members.map((m) => (
          <li key={m._id}>
            <span>{m.name}</span>
            <ConfirmButton label="Remove" confirmLabel="Yes, remove" question={`Remove ${m.name}?`}
              onConfirm={() => removeMember(m._id)} disabled={group.members.length === 1} />
          </li>
        ))}
      </ul>
      <p className="hint">People with expenses or payments cannot be removed.</p>

      <form onSubmit={addMember} className="inline-form" noValidate>
        <div className="field field-grow">
          <label htmlFor="member-name">New member</label>
          <input id="member-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Esha" maxLength={40}
            aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'member-name-error' : undefined} />
        </div>
        <button type="submit" className="button-secondary" disabled={saving}>
          {saving ? 'Adding…' : 'Add'}
        </button>
      </form>
      {nameError && <p className="field-error" id="member-name-error">{nameError}</p>}
      {error && !nameError && <p className="form-error" role="alert">{error.message}</p>}
    </section>
  );
}
