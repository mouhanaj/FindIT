import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import { useAuth } from '../auth';
import { ClaimList } from '../components/ClaimList';
import { ItemGrid } from '../components/items';
import { ProfileForm } from '../components/ProfileForm';
import { Empty, formatDate, Loaded, Page, Pagination } from '../components/ui';
import { useQuery, useTitle } from '../hooks';

export function DashboardPage() {
  useTitle('Dashboard');
  const { user, setUser } = useAuth();
  const [page, setPage] = useState(1);
  const userId = user?._id ?? '';
  const items = useQuery(`${userId}-${page}`, () => api.items({ userId, page, limit: 6 }));
  const claims = useQuery('claims', api.claims);

  if (!user) return null;

  return (
    <Page title={`Hello, ${user.fullName}`}>
      <div className="grid items-start gap-10 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section className="panel bg-wash">
          <h2 className="mb-1 text-xl">Your profile</h2>
          <p className="mb-5 text-sm text-muted">
            {user.role === 'ADMIN' ? 'Administrator' : 'Member'} since {formatDate(user.createdAt)}
          </p>
          <ProfileForm key={user._id + user.fullName + user.email} user={user} onSaved={setUser} />
        </section>

        <div className="grid min-w-0 gap-12">
          <section>
            <h2 className="mb-4 text-2xl">Your items</h2>
            <Loaded query={items}>
              {({ data, pagination }) =>
                data.length ? (
                  <>
                    <ItemGrid items={data} />
                    <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
                  </>
                ) : (
                  <Empty title="You have not reported anything">
                    <Link to="/items/new" className="link">
                      Report an item
                    </Link>
                  </Empty>
                )
              }
            </Loaded>
          </section>
          <section>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-2xl">Your claims</h2>
              <Link to="/claims" className="link">
                All claims
              </Link>
            </div>
            <Loaded query={claims}>
              {(all) => {
                const mine = all.filter((claim) => claim.userId?._id === user._id);
                return mine.length ? (
                  <ClaimList claims={mine.slice(0, 5)} onChange={claims.reload} />
                ) : (
                  <Empty title="You have not claimed anything" />
                );
              }}
            </Loaded>
          </section>
        </div>
      </div>
    </Page>
  );
}
