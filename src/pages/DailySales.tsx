import { useAuth } from '@clerk/clerk-react';
﻿import { useState, useEffect } from 'react';
import { getDailySales, type DailySale } from '../services/api';
import Layout from '../components/Layout';

export default function DailySales() {
  const { getToken } = useAuth();
  const [sales, setSales] = useState<DailySale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDailySales = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDailySales(await getToken());
      setSales(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch daily sales');
      setSales([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailySales();
  }, []);

  const calculateTotalSales = () => {
    return sales.reduce((sum, day) => sum + day.total_sales, 0);
  };

  const calculateTotalOrders = () => {
    return sales.reduce((sum, day) => sum + day.order_count, 0);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Layout subtitle="Daily sales">
      {!loading && !error && (
        <dl className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5">
          <div className="app-panel counter-stat p-5">
            <dt className="text-sm font-medium">Revenue</dt>
            <dd>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(calculateTotalSales())}</dd>
          </div>
          <div className="app-panel counter-stat p-5">
            <dt className="text-sm font-medium">Orders</dt>
            <dd>{calculateTotalOrders()}</dd>
          </div>
          <div className="app-panel counter-stat p-5">
            <dt className="text-sm font-medium">Days with sales</dt>
            <dd>{sales.length}</dd>
          </div>
        </dl>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col justify-center items-center h-64">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-amber-600 mb-4"></div>
          <p className="text-gray-600 text-lg">Loading daily sales...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="mb-8 p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl">
          <h3 className="font-bold text-lg mb-2">Error</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Sales Table */}
      {!loading && !error && sales.length === 0 ? (
        <div className="app-panel empty-panel">
          <p className="text-gray-600 text-xl">No sales data available.</p>
          <p className="text-gray-500">Sales data will appear here once orders are placed.</p>
        </div>
      ) : (
        <div className="app-panel overflow-hidden">
          <div className="app-table" tabIndex={0} role="region" aria-label="Daily sales table">
            <table className="w-full">
              <thead>
                <tr className="bg-[#f3ebe0] text-[#503729]">
                  <th className="px-6 py-4 text-left font-semibold">Date</th>
                  <th className="px-6 py-4 text-right font-semibold">Total Sales</th>
                  <th className="px-6 py-4 text-right font-semibold">Number of Orders</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((day, index) => (
                  <tr
                    key={index}
                    className={`border-b border-gray-200 hover:bg-amber-50 transition ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                    }`}
                  >
                    <td className="px-6 py-4 font-semibold text-gray-800">
                      {formatDate(day.date as unknown as string)}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-green-700">
                      ₹{day.total_sales.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-gray-700">
                      {day.order_count} order{day.order_count !== 1 ? 's' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
