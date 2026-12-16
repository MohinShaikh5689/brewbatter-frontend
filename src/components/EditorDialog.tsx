import { useEffect, useRef, type ReactNode } from 'react';
import Icon from './Icon';

export default function EditorDialog({ children, label, onCancel }: {
  children: ReactNode;
  label: string;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={label} className="category-modal editor-modal"
      onCancel={event => { event.preventDefault(); onCancel(); }}>
      <button type="button" className="absolute right-4 top-4 rounded-lg p-2 hover:bg-stone-100"
        aria-label="Close" onClick={onCancel}><Icon name="close" /></button>
      {children}
    </dialog>
  );
}
