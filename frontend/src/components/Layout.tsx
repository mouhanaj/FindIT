import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth';

const navLink = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center border-b-4 px-1 font-semibold ${isActive ? 'border-sign' : 'border-transparent hover:border-line'}`;

export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      <header className="border-b-2 border-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 py-2 sm:px-6">
          <Link to="/" className="flex min-h-11 items-center gap-2 text-2xl font-extrabold" style={{ fontStretch: '115%' }}>
            <img src="/favicon.svg" alt="" className="size-8" />
            FindIt
          </Link>
          <button
            type="button"
            className="btn btn-small ml-auto lg:hidden"
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? 'Close menu' : 'Menu'}
          </button>
          <nav
            id="main-nav"
            aria-label="Main"
            className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 py-3 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:gap-6 lg:py-0`}
          >
            {user ? (
              <>
                <NavLink to="/items" className={navLink}>
                  Browse items
                </NavLink>
                <NavLink to="/claims" className={navLink}>
                  Claims
                </NavLink>
                <NavLink to="/dashboard" className={navLink}>
                  Dashboard
                </NavLink>
                {user.role === 'ADMIN' && (
                  <NavLink to="/admin" className={navLink}>
                    Admin
                  </NavLink>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-2 lg:ml-auto lg:pt-0">
                  <Link to="/items/new" className="btn btn-primary btn-small">
                    Report an item
                  </Link>
                  <button type="button" className="btn btn-small" onClick={logout}>
                    Log out
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                <Link to="/login" className="btn btn-small">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-small">
                  Create an account
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>
      <main id="content" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t-2 border-ink bg-wash">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted sm:px-6">
          FindIt is a university project. Hand valuable items and identity documents to your local lost property office too.
        </p>
      </footer>
    </div>
  );
}
