import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api';
import { useAuth } from '../auth';
import { ClaimList } from '../components/ClaimList';
import { ItemImage } from '../components/items';
import { ConfirmButton, Empty, Field, formatDate, Loaded, Page, StatusBadge, TypeTag } from '../components/ui';
import { useAction, useQuery, useTitle } from '../hooks';
import type { Claim, Item } from '../types';

export function ItemPage() {
  const { id = '' } = useParams();
  const query = useQuery(id, async () => {
    const [item, claims] = await Promise.all([api.item(id), api.claims()]);
    return { item, claims: claims.filter((claim) => claim.itemId?._id === item._id) };
  });
  useTitle(query.data?.item.title ?? 'Item');
  return <Loaded query={query}>{({ item, claims }) => <ItemDetails item={item} claims={claims} reload={query.reload} />}</Loaded>;
}

function ItemDetails({ item, claims, reload }: { item: Item; claims: Claim[]; reload: () => void }) {
  const { user } = useAuth();
  const isOwner = item.userId?._id === user?._id;
  const canManage = isOwner || user?.role === 'ADMIN';
  const myClaim = claims.find((claim) => claim.userId?._id === user?._id);

  return (
    <Page title={item.title} actions={canManage && <ManageItem item={item} reload={reload} />}>
      <div className="grid items-start gap-8 md:grid-cols-2">
        <ItemImage item={item} className="aspect-4/3 w-full rounded-lg border border-line" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TypeTag type={item.type} />
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-4 text-lg break-words whitespace-pre-line">{item.description}</p>
          <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 border-t-2 border-ink pt-4">
            {[
              ['Category', item.category],
              [item.type === 'LOST' ? 'Last seen' : 'Found at', item.location],
              ['Posted by', item.userId?.fullName ?? 'Deleted account'],
              ['Posted on', formatDate(item.createdAt)],
            ].map(([name, value]) => (
              <div key={name} className="contents">
                <dt className="text-muted">{name}</dt>
                <dd className="font-semibold break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <section className="mt-12">
        {canManage && (
          <>
            <h2 className="mb-4 text-2xl">Claims on this item</h2>
            {claims.length ? (
              <ClaimList claims={claims} onChange={reload} showItem={false} />
            ) : (
              <Empty title="No claims yet" />
            )}
          </>
        )}
        {!canManage && myClaim && (
          <>
            <h2 className="mb-4 text-2xl">Your claim</h2>
            <ClaimList claims={[myClaim]} onChange={reload} showItem={false} />
          </>
        )}
        {!isOwner && !myClaim && (
          <div className="mt-8 first:mt-0">
            {item.status === 'OPEN' ? (
              <ClaimForm item={item} reload={reload} />
            ) : (
              <Empty title={item.status === 'CLAIMED' ? 'This item has been claimed' : 'This item is back with its owner'}>
                It no longer accepts claims.
              </Empty>
            )}
          </div>
        )}
      </section>
    </Page>
  );
}

function ManageItem({ item, reload }: { item: Item; reload: () => void }) {
  const navigate = useNavigate();
  const { busy, run } = useAction();
  return (
    <>
      <Link to={`/items/${item._id}/edit`} className="btn">
        Edit
      </Link>
      {item.status !== 'RESOLVED' && (
        <ConfirmButton
          className="btn"
          disabled={busy}
          question="Mark this item as returned? Pending claims are rejected and the item cannot be reopened."
          confirmLabel="Mark as resolved"
          onConfirm={() => void run(() => api.setItemStatus(item._id, 'RESOLVED'), 'Item marked as resolved.').then(reload)}
        >
          Mark as resolved
        </ConfirmButton>
      )}
      {item.status === 'CLAIMED' && (
        <ConfirmButton
          className="btn"
          disabled={busy}
          question="Reopen this item? The approved claim is cancelled and other people can claim it again."
          confirmLabel="Reopen item"
          onConfirm={() => void run(() => api.setItemStatus(item._id, 'OPEN'), 'Item reopened.').then(reload)}
        >
          Reopen
        </ConfirmButton>
      )}
      <ConfirmButton
        disabled={busy}
        question={`Delete “${item.title}” and its claims? This cannot be undone.`}
        confirmLabel="Delete item"
        onConfirm={() =>
          void run(() => api.deleteItem(item._id), 'Item deleted.').then((deleted) => {
            if (deleted) void navigate('/items');
          })
        }
      >
        Delete
      </ConfirmButton>
    </>
  );
}

function ClaimForm({ item, reload }: { item: Item; reload: () => void }) {
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const { busy, run } = useAction();
  const lost = item.type === 'LOST';

  function submit(event: FormEvent) {
    event.preventDefault();
    if (description.trim().length < 10) {
      setError('Write at least 10 characters.');
      return;
    }
    setError('');
    void run(() => api.createClaim(item._id, description), 'Claim sent. You can follow it under Claims.').then(reload);
  }

  return (
    <form onSubmit={submit} noValidate className="grid max-w-2xl gap-4 rounded-lg border-2 border-ink p-5">
      <h2 className="text-2xl">{lost ? 'Did you find this item?' : 'Is this yours?'}</h2>
      <Field
        label={lost ? 'Where and when did you find it?' : 'How can you show it is yours?'}
        hint={`Only the person who posted it and administrators see this message and your e-mail. ${description.length}/500`}
        error={error}
      >
        {(props) => (
          <textarea
            {...props}
            rows={4}
            maxLength={500}
            placeholder={lost ? 'I found it near the entrance on Monday…' : 'Mention a detail that is not in the listing…'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        )}
      </Field>
      <button type="submit" className="btn btn-primary justify-self-start" disabled={busy}>
        {busy ? 'Sending…' : 'Send claim'}
      </button>
    </form>
  );
}
