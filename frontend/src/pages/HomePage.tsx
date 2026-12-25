import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { useAuth } from '../auth';
import { HeroArt } from '../components/HeroArt';
import { ItemGrid } from '../components/items';
import { Empty, Loaded } from '../components/ui';
import { useQuery, useTitle } from '../hooks';
import type { ItemType } from '../types';

export function HomePage() {
  useTitle('Lost and found');
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = search.trim();
    void navigate(text ? `/items?${new URLSearchParams({ search: text })}` : '/items');
  }

  return (
    <>
      <section className="border-b-2 border-ink bg-sign">
        <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 pt-10 sm:px-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:pt-14">
          <div className="min-w-0 pb-2 md:pb-14">
            <h1 className="text-4xl sm:text-5xl">Get lost things back to their owners</h1>
            <p className="mt-4 max-w-md text-lg">
              Search what people have found, or report what you lost. Owners review each claim before an item is returned.
            </p>
            <form role="search" onSubmit={submit} className="mt-7 flex max-w-lg flex-wrap gap-2">
              <label htmlFor="home-search" className="sr-only">
                Search items
              </label>
              <input
                id="home-search"
                type="search"
                className="field min-w-0 flex-1 basis-52 border-2 border-ink"
                placeholder="Backpack, keys, student card…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Search items
              </button>
            </form>
            <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/items/new?type=LOST" className="link">
                Report a lost item
              </Link>
              <Link to="/items/new?type=FOUND" className="link">
                Report a found item
              </Link>
            </p>
          </div>
          <HeroArt />
        </div>
      </section>

      {user ? (
        <>
          <RecentItems type="FOUND" title="Recently found" />
          <RecentItems type="LOST" title="Recently lost" />
        </>
      ) : (
        !loading && <Welcome />
      )}
    </>
  );
}

function RecentItems({ type, title }: { type: ItemType; title: string }) {
  const query = useQuery(`recent-${type}`, () => api.items({ type, status: 'OPEN', limit: 3 }));
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 last:pb-14 sm:px-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-2xl">{title}</h2>
        <Link to={`/items?type=${type}`} className="link">
          See all {type === 'LOST' ? 'lost' : 'found'} items
        </Link>
      </div>
      <Loaded query={query}>
        {({ data }) =>
          data.length ? (
            <ItemGrid items={data} />
          ) : (
            <Empty title={`No open ${type === 'LOST' ? 'lost' : 'found'} items right now`}>
              <Link to={`/items/new?type=${type}`} className="link">
                Report one
              </Link>
            </Empty>
          )
        }
      </Loaded>
    </section>
  );
}

function Welcome() {
  const steps = [
    ['Report', 'Describe the item, where it was lost or found, and add a picture link if you have one.'],
    ['Claim', 'Recognise something? Explain how you know it. Only the person who posted it and administrators can read your claim.'],
    ['Return', 'Once your claim is approved, you get the contact e-mail and arrange the return together.'],
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-lg bg-ink p-6 text-white sm:p-8">
        <div className="min-w-0">
          <h2 className="text-2xl">Log in to see the latest items</h2>
          <p className="mt-2 max-w-prose">Listings are visible to registered members only.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/register" className="btn border-white bg-sign text-ink hover:bg-white">
            Create an account
          </Link>
          <Link to="/login" className="btn border-white bg-ink text-white hover:bg-[#3a3832]">
            Log in
          </Link>
        </div>
      </div>
      <h2 className="mt-12 text-2xl">How an item gets back</h2>
      <dl className="mt-5 grid gap-6 md:grid-cols-3">
        {steps.map(([name, text]) => (
          <div key={name} className="border-t-4 border-ink pt-3">
            <dt className="text-lg font-bold">{name}</dt>
            <dd className="mt-1 text-muted">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
