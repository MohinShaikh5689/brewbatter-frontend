import EditorDialog from '../components/EditorDialog';
import Icon from '../components/Icon';
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { getCategories, getCategoryItems, getIngredients, updateCategoryItem, deleteCategoryItem, type Category, type CategoryItem, type Ingredient } from '../services/api';
import Layout from '../components/Layout';
import ItemForm from '../components/ItemForm';
import RecipeModal from '../components/RecipeModal';
import { useCart } from '../context/CartContext';

export default function CategoryDetails() {
  const { isSignedIn } = useUser();
  const { categoryId } = useParams<{ categoryId: string }>();
  const { addToCart } = useCart();
  const [category, setCategory] = useState<Category>();
  const [query, setQuery] = useState('');
  useEffect(() => {
    let ignore = false;
    setCategory(undefined);
    setQuery('');
    getCategories().then((result) => {
      const categories = Array.isArray(result) ? result : result?.data;
      if (!ignore && Array.isArray(categories)) setCategory(categories.find((entry: Category) => entry.id === categoryId));
    }).catch(() => {});
    return () => { ignore = true; };
  }, [categoryId]);
  const [activeTab, setActiveTab] = useState<'items' | 'ingredients'>('items');
  
  // Items state
  const [items, setItems] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const visibleItems = items.filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()));

  // Recipe modal state
  const [selectedItem, setSelectedItem] = useState<CategoryItem | null>(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);

  // Ingredients state
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loadingIngredients, setLoadingIngredients] = useState(false);
  const [errorIngredients, setErrorIngredients] = useState<string | null>(null);

  // Edit state
  const [editingItem, setEditingItem] = useState<CategoryItem | null>(null);
  const [editFormData, setEditFormData] = useState({ name: '', price: 0, onlinePrice: 0, description: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const fetchItems = async () => {
    if (!categoryId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getCategoryItems(categoryId);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch items');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchIngredients = async () => {
    setLoadingIngredients(true);
    setErrorIngredients(null);
    try {
      const data = await getIngredients();
      console.log('Fetched ingredients for addons:', data);
      // Filter ingredients that have addon_quantity and addon_price set
      const addonIngredients = Array.isArray(data) ? data.filter((ing: Ingredient) => ing.addons_quantity && ing.addon_price) : [];
      setIngredients(addonIngredients);
    } catch (err) {
      setErrorIngredients(err instanceof Error ? err.message : 'Failed to fetch ingredients');
      setIngredients([]);
    } finally {
      setLoadingIngredients(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [categoryId, refreshTrigger]);

  useEffect(() => {
    if (activeTab === 'ingredients') {
      fetchIngredients();
    }
  }, [activeTab]);

  const handleItemCreated = () => {
    setRefreshTrigger((prev) => prev + 1);
    setShowForm(false);
  };

  const handleEditClick = (item: CategoryItem) => {
    setEditingItem(item);
    setEditFormData({
      name: item.name,
      price: item.price,
      onlinePrice: item.onlinePrice || 0,
      description: item.description || '',
    });
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (!editFormData.name.trim()) {
      setEditError('Please enter an item name');
      return;
    }

    if (!editFormData.price || editFormData.price <= 0) {
      setEditError('Please enter a valid price');
      return;
    }

    setEditLoading(true);
    try {
      await updateCategoryItem(editingItem.id, {
        name: editFormData.name,
        price: editFormData.price,
        onlinePrice: editFormData.onlinePrice || undefined,
        description: editFormData.description,
      });
      setRefreshTrigger((prev) => prev + 1);
      setEditingItem(null);
      setEditError(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update item');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteClick = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      await deleteCategoryItem(itemId);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete item');
    }
  };

  return (
    <>
    <Layout
      subtitle={category?.name || 'Menu items'}
      showBackButton
      headerAction={
        activeTab === 'items' && isSignedIn
          ? {
              label: showForm ? '✕ Close' : '+ Add item',
              onClick: () => setShowForm(!showForm),
              color: 'green',
            }
          : undefined
      }
    >
      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2" aria-label="Category view" role="group">
        <button
          onClick={() => setActiveTab('items')}
          className="counter-pill" aria-pressed={activeTab === 'items'}
        >
          Menu items
        </button>
        <button
          onClick={() => setActiveTab('ingredients')}
          className="counter-pill" aria-pressed={activeTab === 'ingredients'}
        >
          Add-ons
        </button>
      </div>

      {/* Item Types Tab */}
      {activeTab === 'items' && (
        <>
          {/* Add Item Form - Only for admins */}
          {showForm && categoryId && isSignedIn && (
            <EditorDialog label="Add item" onCancel={() => setShowForm(false)}>
            <ItemForm categoryId={categoryId} onSuccess={handleItemCreated} />
          </EditorDialog>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex flex-col justify-center items-center h-64">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-amber-600 mb-4"></div>
              <p className="text-gray-600 text-lg">Loading items...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="mb-8 p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl">
              <h3 className="font-bold text-lg mb-2">Error</h3>
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && items.length > 0 && (
            <label className="mb-5 block max-w-sm text-sm font-medium text-[#503729]">
              Search items
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder="Find an item or size"
                className="mt-1.5 block w-full rounded-xl border border-[#d9c8b2] bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-[#a14b22]" />
            </label>
          )}
          {!loading && items.length > 0 && visibleItems.length === 0 && <p role="status" className="mb-5">No matching items.</p>}
          {/* Items Grid */}
          {!loading && !error && items.length === 0 ? (
            <div className="app-panel empty-panel">
              <p className="text-gray-600 text-xl">No item types yet.</p>
              {isSignedIn && <p>Use the add button above to get started.</p>}
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {visibleItems.map((item) => (
                  <div
                    key={item.id}
                    className="counter-card"
                  >
                    {item.imageUrl && (
                      <div className="relative h-32 overflow-hidden bg-stone-100 flex items-center justify-center">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-contain hover:scale-105 transition duration-500 p-2"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    <div className="p-3">
                      <h3 className="font-bold text-sm text-gray-800 mb-1 break-words" title={item.name}>{item.name}</h3>
                      <div className="mb-2">
                        <p className="text-[var(--charcoal)] font-bold tabular-nums text-base">₹{item.price}</p>
                        {item.onlinePrice !== undefined && item.onlinePrice !== null && (
                          <p className="text-green-600 text-xs">Online: ₹{item.onlinePrice}</p>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-gray-600 text-xs mb-2 line-clamp-2" title={item.description}>{item.description}</p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-1">
                        <button
                          onClick={() =>
                            addToCart({
                              id: item.id,
                              name: item.name,
                              price: item.price,
                              onlinePrice: item.onlinePrice,
                              imageUrl: item.imageUrl,
                              type: 'item',
                            })
                          }
                          className="counter-button counter-button-primary flex-1"
                        >
                          <span className="inline-flex items-center justify-center gap-1"><Icon name="plus" className="size-4 shrink-0" /> Add</span>
                        </button>
                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setShowRecipeModal(true);
                          }}
                          className="counter-button counter-button-quiet"
                        >
                          <span className="inline-flex items-center gap-1"><Icon name="recipe" className="size-4 shrink-0" /><span>Recipe</span></span>
                        </button>
                        {isSignedIn && (
                          <>
                            <button
                              onClick={() => handleEditClick(item)}
                              className="counter-button counter-button-quiet"
                              title="Edit item"
                            >
                              <span className="sr-only">Edit item</span><Icon name="edit" className="size-4 shrink-0" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(item.id)}
                              className="counter-button counter-button-danger"
                              title="Delete item"
                            >
                              <span className="sr-only">Delete item</span><Icon name="trash" className="size-4 shrink-0" />
                            </button>
                          </>
                        )}
                      </div>
                      <p className="text-gray-400 text-[10px] text-center">
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Ingredients Tab */}
      {activeTab === 'ingredients' && (
        <>
          {/* Loading State */}
          {loadingIngredients && (
            <div className="flex flex-col justify-center items-center h-64">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-[var(--accent)] mb-4"></div>
              <p className="text-gray-600 text-lg">Loading ingredients...</p>
            </div>
          )}

          {/* Error State */}
          {errorIngredients && (
            <div className="mb-8 p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl">
              <h3 className="font-bold text-lg mb-2">Error</h3>
              <p>{errorIngredients}</p>
            </div>
          )}

          {/* Ingredients Grid */}
          {!loadingIngredients && ingredients.length === 0 ? (
            <div className="app-panel empty-panel">
              <p className="text-gray-600 text-xl">No ingredients configured as addons yet.</p>
              <p className="text-gray-500">Go to Inventory to add ingredients with addon prices!</p>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {ingredients.map((ingredient) => (
                  <div
                    key={ingredient.id}
                    className="counter-card"
                  >
                    {ingredient.image_url && (
                      <div className="relative h-32 overflow-hidden bg-stone-100 flex items-center justify-center">
                        <img
                          src={ingredient.image_url}
                          alt={ingredient.name}
                          className="w-full h-full object-contain hover:scale-105 transition duration-500 p-2"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    <div className="p-3">
                      <h3 className="font-bold text-sm text-gray-800 mb-1 break-words" title={ingredient.name}>{ingredient.name}</h3>
                      <p className="text-[var(--accent)] font-bold text-base mb-1">₹{ingredient.addon_price}</p>
                      <p className="text-gray-600 text-xs mb-2 truncate" title={`${ingredient.addons_quantity} ${ingredient.unit}`}>Qty: {ingredient.addons_quantity} {ingredient.unit}</p>
                      <button
                        onClick={() =>
                          addToCart({
                            id: ingredient.id,
                            name: ingredient.name,
                            price: ingredient.addon_price || 0,
                            imageUrl: ingredient.image_url,
                            type: 'addon',
                          })
                        }
                        className="counter-button counter-button-primary w-full"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Layout>
    
    {/* Edit Modal */}
    {editingItem && (
      <div className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Edit item</h2>
          
          {editError && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
              {editError}
            </div>
          )}

          <form onSubmit={handleEditSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Item Name
              </label>
              <input
                type="text"
                name="name"
                value={editFormData.name}
                onChange={(e) =>
                  setEditFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent outline-none transition"
                placeholder="Enter item name"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Price (₹)
              </label>
              <input
                type="number"
                name="price"
                value={editFormData.price}
                onChange={(e) =>
                  setEditFormData((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent outline-none transition"
                placeholder="Enter price"
                step="0.01"
                min="0"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Online Price (₹) <span className="text-gray-400 font-normal">- Optional</span>
              </label>
              <input
                type="number"
                name="onlinePrice"
                value={editFormData.onlinePrice || ''}
                onChange={(e) =>
                  setEditFormData((prev) => ({ ...prev, onlinePrice: parseFloat(e.target.value) || 0 }))
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent outline-none transition"
                placeholder="Enter online price (leave empty for same as regular)"
                step="0.01"
                min="0"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Description (Optional)
              </label>
              <textarea
                name="description"
                value={editFormData.description}
                onChange={(e) =>
                  setEditFormData((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent outline-none transition"
                placeholder="Enter item description"
                rows={3}
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setEditError(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 transition"
                disabled={editLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="counter-button counter-button-primary flex-1"
                disabled={editLoading}
              >
                {editLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
    
    {/* Recipe Modal */}
    {showRecipeModal && selectedItem && (
      <RecipeModal
        itemTypeId={selectedItem.id}
        itemName={selectedItem.name}
        onClose={() => {
          setShowRecipeModal(false);
          setSelectedItem(null);
        }}
      />
    )}
    </>
  );
}
