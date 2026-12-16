const paths = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6',
  sales: 'M4 4v16h16M8 15v2m4-6v6m4-10v10',
  inventory: 'M3 8l9-5 9 5v9l-9 5-9-5V8Zm0 0 9 5m9-5-9 5m0 0v9',
  cart: 'M2 3h3l2 11h12l2-8H6m2 13h.01m10 0h.01',
  close: 'm6 6 12 12M18 6 6 18',
  back: 'm12 19-7-7 7-7M5 12h14',
  edit: 'm4 16-1 5 5-1L21 7l-4-4L4 16Zm11-11 4 4',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v7m4-7v7',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  plus: 'M12 5v14M5 12h14',
  recipe: 'M6 3h12v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 5h6m-6 4h6',
  check: 'm5 12 5 5 9-10',
} as const;

export type IconName = keyof typeof paths;

export default function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
