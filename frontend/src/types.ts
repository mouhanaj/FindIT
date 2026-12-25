export type Role = 'USER' | 'ADMIN';
export type ItemType = 'LOST' | 'FOUND';
export type ItemStatus = 'OPEN' | 'CLAIMED' | 'RESOLVED';
export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type User = {
  _id: string;
  fullName: string;
  email: string;
  role: Role;
  createdAt: string;
};

// The API sends an owner's e-mail only to people allowed to contact them
export type Person = { _id: string; fullName: string; email?: string };

export type Item = {
  _id: string;
  title: string;
  description: string;
  category: string;
  type: ItemType;
  location: string;
  image?: string | null;
  status: ItemStatus;
  userId: Person | null;
  createdAt: string;
};

export type ItemInput = Pick<Item, 'title' | 'description' | 'category' | 'type' | 'location'> & {
  image?: string | null;
};

export type Claim = {
  _id: string;
  description: string;
  status: ClaimStatus;
  userId: Person | null;
  itemId: Item | null;
  createdAt: string;
};

export type ItemPage = {
  data: Item[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
};

export type UserPage = { data: User[]; total: number; page: number; limit: number; totalPages: number };
