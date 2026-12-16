import { type Category } from '../services/api';
import MenuArtwork from './MenuArtwork';

export default function CategoryCard({ category, onClick }: { category: Category; onClick: () => void }) {
  return (
    <button type="button" className="counter-card flex h-full w-full flex-col text-left" onClick={onClick}>
      <div className="aspect-[4/3] w-full overflow-hidden">
        <MenuArtwork name={category.name} src={category.image_url} />
      </div>
      <span className="flex w-full flex-1 items-center justify-between gap-2 p-3 sm:p-4">
        <span className="text-sm font-semibold text-[var(--charcoal)] sm:text-base">{category.name}</span>
        <span aria-hidden="true" className="shrink-0 text-[#506951]">&rarr;</span>
      </span>
    </button>
  );
}
