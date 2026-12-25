import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';
import { TextField } from '../components/ui';
import { useTitle } from '../hooks';

const emptyForm = { fullName: '', email: '', password: '', confirmation: '' };

// Same rules as CreateUserDto in the API
function validate(form: typeof emptyForm) {
  const errors: Partial<typeof emptyForm> = {};
  if (!form.fullName.trim()) errors.fullName = 'Enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter a valid e-mail address, such as amina@example.com.';
  if (form.password.length < 8) errors.password = 'Use at least 8 characters.';
  else if (new TextEncoder().encode(form.password).length > 72) errors.password = 'Use a shorter password (72 bytes at most).';
  if (form.confirmation !== form.password) errors.confirmation = 'The two passwords are different.';
  return errors;
}

export function RegisterPage() {
  useTitle('Create an account');
  const { user, login } = useAuth();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Partial<typeof emptyForm>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />;

  const field = (name: keyof typeof emptyForm) => ({
    value: form[name],
    error: errors[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    setError('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const { fullName, email, password } = form;
      await api.register({ fullName, email, password });
      await login({ email, password });
      toast('Your account is ready.');
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="text-3xl">Create an account</h1>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
        {error && (
          <p role="alert" className="rounded-md border-2 border-lost p-3 font-semibold text-lost">
            {error}
          </p>
        )}
        <TextField label="Full name" autoComplete="name" maxLength={100} hint="Shown next to the items you post." {...field('fullName')} />
        <TextField label="E-mail" type="email" autoComplete="email" hint="Shared only with people you make or approve a claim with." {...field('email')} />
        <TextField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." {...field('password')} />
        <TextField label="Repeat password" type="password" autoComplete="new-password" {...field('confirmation')} />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6">
        Already registered?{' '}
        <Link to="/login" state={location.state} className="link">
          Log in
        </Link>
      </p>
    </div>
  );
}
