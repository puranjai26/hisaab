// One place for loading, empty and error messages.
// type: 'loading' | 'empty' | 'error'
export default function StatusMessage({ type, children, onRetry }) {
  const role = type === 'error' ? 'alert' : 'status';
  return (
    <div className={`status status-${type}`} role={role}>
      <p>{children}</p>
      {onRetry && (
        <button type="button" className="button-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
