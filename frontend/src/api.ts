import { readSession } from './session';
import type {
  Claim,
  ClaimStatus,
  Item,
  ItemInput,
  ItemPage,
  ItemStatus,
  User,
  UserPage,
} from './types';

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';

// AuthProvider listens to this to sign the user out when the API refuses the token
export const SESSION_EXPIRED = 'findit:session-expired';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = readSession()?.token;
  let response: Response;

  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'The FindIt server cannot be reached. Check that it is running, then try again.');
  }

  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;

  // A refused token, as opposed to a wrong password on the login form
  if (response.status === 401 && token) {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
    throw new ApiError(401, 'Your session has ended. Please log in again.');
  }
  if (response.status === 429) {
    throw new ApiError(429, 'Too many attempts. Wait a minute, then try again.');
  }

  // Validation errors arrive as a list of messages
  const message = (data as { message?: string | string[] } | null)?.message;
  throw new ApiError(
    response.status,
    (Array.isArray(message) ? message.join('. ') : message) || 'Something went wrong. Please try again.',
  );
}

export type ItemQuery = Partial<
  Record<'search' | 'category' | 'location' | 'type' | 'status' | 'sort' | 'userId', string>
> & { page?: number; limit?: number };

function queryString(query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return params.size ? `?${params}` : '';
}

export type Credentials = { email: string; password: string };
export type Registration = Credentials & { fullName: string };
export type Profile = Pick<User, 'fullName' | 'email'>;

export const api = {
  register: (body: Registration) => request<User>('POST', '/auth/register', body),
  login: (body: Credentials) =>
    request<{ access_token: string; user: { id: string } }>('POST', '/auth/login', body),

  users: (page: number) => request<UserPage>('GET', `/users${queryString({ page, limit: 10 })}`),
  user: (id: string) => request<User>('GET', `/users/${id}`),
  createUser: (body: Registration) => request<User>('POST', '/users', body),
  updateUser: (id: string, body: Profile) => request<User>('PATCH', `/users/${id}`, body),
  deleteUser: (id: string) => request<unknown>('DELETE', `/users/${id}`),

  items: (query: ItemQuery) => request<ItemPage>('GET', `/items${queryString(query)}`),
  item: (id: string) => request<Item>('GET', `/items/${encodeURIComponent(id)}`),
  createItem: (body: ItemInput) => request<{ _id: string }>('POST', '/items', body),
  updateItem: (id: string, body: ItemInput) => request<unknown>('PATCH', `/items/${id}`, body),
  setItemStatus: (id: string, status: ItemStatus) => request<unknown>('PATCH', `/items/${id}`, { status }),
  deleteItem: (id: string) => request<unknown>('DELETE', `/items/${id}`),

  claims: () => request<Claim[]>('GET', '/claims'),
  createClaim: (itemId: string, description: string) =>
    request<unknown>('POST', '/claims', { itemId, description }),
  setClaimStatus: (id: string, status: Exclude<ClaimStatus, 'PENDING'>) =>
    request<unknown>('PATCH', `/claims/${id}`, { status }),
  deleteClaim: (id: string) => request<unknown>('DELETE', `/claims/${id}`),
};
