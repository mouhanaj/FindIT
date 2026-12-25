import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { useAction } from '../hooks';
import type { User } from '../types';
import { TextField } from './ui';

export function ProfileForm({ user, onSaved }: { user: User; onSaved: (user: User) => void }) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const { busy, run } = useAction();
  const unchanged = fullName.trim() === user.fullName && email.trim() === user.email;

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => onSaved(await api.updateUser(user._id, { fullName, email })), 'Profile saved.');
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <TextField label="Full name" required maxLength={100} autoComplete="off" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <TextField label="E-mail" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button type="submit" className="btn btn-primary justify-self-start" disabled={busy || unchanged}>
        {busy ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}
