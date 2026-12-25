import { Link } from 'react-router';
import { api } from '../api';
import { useAuth } from '../auth';
import { ClaimList } from '../components/ClaimList';
import { Empty, Loaded, Page } from '../components/ui';
import { useQuery, useTitle } from '../hooks';

export function ClaimsPage() {
  useTitle('Claims');
  const { user } = useAuth();
  const query = useQuery('claims', api.claims);

  return (
    <Page title="Claims" intro="Approve or reject claims on your items, and follow the ones you sent.">
      <Loaded query={query}>
        {(claims) => {
          // Admins receive every claim from the API; this page keeps to their own
          const received = claims.filter((claim) => claim.itemId?.userId?._id === user?._id);
          const sent = claims.filter((claim) => claim.userId?._id === user?._id);
          return (
            <div className="grid items-start gap-10 lg:grid-cols-2">
              <section>
                <h2 className="mb-4 text-2xl">On your items ({received.length})</h2>
                {received.length ? (
                  <ClaimList claims={received} onChange={query.reload} />
                ) : (
                  <Empty title="Nobody has claimed your items yet" />
                )}
              </section>
              <section>
                <h2 className="mb-4 text-2xl">Sent by you ({sent.length})</h2>
                {sent.length ? (
                  <ClaimList claims={sent} onChange={query.reload} />
                ) : (
                  <Empty title="You have not claimed anything">
                    <Link to="/items" className="link">
                      Browse items
                    </Link>
                  </Empty>
                )}
              </section>
            </div>
          );
        }}
      </Loaded>
    </Page>
  );
}
