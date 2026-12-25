import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api';
import { useAuth } from '../auth';
import { ClaimList } from '../components/ClaimList';
import { ProfileForm } from '../components/ProfileForm';
import { ConfirmButton, Empty, Field, formatDate, Loaded, Page, Pagination, StatusBadge, TextField, TypeTag } from '../components/ui';
import { useAction, useQuery, useTitle } from '../hooks';
import type { ClaimStatus, User } from '../types';

const TABS = { users: ['Users', UsersTab], items: ['Items', ItemsTab], claims: ['Claims', ClaimsTab] } as const;

export function AdminPage() {
  useTitle('Administration');
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') ?? '';
  const tab = (Object.hasOwn(TABS, requested) ? requested : 'users') as keyof typeof TABS;
  const Content = TABS[tab][1];

  return (
    <Page title="Administration">
      <nav aria-label="Administration" className="mb-6 flex gap-6 border-b-2 border-ink">
        {Object.entries(TABS).map(([name, [label]]) => (
          <button
            key={name}
            type="button"
            aria-current={name === tab ? 'page' : undefined}
            onClick={() => setParams({ tab: name })}
            className={`min-h-11 cursor-pointer border-b-4 px-1 font-semibold ${name === tab ? 'border-sign' : 'border-transparent hover:border-line'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      <Content />
    </Page>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-3xl text-left">
        <thead className="bg-wash">
          <tr>
            {head.map((name) => (
              <th key={name} scope="col" className="px-4 py-3 font-semibold">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

const cell = 'max-w-72 px-4 py-3 break-words';

function UsersTab() {
  const { user: me, setUser } = useAuth();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const query = useQuery(`users-${page}`, () => api.users(page));
  const { busy, run } = useAction();

  return (
    <>
      <CreateUser onCreated={query.reload} />
      <Loaded query={query}>
        {({ data, total, totalPages }) => (
          <>
            <p className="mb-3 font-semibold">{total === 1 ? '1 account' : `${total} accounts`}</p>
            <Table head={['Name', 'E-mail', 'Role', 'Joined', 'Actions']}>
              {data.map((user) => (
                <tr key={user._id}>
                  <td className={`${cell} font-semibold`}>{user.fullName}</td>
                  <td className={cell}>{user.email}</td>
                  <td className={cell}>{user.role === 'ADMIN' ? 'Admin' : 'User'}</td>
                  <td className={`${cell} whitespace-nowrap`}>{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => {
                          setEditing(user);
                          dialog.current?.showModal();
                        }}
                      >
                        Edit
                      </button>
                      {user._id === me?._id ? (
                        <span className="self-center text-sm text-muted">Your account</span>
                      ) : (
                        <ConfirmButton
                          className="btn btn-danger btn-small"
                          disabled={busy}
                          question={`Delete the account of ${user.fullName}, with their items and claims? This cannot be undone.`}
                          confirmLabel="Delete account"
                          onConfirm={() =>
                            void run(() => api.deleteUser(user._id), 'Account deleted.').then(() => {
                              // The last account of the last page is gone
                              if (data.length === 1 && page > 1) setPage(page - 1);
                              else query.reload();
                            })
                          }
                        >
                          Delete
                        </ConfirmButton>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </>
        )}
      </Loaded>

      <dialog ref={dialog} aria-label="Edit account" onClose={() => setEditing(null)} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg p-6">
        <h2 className="mb-4 text-xl">Edit account</h2>
        {editing && (
          <ProfileForm
            key={editing._id}
            user={editing}
            onSaved={(saved) => {
              if (saved._id === me?._id) setUser(saved);
              dialog.current?.close();
              query.reload();
            }}
          />
        )}
        <button type="button" className="btn mt-3" onClick={() => dialog.current?.close()}>
          Cancel
        </button>
      </dialog>
    </>
  );
}

const emptyUser = { fullName: '', email: '', password: '' };

function CreateUser({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState(emptyUser);
  const { busy, run } = useAction();
  const field = (name: keyof typeof emptyUser) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(() => api.createUser(form), 'Account created.').then((created) => {
      if (!created) return;
      setForm(emptyUser);
      onCreated();
    });
  }

  return (
    <details className="mb-6 rounded-lg bg-wash p-4">
      <summary className="cursor-pointer font-semibold">Create an account</summary>
      <form onSubmit={submit} className="mt-4 grid items-end gap-4 md:grid-cols-4">
        <TextField label="Full name" required maxLength={100} autoComplete="off" {...field('fullName')} />
        <TextField label="E-mail" type="email" required autoComplete="off" {...field('email')} />
        <TextField label="Password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" {...field('password')} />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </button>
      </form>
    </details>
  );
}

function ItemsTab() {
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const query = useQuery(`items-${page}-${search}`, () => api.items({ search, page, limit: 10 }));
  const { busy, run } = useAction();

  return (
    <>
      <form
        role="search"
        className="mb-6 flex max-w-xl flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(draft.trim());
        }}
      >
        <div className="min-w-0 flex-1 basis-52">
          <TextField label="Search items" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>
      <Loaded query={query}>
        {({ data, pagination }) =>
          data.length ? (
            <>
              <p className="mb-3 font-semibold">{pagination.total === 1 ? '1 item' : `${pagination.total} items`}</p>
              <Table head={['Item', 'Type', 'Status', 'Posted by', 'Date', 'Actions']}>
                {data.map((item) => (
                  <tr key={item._id}>
                    <td className={cell}>
                      <Link to={`/items/${item._id}`} className="link">
                        {item.title}
                      </Link>
                    </td>
                    <td className={cell}>
                      <TypeTag type={item.type} />
                    </td>
                    <td className={cell}>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className={cell}>{item.userId?.fullName ?? 'Deleted account'}</td>
                    <td className={`${cell} whitespace-nowrap`}>{formatDate(item.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link to={`/items/${item._id}/edit`} className="btn btn-small">
                          Edit
                        </Link>
                        <ConfirmButton
                          className="btn btn-danger btn-small"
                          disabled={busy}
                          question={`Delete “${item.title}” and its claims? This cannot be undone.`}
                          confirmLabel="Delete item"
                          onConfirm={() =>
                            void run(() => api.deleteItem(item._id), 'Item deleted.').then(() => {
                              if (data.length === 1 && page > 1) setPage(page - 1);
                              else query.reload();
                            })
                          }
                        >
                          Delete
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </Table>
              <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
            </>
          ) : (
            <Empty title={search ? 'No item matches this search' : 'Nothing has been reported yet'} />
          )
        }
      </Loaded>
    </>
  );
}

function ClaimsTab() {
  const [status, setStatus] = useState<ClaimStatus | ''>('PENDING');
  const query = useQuery('claims', api.claims);
  return (
    <>
      <div className="mb-6 max-w-60">
        <Field label="Status">
          {(props) => (
            <select {...props} value={status} onChange={(e) => setStatus(e.target.value as ClaimStatus | '')}>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="">All claims</option>
            </select>
          )}
        </Field>
      </div>
      <Loaded query={query}>
        {(claims) => {
          const shown = claims.filter((claim) => !status || claim.status === status);
          return shown.length ? (
            <ClaimList claims={shown} onChange={query.reload} />
          ) : (
            <Empty title={status ? `No ${status.toLowerCase()} claims` : 'No claims yet'} />
          );
        }}
      </Loaded>
    </>
  );
}
