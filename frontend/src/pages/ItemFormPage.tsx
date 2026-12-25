import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, ItemImage } from '../components/items';
import { useToast } from '../components/Toast';
import { ErrorNotice, Field, Loaded, Page, TextField } from '../components/ui';
import { useQuery, useTitle } from '../hooks';
import type { Item, ItemInput, ItemType } from '../types';

export function ItemFormPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  useTitle(id ? 'Edit item' : 'Report an item');

  if (id) return <EditItem id={id} />;

  const type: ItemType = params.get('type') === 'FOUND' ? 'FOUND' : 'LOST';
  return (
    <Page title="Report an item" intro="Give enough detail to recognise it, but keep one private detail to check claims with.">
      <ItemForm key={type} initial={{ title: '', description: '', category: '', type, location: '', image: '' }} />
    </Page>
  );
}

function EditItem({ id }: { id: string }) {
  const { user } = useAuth();
  const query = useQuery(id, () => api.item(id));
  return (
    <Page title="Edit item">
      <Loaded query={query}>
        {(item) =>
          item.userId?._id === user?._id || user?.role === 'ADMIN' ? (
            <ItemForm key={item._id} id={id} initial={item} />
          ) : (
            <ErrorNotice message="Only the person who posted this item can edit it." />
          )
        }
      </Loaded>
    </Page>
  );
}

function ItemForm({ id, initial }: { id?: string; initial: ItemInput | Item }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    title: initial.title,
    description: initial.description,
    category: initial.category,
    type: initial.type,
    location: initial.location,
    image: initial.image ?? '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Items created directly through the API can use any category
  const categories =
    !initial.category || CATEGORIES.includes(initial.category) ? CATEGORIES : [initial.category, ...CATEGORIES];

  const field = (name: 'title' | 'description' | 'category' | 'location' | 'image') => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const image = form.image.trim();
    try {
      if (id) {
        await api.updateItem(id, { ...form, image: image || null });
        toast('Changes saved.');
        void navigate(`/items/${id}`);
      } else {
        const item = await api.createItem({ ...form, image: image || undefined });
        toast('Your item is published.');
        void navigate(`/items/${item._id}`);
      }
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form onSubmit={submit} className="grid gap-5">
        {error && (
          <p role="alert" className="rounded-md border-2 border-lost p-3 font-semibold text-lost">
            {error}
          </p>
        )}
        <fieldset>
          <legend className="mb-1 font-semibold">What happened?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(['LOST', 'FOUND'] as const).map((type) => (
              <label
                key={type}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-2 px-4 py-2 font-semibold ${form.type === type ? 'border-ink bg-sign' : 'border-line'}`}
              >
                <input type="radio" name="type" value={type} checked={form.type === type} onChange={() => setForm({ ...form, type })} className="size-4 accent-ink" />
                {type === 'LOST' ? 'I lost this item' : 'I found this item'}
              </label>
            ))}
          </div>
        </fieldset>
        <TextField label="Title" required maxLength={120} placeholder="Blue backpack" {...field('title')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category">
            {(props) => (
              <select required {...props} {...field('category')}>
                <option value="" disabled>
                  Choose a category
                </option>
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            )}
          </Field>
          <TextField label={form.type === 'LOST' ? 'Where you last had it' : 'Where you found it'} required maxLength={120} placeholder="Main library, 2nd floor" {...field('location')} />
        </div>
        <Field label="Description">
          {(props) => <textarea required maxLength={2000} rows={5} placeholder="Brand, colour, size, and when it happened" {...props} {...field('description')} />}
        </Field>
        <TextField label="Picture link (optional)" type="url" maxLength={2048} pattern="https?://.+" title="A link starting with http:// or https://" placeholder="https://…" hint="Paste the address of a picture that is already online." {...field('image')} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : id ? 'Save changes' : 'Publish item'}
          </button>
          <Link to={id ? `/items/${id}` : '/items'} className="btn">
            Cancel
          </Link>
        </div>
      </form>
      <aside aria-label="Picture preview" className="hidden overflow-hidden rounded-lg border border-line lg:block">
        <ItemImage item={{ ...form, category: form.category || 'No picture', title: 'Picture preview' }} className="h-56 w-full" />
        <p className="p-3 text-sm text-muted">Without a picture, the category is shown instead.</p>
      </aside>
    </div>
  );
}
