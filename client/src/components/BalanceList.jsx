import { formatPaise } from '../utils/money.js';

// Colour is never the only signal: every line says "gets back", "owes" or "settled up".
function describe(balancePaise) {
  if (balancePaise > 0) return { text: `gets back ${formatPaise(balancePaise)}`, className: 'gets-back' };
  if (balancePaise < 0) return { text: `owes ${formatPaise(-balancePaise)}`, className: 'owes' };
  return { text: 'settled up', className: 'settled' };
}

export default function BalanceList({ balances }) {
  const everyoneSettled = balances.every((b) => b.balancePaise === 0);

  return (
    <section className="card">
      <h2>Balances</h2>
      {everyoneSettled && <p className="muted">Everyone is even. Add an expense to see who owes whom.</p>}
      <ul className="balance-list">
        {balances.map((b) => {
          const { text, className } = describe(b.balancePaise);
          return (
            <li key={b.memberId}>
              <span>{b.name}</span>
              <span className={`balance ${className}`}>{text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
