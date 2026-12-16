import { useState } from 'react';

const artworkNames = [
  'Combos', 'Fries', 'Momos (6 pcs)', 'Pizza',
  'Burgers & Zingers', 'Nuggets & Popcorns', 'Cheese Balls (6 pcs)', 'Waffles',
  'Brownie & Desserts', 'Bowl Cake', 'Milkshakes', 'Frappes',
  'Alcohol-Free Mojitos', 'Cold Coffee',
];

export default function MenuArtwork({ name, src }: { name: string; src?: string }) {
  const [failedSrc, setFailedSrc] = useState('');
  const index = artworkNames.indexOf(name);

  if (src && src !== failedSrc) {
    return <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} className="aspect-square w-full object-cover" />;
  }

  const cell = index < 0 ? 15 : index;
  return (
    <div
      aria-hidden="true"
      className="aspect-square w-full overflow-hidden bg-[#ead5b7]"
    >
      <div
        className="relative top-1/2 aspect-square w-full -translate-y-1/2"
        style={{
          backgroundImage: 'url(/assets/menu-art.jpg)',
          backgroundSize: '400% 400%',
          backgroundPosition: `${(cell % 4) * 100 / 3}% ${Math.floor(cell / 4) * 100 / 3}%`,
        }}
      />
    </div>
  );
}
