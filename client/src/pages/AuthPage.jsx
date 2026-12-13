import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { fieldMessage } from '../api/client.js';

// Login and register share one page. `mode` is 'login' or 'register'.
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      // On success the router sends us to /groups.
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  const fieldError = (field) => fieldMessage(error, field);

  return (
    <section className="card auth-card">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <p className="muted">Split rent, groceries and dinners with your flatmates.</p>

      <form onSubmit={handleSubmit} noValidate>
        {isRegister && (
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required
              aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name') ? 'name-error' : undefined} />
            {fieldError('name') && <p className="field-error" id="name-error">{fieldError('name')}</p>}
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required
            aria-invalid={Boolean(fieldError('email'))} aria-describedby={fieldError('email') ? 'email-error' : undefined} />
          {fieldError('email') && <p className="field-error" id="email-error">{fieldError('email')}</p>}
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={isRegister ? 'new-password' : 'current-password'} required
            aria-invalid={Boolean(fieldError('password'))} aria-describedby={fieldError('password') ? 'password-error' : 'password-hint'} />
          {isRegister && !fieldError('password') && <p className="hint" id="password-hint">At least 8 characters.</p>}
          {fieldError('password') && <p className="field-error" id="password-error">{fieldError('password')}</p>}
        </div>

        {error && <p className="form-error" role="alert">{error.message}</p>}

        <button type="submit" className="button-primary button-wide" disabled={saving}>
          {saving ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>

      <p className="auth-switch">
        {isRegister ? (
          <>Already have an account? <Link to="/login">Log in</Link></>
        ) : (
          <>New here? <Link to="/register">Create an account</Link></>
        )}
      </p>
    </section>
  );
}
