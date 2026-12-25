import { Link } from 'react-router';
import { api } from '../api';
import { useAuth } from '../auth';
import { useAction } from '../hooks';
import type { Claim } from '../types';
import { ConfirmButton, formatDate, StatusBadge } from './ui';

// Shows the actions the signed-in user is allowed to take on each claim
export function ClaimList({ claims, onChange, showItem = true }: { claims: Claim[]; onChange: () => void; showItem?: boolean }) {
  return (
    <ul className="grid gap-4">
      {claims.map((claim) => (
        <ClaimRow key={claim._id} claim={claim} onChange={onChange} showItem={showItem} />
      ))}
    </ul>
  );
}

function ClaimRow({ claim, onChange, showItem }: { claim: Claim; onChange: () => void; showItem: boolean }) {
  const { user } = useAuth();
  const { busy, run } = useAction();
  const item = claim.itemId;
  const owner = item?.userId;
  const isMine = claim.userId?._id === user?._id;
  const isAdmin = user?.role === 'ADMIN';
  const canDecide = claim.status === 'PENDING' && (isAdmin || owner?._id === user?._id);
  const canWithdraw = claim.status === 'PENDING' && isMine;

  // Reload even after a failure: the claim may have changed in the meantime
  const act = (action: () => Promise<unknown>, success: string) => void run(action, success).then(onChange);

  return (
    <li className="panel">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge status={claim.status} />
        {showItem &&
          (item ? (
            <Link to={`/items/${item._id}`} className="link min-w-0 break-words">
              {item.title}
            </Link>
          ) : (
            <span className="text-muted">Deleted item</span>
          ))}
        <span className="text-sm text-muted">{formatDate(claim.createdAt)}</span>
      </div>
      <p className="mt-3 break-words whitespace-pre-line">{claim.description}</p>
      {!isMine && claim.userId && (
        <p className="mt-2 text-sm break-words text-muted">
          From {claim.userId.fullName}
          {claim.userId.email && (
            <>
              ,{' '}
              <a className="link" href={`mailto:${claim.userId.email}`}>
                {claim.userId.email}
              </a>
            </>
          )}
        </p>
      )}
      {isMine && claim.status === 'APPROVED' && owner?.email && (
        <p className="mt-2 break-words">
          Contact {owner.fullName} to arrange the return:{' '}
          <a className="link" href={`mailto:${owner.email}`}>
            {owner.email}
          </a>
        </p>
      )}
      {(canDecide || canWithdraw || isAdmin) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {canDecide && (
            <>
              <ConfirmButton
                className="btn btn-primary btn-small"
                disabled={busy}
                question={`Approve the claim from ${claim.userId?.fullName ?? 'this user'}? Other pending claims on this item will be rejected.`}
                confirmLabel="Approve claim"
                onConfirm={() => act(() => api.setClaimStatus(claim._id, 'APPROVED'), 'Claim approved. The item is now claimed.')}
              >
                Approve
              </ConfirmButton>
              <ConfirmButton
                className="btn btn-small"
                disabled={busy}
                question={`Reject the claim from ${claim.userId?.fullName ?? 'this user'}? They cannot claim this item again.`}
                confirmLabel="Reject claim"
                onConfirm={() => act(() => api.setClaimStatus(claim._id, 'REJECTED'), 'Claim rejected.')}
              >
                Reject
              </ConfirmButton>
            </>
          )}
          {(canWithdraw || isAdmin) && (
            <ConfirmButton
              className="btn btn-danger btn-small"
              disabled={busy}
              question={canWithdraw ? 'Withdraw your claim?' : 'Delete this claim? This cannot be undone.'}
              confirmLabel={canWithdraw ? 'Withdraw claim' : 'Delete claim'}
              onConfirm={() => act(() => api.deleteClaim(claim._id), canWithdraw ? 'Claim withdrawn.' : 'Claim deleted.')}
            >
              {canWithdraw ? 'Withdraw' : 'Delete'}
            </ConfirmButton>
          )}
        </div>
      )}
    </li>
  );
}
