import { useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import type { ClaimStatus, ItemStatus, ItemType } from '../types';

export function Page({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl break-words sm:text-4xl">{title}</h1>
          {intro && <p className="mt-2 max-w-prose text-muted">{intro}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 px-4 py-16 text-muted">
      <span className="size-5 animate-spin rounded-full border-3 border-line border-t-ink" />
      {label}…
    </div>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto my-8 flex w-full max-w-2xl flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-lost p-5">
      <p className="min-w-0 flex-1 basis-60">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-line px-5 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}

// Shows a loading state, an error with a retry, or the loaded data
export function Loaded<T>({ query, children }: { query: { data?: T; error?: string; reload: () => void }; children: (data: T) => ReactNode }) {
  if (query.error) return <ErrorNotice message={query.error} onRetry={query.reload} />;
  if (query.data === undefined) return <Loading />;
  return children(query.data);
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
      <button type="button" className="btn btn-small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="tabular-nums">
        Page {page} of {totalPages}
      </span>
      <button type="button" className="btn btn-small" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}

const badge = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap';

// Drawn as a luggage tag, with its punched hole
export function TypeTag({ type }: { type: ItemType }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-l-full rounded-r-sm py-0.5 pr-2.5 pl-2 text-sm font-bold text-white ${type === 'LOST' ? 'bg-lost' : 'bg-found'}`}
    >
      <span className="size-2 rounded-full bg-white" />
      {type === 'LOST' ? 'Lost' : 'Found'}
    </span>
  );
}

const itemStatus: Record<ItemStatus, [string, string]> = {
  OPEN: ['Open', 'border border-ink bg-white'],
  CLAIMED: ['Claimed', 'border border-ink bg-sign'],
  RESOLVED: ['Resolved', 'border border-line bg-wash text-muted'],
};

const claimStatus: Record<ClaimStatus, [string, string]> = {
  PENDING: ['Pending', 'border border-ink bg-sign'],
  APPROVED: ['Approved', 'bg-[#1b6e3c] text-white'],
  REJECTED: ['Rejected', 'border border-line bg-wash text-muted'],
};

export function StatusBadge({ status }: { status: ItemStatus | ClaimStatus }) {
  const [label, style] = { ...itemStatus, ...claimStatus }[status];
  return <span className={`${badge} ${style}`}>{label}</span>;
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; className: string }) => ReactNode }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children({
        id,
        className: 'field',
        'aria-describedby': note ? `${id}-note` : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'font-semibold text-lost' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, hint, error, ...input }: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(props) => <input {...input} {...props} />}
    </Field>
  );
}

// A button that asks before running an action that is hard to undo.
// The confirmation looks dangerous only when the button itself does.
export function ConfirmButton({ children, question, confirmLabel, onConfirm, disabled, className = 'btn btn-danger' }: { children: ReactNode; question: string; confirmLabel: string; onConfirm: () => void; disabled?: boolean; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {children}
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg p-6 text-left whitespace-normal">
        <p id={titleId} className="text-lg font-semibold">
          {question}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${className.includes('btn-danger') ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
