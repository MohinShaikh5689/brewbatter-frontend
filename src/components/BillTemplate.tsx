import { reviewImage, reviewLink } from '../services/review';
import type { OrderDetails } from '../services/api';
import './thermal.css';

export type ReviewPlatform = 'Jedlo' | 'Crisfood';

export default function BillTemplate({ order, platform }: { order: OrderDetails; platform: ReviewPlatform | null }) {
  if (platform) return (
    <article className="thermal-slip">
      <header><h1>BrewBatter</h1><p className="receipt-tagline">Coffee · Shakes · Bites · Desserts</p></header>
      <footer>
        <h2>Thank you, {order.customerName}!</h2>
        <p>We hope you enjoyed your order.</p>
        <p>Share your feedback on <strong>{platform}</strong>.</p>
      </footer>
    </article>
  );
  const subtotal = order.orderItems.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  return (
    <article className="thermal-slip">
      <header>
        <h1>BrewBatter</h1>
        <p className="receipt-tagline">Coffee · Shakes · Bites · Desserts</p>
        <p>Gaibi Nagar, opposite Amjadiya School, Bhiwandi</p>
        <p>{import.meta.env.VITE_CONTACT_NUMBER || '7304621356'}</p>
      </header>
      <section>
        <strong>Bill #{order.id.slice(0, 8).toUpperCase()}</strong>
        <p>{new Date(order.created_at).toLocaleString('en-IN')}</p>
        <p>{order.customerName}</p>
        <p>{order.phone}</p>
      </section>
      <section>
        {order.orderItems.map(item => (
          <div className="thermal-item" key={item.id}>
            <strong>{item.itemName}</strong>
            <div className="thermal-row"><span>{item.quantity} × ₹{item.unit_price}</span><b>₹{item.unit_price * item.quantity}</b></div>
          </div>
        ))}
      </section>
      <section className="thermal-item">
        <div className="thermal-row"><span>Subtotal</span><span>₹{subtotal}</span></div>
        {!!order.discount && <div className="thermal-row"><span>Discount</span><span>−₹{order.discount}</span></div>}
        <div className="thermal-row thermal-total"><b>Total</b><b>₹{order.total_amount}</b></div>
      </section>
      <footer className="thermal-item">
        <h2>Thank you!</h2>
        <p>We hope you enjoyed your order.</p>
        <p>Review us on Google</p>
        <a href={reviewLink}><img src={reviewImage} alt="Scan to review BrewBatter on Google" style={{width:'33mm', margin:'auto', imageRendering:'pixelated'}} /></a>
      </footer>
    </article>
  );
}
