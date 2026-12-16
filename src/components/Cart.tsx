import { printUsb, type Slip } from '../services/thermal';
import { createPortal } from 'react-dom';
import BillTemplate, { type ReviewPlatform } from './BillTemplate';
import KOTTemplate from './KOTTemplate';
import type { OrderDetails } from '../services/api';
import Icon from './Icon';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { createOrder, type OrderItem } from '../services/api';

export default function Cart() {
  const { isOpen, setIsOpen } = useCart();
  const [checkoutError, setCheckoutError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [isOpen]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completed, setCompleted] = useState<OrderDetails | null>(null);
  const orderSuccess = !!completed;
  const [platform, setPlatform] = useState<ReviewPlatform>('Jedlo');
  const [card, setCard] = useState<ReviewPlatform | null>(null);
  const [previewError, setPreviewError] = useState(false);

  const [printing, setPrinting] = useState(false);
  const [printStatus, setPrintStatus] = useState('');

  async function sendToPrinter(order: OrderDetails, slip: Slip, selectedCard = card) {
    setPrinting(true);
    setPrintStatus('Sending to EC58?');
    try {
      await printUsb(order, selectedCard, slip);
      setPrintStatus('Sent to EC58.');
    } catch {
      setPrintStatus('USB print unconfirmed. Check the paper and Start-EC58 window before retrying.');
    } finally {
      setPrinting(false);
    }
  }

  const [showCheckoutForm, setShowCheckoutForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [discount, setDiscount] = useState('');
  const { items, orderMode, setOrderMode, removeFromCart, updateQuantity, clearCart, getTotalPrice, getTotalItems, getItemPrice } = useCart();

  const discountPercent = Number(discount);
  const validDiscount = Number.isFinite(discountPercent) && discountPercent >= 0 && discountPercent <= 100;
  // Orders and receipts store whole rupees.
  const discountAmount = validDiscount ? Math.round(getTotalPrice() * discountPercent / 100) : 0;
  const finalTotal = Math.max(0, getTotalPrice() - discountAmount);

  const handleCheckout = async () => {
    if (!validDiscount || isProcessing) return;
    setCheckoutError('');
    setIsProcessing(true);
    try {
      // Format cart items to order format
      const orderItems: OrderItem[] = items.map((item) => ({
        ...(item.type === 'item' ? { itemId: item.id } : { addonId: item.id }),
        quantity: item.quantity,
        price: getItemPrice(item),
        name: item.name,
      }));

      const orderDataPayload = {
        customerName,
        phone,
        items: orderItems,
        discount: discountAmount || undefined,
      };

      const response = await createOrder(orderDataPayload);
      setCompleted(response.order);
      const selectedCard = orderMode === 'online' ? platform : null;
      setCard(selectedCard);
      void sendToPrinter(response.order, 'both', selectedCard);
      try {
        const payload = JSON.stringify(response.order);
        sessionStorage.setItem('billOrderData', payload);
        sessionStorage.setItem('kotOrderData', payload);
        setPreviewError(false);
      } catch {
        setPreviewError(true);
      }
      clearCart();
      setCustomerName('');
      setPhone('');
      setDiscount('');
      setShowCheckoutForm(false);


    } catch (error) {
      console.error('Order failed:', error);
      setCheckoutError('Could not place the order. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  const handleCartClose = () => {
    setIsOpen(false);
    setCompleted(null);
    requestAnimationFrame(() => trigger.current?.focus());
  };

  if (!isOpen && getTotalItems() > 0) {
    return (
      <button
        ref={trigger}
        onClick={() => setIsOpen(true)}
        className="cart-trigger fixed bottom-4 right-4 z-40 rounded-full bg-[var(--accent)] px-5 py-3.5 font-semibold text-white shadow-xl transition hover:bg-[#573423] sm:bottom-6 sm:right-6"
      >
        <span className="inline-flex items-center gap-2"><Icon name="cart" className="size-4 shrink-0" /> Cart ({getTotalItems()}) &middot; &#8377;{getTotalPrice()}</span>
      </button>
    );
  }

  if (!isOpen) return null;

  return (
    <>
    {completed && createPortal(
      <div className="checkout-print hidden">
        <BillTemplate order={completed} platform={card} />
        <KOTTemplate order={completed} />
      </div>, document.body
    )}
    <dialog ref={dialog} onCancel={event => { if (isProcessing || printing) event.preventDefault(); }} className="cart-dialog" aria-labelledby="cart-title" onClose={handleCartClose}>
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <h2 id="cart-title" className="text-xl font-semibold">Current order</h2>
          <button
            disabled={isProcessing || printing} onClick={handleCartClose} aria-label="Close cart"
            className="rounded-lg p-2.5 text-[#503729] hover:bg-[#f3ebe0]"
          ><Icon name="close" className="size-4 shrink-0" /></button>
        </div>

        {/* Order Mode Toggle */}
        <div className="px-6 py-3 border-b border-[#d9dcd0] bg-stone-100">
          <div className="flex items-center justify-center gap-4">
            <span className="text-sm font-medium text-gray-700">Order Mode:</span>
            <div className="flex bg-white rounded-lg border border-gray-300 overflow-hidden">
              <button
                disabled={isProcessing || orderSuccess} aria-pressed={orderMode === 'offline'} onClick={() => setOrderMode('offline')}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  orderMode === 'offline'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                Offline
              </button>
              <button
                disabled={isProcessing || orderSuccess} aria-pressed={orderMode === 'online'} onClick={() => setOrderMode('online')}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  orderMode === 'online'
                    ? 'bg-green-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                Online
              </button>
            </div>
          </div>
        </div>

        {/* Cart Items */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {orderSuccess ? (
            <div role="status" className="py-10 text-center">
              <p className="text-green-600 text-xl font-bold">Order placed</p>
              <p className="mt-3 text-sm">{printStatus}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" disabled={printing} className="counter-button counter-button-primary" onClick={() => sendToPrinter(completed, 'bill')}>{card ? 'Reprint note' : 'Reprint bill'}</button>
                <button type="button" disabled={printing} className="counter-button counter-button-quiet" onClick={() => sendToPrinter(completed, 'kitchen')}>Reprint kitchen ticket</button>
                <button type="button" disabled={printing} className="counter-button counter-button-quiet" onClick={() => window.print()}>Browser print both</button>
              </div>
              {!previewError && <div className="mt-4 flex flex-wrap justify-center gap-3">
                <a href={'/bill-preview?platform=' + (card || 'offline')} target="_blank" rel="opener" className="rounded-lg bg-[var(--accent)] px-4 py-2 text-white">{card ? 'Open note' : 'Open bill'}</a>
                <a href="/kot-preview" target="_blank" rel="opener" className="rounded-lg border border-[#d9c8b2] px-4 py-2">Open kitchen ticket</a>
              </div>}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 text-lg">Current order is empty</p>
              <button type="button" className="mt-3 font-semibold underline" onClick={handleCartClose}>Continue browsing</button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-stone-100 p-3">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-20 h-20 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{item.name}</h3>
                    <div className="flex items-center gap-2">
                      <p className="text-amber-700 font-bold">₹{getItemPrice(item)}</p>
                      {orderMode === 'online' && item.onlinePrice !== undefined && item.onlinePrice !== item.price && (
                        <span className="text-xs text-gray-400 line-through">₹{item.price}</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 uppercase">{item.type}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      aria-label={`Decrease quantity of ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold w-8 h-8 rounded"
                    >
                      −
                    </button>
                    <span className="font-bold w-8 text-center">{item.quantity}</span>
                    <button
                      aria-label={`Increase quantity of ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold w-8 h-8 rounded"
                    >
                      +
                    </button>
                  </div>
                  <button
                    aria-label={`Remove ${item.name}`} onClick={() => removeFromCart(item.id)}
                    className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                  ><Icon name="trash" className="size-4 shrink-0" /></button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && !orderSuccess && (
          <div className="max-h-[65dvh] overflow-y-auto border-t border-[#e9decd] bg-[#fcfaf6] p-4 sm:p-6">
            {!showCheckoutForm ? (
              <>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-xl font-bold text-gray-800">Total:</span>
                  <span className="text-2xl font-bold text-amber-700">₹{getTotalPrice()}</span>
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={clearCart}
                    disabled={isProcessing}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 disabled:bg-gray-200 text-gray-800 font-bold py-3 rounded-lg transition"
                  >
                    Clear Cart
                  </button>
                  <button
                    onClick={() => setShowCheckoutForm(true)}
                    disabled={isProcessing}
                    className="counter-button counter-button-primary flex-1"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                {orderMode === 'online' && <label className="block text-sm font-semibold">Thank-you card
                  <select className="mt-1 block w-full rounded-lg border border-stone-300 bg-white p-2" value={platform}
                    disabled={isProcessing} onChange={event => setPlatform(event.target.value as ReviewPlatform)}>
                    <option>Jedlo</option><option>Crisfood</option>
                  </select>
                </label>}
                <h3 className="text-lg font-bold text-gray-800 mb-4">Customer Details</h3>
                {checkoutError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{checkoutError}</p>}
                <div>
                  <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-2">
                    Name *
                  </label>
                  <input
                    type="text"
                    id="customerName" autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    id="phone" autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="discount" className="block text-sm font-medium text-gray-700 mb-2">
                    Discount (%) <span className="text-gray-400">- Optional</span>
                  </label>
                  <input
                    type="number"
                    id="discount"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="0" max="100" step="any" inputMode="decimal"
                    aria-invalid={!validDiscount} disabled={isProcessing}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div className="py-3 border-t border-b space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Subtotal:</span>
                    <span className="text-sm text-gray-600">₹{getTotalPrice()}</span>
                  </div>
                  {!validDiscount && <p role="alert" className="text-sm text-red-700">Enter a discount between 0 and 100%.</p>}
                  {validDiscount && discountPercent > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-green-600">Discount ({discountPercent}%)</span>
                      <span className="text-sm text-green-600">-₹{discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-800">Total:</span>
                    <span className="text-xl font-bold text-amber-700">₹{finalTotal}</span>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => setShowCheckoutForm(false)}
                    disabled={isProcessing}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 disabled:bg-gray-200 text-gray-800 font-bold py-3 rounded-lg transition"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleCheckout}
                    disabled={isProcessing || !validDiscount || !customerName.trim() || !phone.trim()}
                    className="counter-button counter-button-primary flex-1"
                  >
                    {isProcessing ? 'Processing...' : 'Place Order'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
    </dialog>
    </>
  );
}
