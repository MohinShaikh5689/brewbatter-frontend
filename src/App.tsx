import { BrowserRouter, Link, Navigate, Outlet, Routes, Route, useLocation } from 'react-router-dom';
import { ClerkProvider, useAuth } from '@clerk/clerk-react';
import './App.css';
import Dashboard from './pages/Dashboard';
import CategoryDetails from './pages/CategoryDetails';
import Ingredients from './pages/Ingredients';
import BillPreviewPage from './components/BillPreviewPage';
import KOTPreviewPage from './components/KOTPreviewPage';
import { CartProvider } from './context/CartContext';
import Cart from './components/Cart';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import DailySales from './pages/DailySales';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  console.warn('Missing Clerk Publishable Key');
}

function AdminReports() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return null;
  return isSignedIn ? <Outlet /> : <Navigate to="/" replace />;
}

function CheckoutCart() {
  const { pathname } = useLocation();
  return pathname === '/bill-preview' || pathname === '/kot-preview' ? null : <Cart />;
}

function App() {
  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY || ''}>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/category/:categoryId" element={<CategoryDetails />} />
            <Route path="/inventory" element={<Ingredients />} />
            <Route path="/bill-preview" element={<BillPreviewPage />} />
            <Route path="/kot-preview" element={<KOTPreviewPage />} />
            <Route element={<AdminReports />}>
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:orderId" element={<OrderDetails />} />
              <Route path="/daily-sales" element={<DailySales />} />
            </Route>
            <Route path="*" element={<main className="mx-auto max-w-lg p-6"><h1 className="text-2xl font-semibold">Page not found</h1><Link to="/" className="mt-3 inline-block underline">Back to menu</Link></main>} />
          </Routes>
          <CheckoutCart />
        </BrowserRouter>
      </CartProvider>
    </ClerkProvider>
  );
}

export default App;
