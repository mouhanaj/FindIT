import { Link } from 'react-router';
import { Empty, Page } from '../components/ui';
import { useTitle } from '../hooks';

export function NotFoundPage() {
  useTitle('Page not found');
  return (
    <Page title="Page not found">
      <Empty title="This address does not match any page">
        <Link to="/" className="link">
          Go to the home page
        </Link>
      </Empty>
    </Page>
  );
}
