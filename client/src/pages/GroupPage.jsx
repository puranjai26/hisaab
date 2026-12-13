import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { formatPaise } from '../utils/money.js';
import StatusMessage from '../components/StatusMessage.jsx';
import ConfirmButton from '../components/ConfirmButton.jsx';
import ExpenseForm from '../components/ExpenseForm.jsx';
import ExpenseList from '../components/ExpenseList.jsx';
import BalanceList from '../components/BalanceList.jsx';
import SettleUp from '../components/SettleUp.jsx';
import MemberManager from '../components/MemberManager.jsx';

// The only component that loads group data. Children get it as props and
// call onChanged() after saving, which loads everything again.
export default function GroupPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const base = `/groups/${groupId}`;
      const [groupData, expenseData, balanceData, settlementData] = await Promise.all([
        api(base),
        api(`${base}/expenses`),
        api(`${base}/balances`),
        api(`${base}/settlements`),
      ]);
      setData({
        group: groupData.group,
        expenses: expenseData.expenses,
        balances: balanceData.balances,
        payments: balanceData.payments,
        totalSpentPaise: balanceData.totalSpentPaise,
        settlements: settlementData.settlements,
      });
    } catch (err) {
      setLoadError(err.message);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  async function deleteGroup() {
    setDeleteError(null);
    try {
      await api(`/groups/${groupId}`, { method: 'DELETE' });
      navigate('/groups');
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  if (!data) {
    if (loadError) {
      return (
        <>
          <Link to="/groups" className="back-link">← All groups</Link>
          <StatusMessage type="error" onRetry={load}>{loadError}</StatusMessage>
        </>
      );
    }
    return <StatusMessage type="loading">Loading group…</StatusMessage>;
  }

  const { group } = data;
  // When members change, the form starts fresh with the new member list.
  const memberKey = group.members.map((m) => m._id).join(',');

  return (
    <div className="group-page">
      <header className="group-header">
        <div>
          <Link to="/groups" className="back-link">← All groups</Link>
          <h1>{group.name}</h1>
        </div>
        <p className="group-total">
          Total spent <strong>{formatPaise(data.totalSpentPaise)}</strong>
        </p>
      </header>

      {loadError && <StatusMessage type="error" onRetry={load}>{loadError}</StatusMessage>}

      <div className="group-layout">
        <div className="group-side">
          <SettleUp payments={data.payments} settlements={data.settlements} group={group} onChanged={load} />
          <BalanceList balances={data.balances} />
          <MemberManager group={group} onChanged={load} />
        </div>

        <div className="group-main">
          <ExpenseForm key={memberKey} group={group} onChanged={load} />
          <ExpenseList expenses={data.expenses} group={group} onChanged={load} />

          <section className="danger-zone">
            <h2>Delete this group</h2>
            <p className="muted">This removes the group with all its expenses and payments.</p>
            {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
            <ConfirmButton label="Delete group" confirmLabel="Yes, delete group" question="Delete this group for good?" onConfirm={deleteGroup} />
          </section>
        </div>
      </div>
    </div>
  );
}
