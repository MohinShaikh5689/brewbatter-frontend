import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { getCategories, getCategoryItems, type Category, type CategoryItem } from '../services/api';
import Layout from '../components/Layout';
import MenuArtwork from '../components/MenuArtwork';
import MenuForm from '../components/MenuForm';
import Icon from '../components/Icon';
import { useCart } from '../context/CartContext';

type Section = Category & { products: CategoryItem[] };

export default function Dashboard() {
  const { isSignedIn } = useUser();
  const [sections, setSections] = useState<Section[]>([]);
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const cart = useCart();

  useEffect(() => {
    let cancelled = false;
    async function loadMenu() {
      setLoading(true);
      setError(false);
      try {
        const data = await getCategories();
        const categories: Category[] = Array.isArray(data) ? data : data.data;
        const result = await Promise.all(categories.map(async category => {
          const products = await getCategoryItems(category.id);
          if (!Array.isArray(products)) throw new Error('Invalid menu');
          return { ...category, products };
        }));
        if (!cancelled) setSections(result);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMenu();
    return () => { cancelled = true; };
  }, [refresh]);

  const term = query.trim().toLowerCase();
  const visible = sections.filter(section => term || !selected || selected === section.id)
    .map(section => ({
      ...section,
      products: section.products.filter(item =>
        (section.name + ' ' + item.name + ' ' + (item.description || '')).toLowerCase().includes(term)),
    })).filter(section => section.products.length || (!term && selected === section.id));

  return (
    <Layout>
      <div className="desk">
        <section className="min-w-0" aria-label="Take order">
          <div className="desk-tools">
            <h1>New order</h1>
            <input type="search" aria-label="Search all menu items" placeholder="Search dishes, drinks or combos" value={query}
              onChange={event => setQuery(event.target.value)} />
            {isSignedIn && <button className="counter-button counter-button-quiet inline-flex items-center gap-2" aria-haspopup="dialog" onClick={() => setShowForm(true)}><Icon name="plus" className="size-4" />Add category</button>}
          </div>
          {showForm && isSignedIn && <MenuForm onCancel={() => setShowForm(false)} onSuccess={() => { setShowForm(false); setRefresh(n => n + 1); }} />}
          {loading ? <p role="status">Loading menu...</p> : error ? (
            <p role="alert">Menu unavailable. <button onClick={() => setRefresh(n => n + 1)} className="underline">Retry</button></p>
          ) : (
            <>
              <div className="desk-filters" role="group" aria-label="Categories">
                <button aria-pressed={!selected || !!term} onClick={() => { setQuery(''); setSelected(''); }}>All items</button>
                {sections.map(section => (
                  <button key={section.id} aria-pressed={!term && selected === section.id}
                    onClick={() => { setQuery(''); setSelected(section.id); }}>{section.name}</button>
                ))}
              </div>
              {!visible.length && <p role="status">{term ? 'No items match your search.' : 'No menu items yet.'}</p>}
              {visible.map(section => (
                <section key={section.id} className="desk-section">
                  <div className="desk-label">
                    <div className="size-10 overflow-hidden rounded-xl"><MenuArtwork name={section.name} src={section.image_url} /></div>
                    <h2>{section.name}</h2>
                    <Link to={'/category/' + section.id}>{isSignedIn ? 'Manage & add-ons' : 'Details & add-ons'}</Link>
                  </div>
                  <div className="desk-products">
                    {section.products.map(item => {
                      const qty = cart.items.find(line => line.id === item.id)?.quantity || 0;
                      const price = cart.orderMode === 'online' ? item.onlinePrice ?? item.price : item.price;
                      return (
                        <button key={item.id} className="desk-product" data-added={qty > 0} title={item.description}
                          onClick={() => cart.addToCart({ id: item.id, name: item.name, price: item.price, onlinePrice: item.onlinePrice, imageUrl: item.imageUrl, type: 'item' })}>
                          <span>{item.name}</span>
                          <span className="desk-price">₹{price}<span>{qty > 0 && qty}<Icon name="plus" className="size-4" /></span></span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </>
          )}
        </section>
        <aside className="desk-ticket" aria-label="Current order">
          <header><h2>Current order</h2><span aria-live="polite">{cart.getTotalItems()} items</span></header>
          <div className="desk-mode">
            {(['offline', 'online'] as const).map(mode => (
              <button key={mode} aria-pressed={cart.orderMode === mode} onClick={() => cart.setOrderMode(mode)}>{mode === 'offline' ? 'At counter' : 'Online'}</button>
            ))}
          </div>
          <div className="desk-lines">
            {!cart.items.length && <div className="desk-empty"><Icon name="orders" className="size-9" /><p>Select a menu item to start.</p></div>}
            {cart.items.map(line => (
              <div key={line.id} className="desk-line">
                <strong>{line.name}</strong><b>₹{cart.getItemPrice(line) * line.quantity}</b>
                <div className="desk-step">
                  <button aria-label={'Decrease ' + line.name} onClick={() => cart.updateQuantity(line.id, line.quantity - 1)}>−</button>
                  {line.quantity}
                  <button aria-label={'Increase ' + line.name} onClick={() => cart.updateQuantity(line.id, line.quantity + 1)}>+</button>
                </div>
                <button aria-label={'Remove ' + line.name} className="justify-self-end p-2 text-red-800" onClick={() => cart.removeFromCart(line.id)}><Icon name="trash" className="size-4" /></button>
              </div>
            ))}
          </div>
          <footer>
            <div><strong>Subtotal</strong><b>₹{cart.getTotalPrice()}</b></div>
            <button disabled={!cart.items.length} onClick={() => cart.setIsOpen(true)}>Review &amp; checkout</button>
          </footer>
        </aside>
      </div>
    </Layout>
  );
}
