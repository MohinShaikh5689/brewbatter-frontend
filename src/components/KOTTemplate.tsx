import type { OrderDetails } from '../services/api';
import './thermal.css';

export default function KOTTemplate({ order }: { order: OrderDetails }) {
  return (
    <article className="thermal-slip kitchen-slip">
      <header>
        <strong>BrewBatter · Kitchen ticket</strong>
        <h1>#{order.id.slice(0, 8).toUpperCase()}</h1>
        <p>{new Date(order.created_at).toLocaleString('en-IN')}</p>
        <p>{order.customerName}</p>
      </header>
      <section>
        {order.orderItems.map(item => (
          <div className="thermal-item thermal-row" key={item.id}>
            <b>{item.quantity}×</b><strong>{item.itemName}</strong>
          </div>
        ))}
      </section>
    </article>
  );
}
