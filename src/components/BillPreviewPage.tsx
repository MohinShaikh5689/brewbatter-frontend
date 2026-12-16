import { useState } from 'react';
import type { OrderDetails } from '../services/api';
import BillTemplate, { type ReviewPlatform } from './BillTemplate';
import KOTTemplate from './KOTTemplate';

export default function ReceiptPreview({ kitchen = false }: { kitchen?: boolean }) {
  const [order] = useState<OrderDetails | null>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(kitchen ? 'kotOrderData' : 'billOrderData') || 'null');
    } catch {
      return null;
    }
  });
  const online = ['Jedlo','Crisfood'].includes(new URLSearchParams(location.search).get('platform') || '');
  const [platform, setPlatform] = useState<ReviewPlatform>(
    new URLSearchParams(location.search).get('platform') === 'Crisfood' ? 'Crisfood' : 'Jedlo'
  );
  return (
    <main>
      <div className="flex flex-wrap items-center justify-center gap-3 p-4 print:hidden">
        {online && !kitchen && <select aria-label="Review platform" className="counter-button counter-button-quiet" value={platform}
          onChange={event => setPlatform(event.target.value as ReviewPlatform)}>
          <option>Jedlo</option><option>Crisfood</option>
        </select>}
        {order && <button className="counter-button counter-button-primary" onClick={() => window.print()}>Print {kitchen ? 'kitchen ticket' : online ? 'note' : 'bill'}</button>}
        <a href="/" className="counter-button counter-button-quiet">Back to counter</a>
      </div>
      {order ? <div className="thermal-preview">{kitchen ? <KOTTemplate order={order} /> : <BillTemplate order={order} platform={online ? platform : null} />}</div>
        : <p className="text-center">Open this preview from a completed order.</p>}
    </main>
  );
}
