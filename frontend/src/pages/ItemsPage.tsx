import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api';
import { CATEGORIES, ItemGrid } from '../components/items';
import { Empty, Field, Loaded, Page, Pagination, TextField } from '../components/ui';
import { useQuery, useTitle } from '../hooks';

const FILTERS = ['search', 'type', 'category', 'location', 'status', 'sort'] as const;
type Filters = Record<(typeof FILTERS)[number], string>;

// The address holds the filters, so results can be shared, reloaded and reached with Back
const readFilters = (params: URLSearchParams) =>
  Object.fromEntries(FILTERS.map((name) => [name, params.get(name) ?? ''])) as Filters;

export function ItemsPage() {
  useTitle('Browse items');
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(() => readFilters(params));
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const query = useQuery(params.toString(), () => api.items({ ...readFilters(params), page, limit: 9 }));

  useEffect(() => setDraft(readFilters(params)), [params]);

  function apply(filters: Filters, nextPage = 1) {
    const next = Object.entries(filters)
      .map(([name, value]) => [name, value.trim()])
      .filter(([, value]) => value);
    if (nextPage > 1) next.push(['page', String(nextPage)]);
    setParams(next as [string, string][]);
  }

  // Lists apply at once; text fields wait for the Search button
  const select = (name: keyof Filters) => ({
    value: draft[name],
    onChange: (e: { target: { value: string } }) => apply({ ...draft, [name]: e.target.value }),
  });
  const text = (name: keyof Filters) => ({
    value: draft[name],
    onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [name]: e.target.value }),
  });

  const filtered = FILTERS.some((name) => name !== 'sort' && params.get(name));

  return (
    <Page
      title="Browse items"
      actions={
        <Link to="/items/new" className="btn btn-primary">
          Report an item
        </Link>
      }
    >
      <form
        role="search"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          apply(draft);
        }}
        className="mb-8 grid grid-cols-2 items-end gap-4 rounded-lg bg-wash p-4 lg:grid-cols-4"
      >
        <div className="col-span-2">
          <TextField label="Search" type="search" placeholder="Title or description" {...text('search')} />
        </div>
        <TextField label="Location" type="search" placeholder="Library…" {...text('location')} />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <Field label="Type">
          {(props) => (
            <select {...props} {...select('type')}>
              <option value="">All types</option>
              <option value="LOST">Lost</option>
              <option value="FOUND">Found</option>
            </select>
          )}
        </Field>
        <Field label="Category">
          {(props) => (
            <select {...props} {...select('category')}>
              <option value="">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Status">
          {(props) => (
            <select {...props} {...select('status')}>
              <option value="">Any status</option>
              <option value="OPEN">Open</option>
              <option value="CLAIMED">Claimed</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          )}
        </Field>
        <Field label="Order">
          {(props) => (
            <select {...props} {...select('sort')}>
              <option value="">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          )}
        </Field>
      </form>

      <Loaded query={query}>
        {({ data, pagination }) => (
          <div aria-busy={query.loading} className={query.loading ? 'opacity-60' : ''}>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <p role="status" className="font-semibold">
                {pagination.total} {pagination.total === 1 ? 'item' : 'items'}
              </p>
              {filtered && (
                <button type="button" className="link cursor-pointer" onClick={() => setParams([])}>
                  Clear filters
                </button>
              )}
            </div>
            {data.length ? (
              <ItemGrid items={data} />
            ) : page > 1 && pagination.total > 0 ? (
              <Empty title="This page has no items">
                <button type="button" className="link cursor-pointer" onClick={() => apply(readFilters(params))}>
                  Go to the first page
                </button>
              </Empty>
            ) : (
              <Empty title={filtered ? 'No item matches these filters' : 'Nothing has been reported yet'}>
                {filtered ? 'Try fewer words or another category.' : 'Report the first item.'}
              </Empty>
            )}
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={(next) => {
                apply(readFilters(params), next);
                window.scrollTo(0, 0);
              }}
            />
          </div>
        )}
      </Loaded>
    </Page>
  );
}
