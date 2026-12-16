import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createMenuItem } from '../services/api';
import Icon from './Icon';

interface MenuFormProps {
  onCancel: () => void;
  onSuccess: () => void;
}

export default function MenuForm({ onCancel, onSuccess }: MenuFormProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState<File>();
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    if (!name) return setError('Enter a category name.');
    if (!image) return setError('Choose a category photo.');
    data.set('name', name);
    data.set('image', image);
    setError('');
    setLoading(true);
    try {
      await createMenuItem(data);
      dialog.current?.close();
      onSuccess();
    } catch {
      setError('Could not save this category. Check your connection and try again.');
      setLoading(false);
    }
  }

  function cancel() {
    if (loading) return;
    dialog.current?.close();
    onCancel();
  }

  return (
    <dialog ref={dialog} className="category-modal" aria-labelledby="category-title"
      onCancel={event => { event.preventDefault(); cancel(); }}>
      <form onSubmit={submit}>
        <header className="flex items-center justify-between">
          <h2 id="category-title" className="text-xl font-bold tracking-tight">Add category</h2>
          <button type="button" className="rounded-lg p-2 hover:bg-stone-100" aria-label="Close" disabled={loading} onClick={cancel}>
            <Icon name="close" />
          </button>
        </header>
        <label className="block text-sm font-semibold">
          Category name
          <input name="name" autoComplete="off" required disabled={loading} placeholder="e.g. Sandwiches"
            className="mt-2 block w-full rounded-xl border border-stone-300 px-3 py-3 text-base font-normal" />
        </label>
        <div>
          <label htmlFor="category-photo" className="text-sm font-semibold">Category photo</label>
          <label className="category-drop">
            <input id="category-photo" type="file" accept="image/*" disabled={loading}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
              onChange={event => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
                  setImage(undefined);
                  setError('Choose an image up to 10 MB.');
                  return;
                }
                setError('');
                setImage(file);
              }} />
            {image && preview ? <img src={preview} alt="" className="size-16 rounded-lg object-cover" /> :
              <span className="rounded-xl bg-orange-100 p-3 text-orange-800"><Icon name="upload" /></span>}
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-orange-900">{image ? 'Change photo' : 'Choose a photo'}</span>
              <span className="mt-1 block truncate text-xs text-stone-600">{image?.name || 'Drag here or browse up to 10 MB'}</span>
            </span>
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <footer className="flex justify-end gap-3 border-t border-stone-200 pt-4">
          <button type="button" disabled={loading} className="counter-button hover:bg-stone-100" onClick={cancel}>Cancel</button>
          <button disabled={loading} className="counter-button counter-button-primary">{loading ? 'Saving…' : 'Create category'}</button>
        </footer>
      </form>
    </dialog>
  );
}
