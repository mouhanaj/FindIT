import { useState } from 'react';
import { Link } from 'react-router';
import type { Item } from '../types';
import { formatDate, StatusBadge, TypeTag } from './ui';

export const CATEGORIES = [
  'Bags',
  'Keys',
  'Phones',
  'Electronics',
  'Documents',
  'Clothing',
  'Accessories',
  'Books',
  'Other',
];

// Items without a picture, or whose picture no longer loads, show their category
export function ItemImage({ item, className = '' }: { item: Pick<Item, 'image' | 'title' | 'category' | 'type'>; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (item.image && item.image !== broken) {
    return (
      <img
        src={item.image}
        alt={item.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(item.image ?? null)}
        className={`bg-wash object-cover ${className}`}
      />
    );
  }
  return (
    <div className={`flex items-center justify-center overflow-hidden bg-wash p-4 ${className}`}>
      <span className={`truncate text-2xl font-extrabold ${item.type === 'LOST' ? 'text-lost' : 'text-found'}`}>
        {item.category}
      </span>
    </div>
  );
}

export function ItemGrid({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-5">
      {items.map((item) => (
        <li key={item._id} className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line hover:border-ink">
          <ItemImage item={item} className="h-40 w-full" />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <TypeTag type={item.type} />
              <StatusBadge status={item.status} />
            </div>
            <h3 className="line-clamp-2 text-lg break-words">
              {/* The link covers the whole card */}
              <Link to={`/items/${item._id}`} className="after:absolute after:inset-0">
                {item.title}
              </Link>
            </h3>
            <p className="line-clamp-2 break-words text-muted">{item.description}</p>
            <p className="mt-auto pt-2 text-sm break-words text-muted">
              {item.location} · {formatDate(item.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
