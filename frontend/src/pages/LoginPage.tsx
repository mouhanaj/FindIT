import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { errorMessage } from '../api';
import { useAuth } from '../auth';
import { TextField } from '../components/ui';
import { useTitle } from '../hooks';

export function LoginPage() {
  useTitle('Log in');
  const { user, login } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login({ email, password });
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="text-3xl">Log in</h1>
      {from !== '/' && <p className="mt-2 text-muted">Log in to continue to the page you asked for.</p>}
      <form onSubmit={submit} className="mt-6 grid gap-4">
        {error && (
          <p role="alert" className="rounded-md border-2 border-lost p-3 font-semibold text-lost">
            {error}
          </p>
        )}
        <TextField label="E-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Password" type="password" required minLength={8} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="mt-6">
        New here?{' '}
        <Link to="/register" state={location.state} className="link">
          Create an account
        </Link>
      </p>
    </div>
  );
}
