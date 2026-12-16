import type { OrderDetails } from './api';
import type { ReviewPlatform } from '../components/BillTemplate';

export type Slip = 'both' | 'bill' | 'kitchen';
const width = 32;
const rule = '-'.repeat(width);

function wrap(value: string) {
  const words = value.normalize('NFKD').replace(/[^ -~]/g, ' ').trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (let word of words) {
    if (current && current.length + word.length + 1 > width) {
      lines.push(current);
      current = '';
    }
    while (word.length > width) {
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    current = current ? current + ' ' + word : word;
  }
  if (current) lines.push(current);
  return lines;
}

function center(value: string) {
  return wrap(value).map(line => ' '.repeat(Math.floor((width - line.length) / 2)) + line);
}

function amount(label: string, value: number) {
  const price = 'Rs ' + value;
  return label + ' '.repeat(Math.max(1, width - label.length - price.length)) + price;
}

export function formatSlips(order: OrderDetails, platform: ReviewPlatform | null, slip: Slip, contact: string) {
  const id = order.id.slice(0, 8).toUpperCase();
  const date = new Date(order.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const details = [...wrap(date), ...wrap(order.customerName)];
  const bill = [...center('BREWBATTER'), '[[BREW_TAGLINE]]',
    ...center('Gaibi Nagar, opposite Amjadiya School, Bhiwandi'), ...center(contact),
    rule, 'Bill #' + id, ...details, ...wrap(order.phone), rule];
  const kitchen = [...center('BREWBATTER'), ...center('KITCHEN TICKET #' + id), ...details, rule];
  let subtotal = 0;
  for (const item of order.orderItems) {
    const total = item.quantity * item.unit_price;
    subtotal += total;
    bill.push(...wrap(item.itemName), amount(item.quantity + ' x ' + item.unit_price, total));
    kitchen.push(...wrap(item.quantity + ' x ' + item.itemName));
  }
  bill.push(rule, amount('Subtotal', subtotal));
  if (order.discount) bill.push(amount('Discount', -order.discount));
  bill.push(amount('TOTAL', order.total_amount), rule, ...center('THANK YOU!'),
    ...center('We hope you enjoyed your order.'),
    ...center('Review us on Google'), '[[BREW_GOOGLE_QR]]');
  if (platform) {
    bill.splice(2, bill.length, rule, ...center('Thank you, ' + order.customerName + '!'),
      ...center('We hope you enjoyed your order.'), ...center('Share your feedback on ' + platform + '.'), rule);
  }
  kitchen.push(rule);
  if (slip === 'bill') return bill.join('\n');
  if (slip === 'kitchen') return kitchen.join('\n');
  return [...bill, '', '', '', '', '', ...kitchen].join('\n');
}

export async function printUsb(order: OrderDetails, platform: ReviewPlatform | null, slip: Slip) {
  const text = formatSlips(order, platform, slip, import.meta.env.VITE_CONTACT_NUMBER || '7304621356');
  const response = await fetch('http://127.0.0.1:17858/receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(18000),
  });
  if (response.status !== 204) throw new Error('USB print failed');
}
