import EditorDialog from '../components/EditorDialog';
import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { getIngredients, type Ingredient } from '../services/api';
import Layout from '../components/Layout';
import IngredientCard from '../components/IngredientCard';
import IngredientForm from '../components/IngredientForm';

export default function Ingredients() {
  const { isSignedIn } = useUser();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const isLow = (item: Ingredient) => item.stock <= item.reorder_level;
  const visibleIngredients = ingredients.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()) && (!lowStockOnly || isLow(item)),
  );
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchIngredients = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getIngredients();
      setIngredients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch ingredients');
      setIngredients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIngredients();
  }, [refreshTrigger]);

  const handleIngredientSaved = () => {
    setRefreshTrigger((prev) => prev + 1);
    setShowForm(false);
    setEditingIngredient(null);
  };

  const handleEdit = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setShowForm(true);
  };

  const handleDelete = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingIngredient(null);
  };

  return (
    <Layout
      subtitle="Inventory"
      headerAction={{
        label: showForm ? 'Close' : '+ Add Ingredient',
        onClick: () => {
          if (showForm) {
            handleCloseForm();
          } else {
            setShowForm(true);
          }
        },
        color: 'green',
      }}
    >
      {/* Add/Edit Ingredient Form */}
      {showForm && (
        <EditorDialog label="Ingredient" onCancel={handleCloseForm}>
            <IngredientForm
            ingredient={editingIngredient}
            onSuccess={handleIngredientSaved}
            onCancel={handleCloseForm}
          />
          </EditorDialog>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col justify-center items-center h-64">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-amber-600 mb-4"></div>
          <p className="text-gray-600 text-lg">Loading ingredients...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="mb-8 p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl">
          <h3 className="font-bold text-lg mb-2">Error</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Ingredients Grid */}
      {!loading && !error && ingredients.length === 0 ? (
        <div className="app-panel empty-panel">
          <p className="text-gray-600 text-xl">No ingredients yet.</p>
          {isSignedIn && <p>Use the add button above to get started.</p>}
        </div>
      ) : (
        <div>
          {!loading && !error && (
            <div className="app-panel mb-5 flex flex-wrap items-end justify-between gap-4 p-5">
              <label className="w-full max-w-sm text-sm font-medium">
                Search inventory
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                  className="mt-1 block w-full rounded-xl border border-[#d9c8b2] px-3 py-2.5" />
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={lowStockOnly} onChange={(event) => setLowStockOnly(event.target.checked)} />
                Low stock only ({ingredients.filter(isLow).length})
              </label>
            </div>
          )}
          {!loading && !error && visibleIngredients.length === 0 && <p role="status">No ingredients match those filters.</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {visibleIngredients.map((ingredient) => (
              <IngredientCard
                key={ingredient.id}
                ingredient={ingredient}
                onEdit={isSignedIn ? handleEdit : undefined}
                onDelete={isSignedIn ? handleDelete : undefined}
              />
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
