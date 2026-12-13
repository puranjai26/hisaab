import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, fieldMessage } from '../api/client.js';
import StatusMessage from '../components/StatusMessage.jsx';

// "Aman, Bhavya ,, Chirag" -> ['Aman', 'Bhavya', 'Chirag']
function splitNames(text) {
  return text
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');
}

export default function GroupsPage() {
  const [groups, setGroups] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const [name, setName] = useState('');
  const [membersText, setMembersText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  async function loadGroups() {
    setLoadError(null);
    try {
      const data = await api('/groups');
      setGroups(data.groups);
    } catch (err) {
      setLoadError(err.message);
    }
  }

  useEffect(() => {
    loadGroups();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const data = await api('/groups', { method: 'POST', body: { name, members: splitNames(membersText) } });
      setGroups((current) => [data.group, ...(current ?? [])]);
      setName('');
      setMembersText('');
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  const fieldError = (field) => fieldMessage(saveError, field);

  let list;
  if (loadError) {
    list = <StatusMessage type="error" onRetry={loadGroups}>{loadError}</StatusMessage>;
  } else if (groups === null) {
    list = <StatusMessage type="loading">Loading your groups…</StatusMessage>;
  } else if (groups.length === 0) {
    list = <StatusMessage type="empty">You have no groups yet. Create one with the form to start adding expenses.</StatusMessage>;
  } else {
    list = (
      <ul className="group-list">
        {groups.map((group) => (
          <li key={group._id}>
            <Link to={`/groups/${group._id}`} className="group-link">
              <span className="group-link-name">{group.name}</span>
              <span className="muted">
                {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="groups-layout">
      <section>
        <h1>Your groups</h1>
        {list}
      </section>

      <section className="card">
        <h2>Create a group</h2>
        <form onSubmit={handleCreate} noValidate>
          <div className="field">
            <label htmlFor="group-name">Group name</label>
            <input id="group-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Flat 302"
              aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name') ? 'group-name-error' : undefined} />
            {fieldError('name') && <p className="field-error" id="group-name-error">{fieldError('name')}</p>}
          </div>
          <div className="field">
            <label htmlFor="group-members">Members</label>
            <input id="group-members" value={membersText} onChange={(e) => setMembersText(e.target.value)}
              placeholder="Aman, Bhavya, Chirag, Diya" aria-invalid={Boolean(fieldError('members'))}
              aria-describedby={fieldError('members') ? 'group-members-error' : 'group-members-hint'} />
            {fieldError('members') ? (
              <p className="field-error" id="group-members-error">{fieldError('members')}</p>
            ) : (
              <p className="hint" id="group-members-hint">Separate names with commas. Include yourself. Members do not need accounts.</p>
            )}
          </div>
          {saveError && <p className="form-error" role="alert">{saveError.message}</p>}
          <button type="submit" className="button-primary" disabled={saving}>
            {saving ? 'Creating…' : 'Create group'}
          </button>
        </form>
      </section>
    </div>
  );
}
