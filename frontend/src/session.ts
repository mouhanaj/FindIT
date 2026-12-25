// The token lives in sessionStorage: it survives a reload, but not closing the tab.
const KEY = 'findit.session';

export type Session = { token: string; userId: string };

export function readSession(): Session | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null;
    return session?.token && session.userId ? session : null;
  } catch {
    return null;
  }
}

export function writeSession(session: Session | null) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
  else sessionStorage.removeItem(KEY);
}
