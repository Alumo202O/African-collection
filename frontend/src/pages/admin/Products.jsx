import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Products.css';

const API_URL = `${import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'}/api`;
const TOKEN_KEY = 'jwt_token';
const EMPTY_FORM = {
  title: '',
  description: '',
  price: '',
  category: 'clothing',
  stock: '0',
  images: [],
};
const PRODUCT_STATUSES = ['active', 'inactive', 'draft', 'out-of-stock', 'suspended'];
const PRODUCT_CATEGORIES = [
  { value: 'clothing', label: 'Clothing' },
  { value: 'shoes', label: 'Shoes' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'watches', label: 'Watches' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'handbags-wallets', label: 'Handbags and Wallets' },
];
function getAuthHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error('Your session expired. Please sign in again.');
  return { Authorization: `Bearer ${token}` };
}

export default function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyProduct, setBusyProduct] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const handleAuthError = useCallback((response) => {
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('user_data');
      navigate('/login', { replace: true });
      return true;
    }
    if (response.status === 403) {
      navigate('/unauthorized', { replace: true });
      return true;
    }
    return false;
  }, [navigate]);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/admin/products`, {
        headers: getAuthHeaders(),
      });
      if (handleAuthError(response)) return;
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to load products.');
      setProducts(Array.isArray(data.products) ? data.products : []);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    const timer = window.setTimeout(fetchProducts, 0);
    return () => window.clearTimeout(timer);
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return products.filter((product) => {
      const name = (product.title || product.name || '').toLowerCase();
      const matchesQuery = name.includes(normalizedQuery);
      const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      return matchesQuery && matchesStatus && matchesCategory;
    });
  }, [products, query, statusFilter, categoryFilter]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId('');
    setShowForm(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const headers = { ...getAuthHeaders(), 'Content-Type': 'application/json' };
      const response = await fetch(
        editingId ? `${API_URL}/admin/products/${editingId}` : `${API_URL}/admin/products`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers,
          body: JSON.stringify({
            ...form,
            title: form.title.trim(),
            price: Number(form.price),
            stock: Number(form.stock),
            images: form.images.filter(Boolean),
          }),
        },
      );
      if (handleAuthError(response)) return;
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Product could not be saved.');

      setNotice(editingId ? 'Product updated.' : 'Product added.');
      resetForm();
      await fetchProducts();
    } catch (requestError) {
      setError(requestError.message || 'Product could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (product) => {
    setForm({
      title: product.title || product.name || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      category: product.category || 'clothing',
      stock: String(product.stock ?? 0),
      images: Array.isArray(product.images) ? product.images : [],
    });
    setEditingId(product._id);
    setShowForm(true);
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.title || product.name}"? This cannot be undone.`)) return;
    setBusyProduct(product._id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${API_URL}/admin/products/${product._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (handleAuthError(response)) return;
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Product could not be deleted.');
      setProducts((current) => current.filter((item) => item._id !== product._id));
      setNotice('Product deleted.');
    } catch (requestError) {
      setError(requestError.message || 'Product could not be deleted.');
    } finally {
      setBusyProduct('');
    }
  };

  const changeStatus = async (product, status) => {
    setBusyProduct(product._id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${API_URL}/admin/products/${product._id}/status`, {
        method: 'PUT',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (handleAuthError(response)) return;
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Product status could not be updated.');
      setProducts((current) => current.map((item) => (
        item._id === product._id ? data.product : item
      )));
      setNotice('Product status updated.');
    } catch (requestError) {
      setError(requestError.message || 'Product status could not be updated.');
    } finally {
      setBusyProduct('');
    }
  };

  return (
    <main className="products-page">
      <header className="products-header">
        <div>
          <p className="products-eyebrow">ADMINISTRATION</p>
          <h1>Product Management</h1>
          <p>Manage your African Collection catalogue and inventory.</p>
        </div>
        <button
          className="products-primary-button"
          type="button"
          onClick={() => {
            if (showForm) resetForm();
            else {
              setForm(EMPTY_FORM);
              setEditingId('');
              setShowForm(true);
            }
          }}
        >
          {showForm ? 'Cancel' : '+ Add Product'}
        </button>
      </header>
      <nav className="products-page-nav" aria-label="Admin pages">
        <Link to="/admin/dashboard">Dashboard</Link>
        <Link to="/admin/products" aria-current="page">Products</Link>
        <Link to="/admin/customers">Customers</Link>
      </nav>

      {notice && <p className="products-notice" role="status">{notice}</p>}
      {error && <p className="product-error" role="alert">{error}</p>}

      {showForm && (
        <form className="product-form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>
          <div className="product-form-grid">
            <label>
              Product name
              <input name="title" value={form.title} onChange={handleChange} required maxLength="120" />
            </label>
            <label>
              Category
              <select name="category" value={form.category} onChange={handleChange} required>
                {PRODUCT_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>{category.label}</option>
                ))}
              </select>
            </label>
            <label>
              Price (KES)
              <input name="price" type="number" min="1" step="1" value={form.price} onChange={handleChange} required />
            </label>
            <label>
              Available stock
              <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={handleChange} required />
            </label>
            <label className="product-form-wide">
              Image URL (optional)
              <input
                type="url"
                value={form.images[0] || ''}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  images: event.target.value ? [event.target.value] : [],
                }))}
                placeholder="https://..."
              />
            </label>
            <label className="product-form-wide">
              Description
              <textarea name="description" rows="3" value={form.description} onChange={handleChange} maxLength="2000" />
            </label>
          </div>
          <div className="product-form-actions">
            <button type="button" className="products-secondary-button" onClick={resetForm} disabled={saving}>Cancel</button>
            <button type="submit" className="products-primary-button" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Product'}
            </button>
          </div>
        </form>
      )}

      <section className="products-panel">
        <div className="products-toolbar">
          <div>
            <h2>All Products</h2>
            <p>{filteredProducts.length} of {products.length} products</p>
          </div>
          <div className="products-filters">
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select aria-label="Filter by product status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              {PRODUCT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            <select
              aria-label="Filter by product category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">All categories</option>
              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>{category.label}</option>
              ))}
            </select>
            <button
              type="button"
              className="products-secondary-button"
              onClick={() => {
                setLoading(true);
                setError('');
                fetchProducts();
              }}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {loading ? (
          <p className="products-empty">Loading products...</p>
        ) : filteredProducts.length === 0 ? (
          <p className="products-empty">{products.length ? 'No products match these filters.' : 'No products found. Add your first product.'}</p>
        ) : (
          <div className="products-table-wrap">
            <table className="products-table">
              <thead>
                <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product._id}>
                    <td className="product-cell">
                      {product.images?.[0] && <img src={product.images[0]} alt="" />}
                      <span>{product.title || product.name}</span>
                    </td>
                    <td className="category-cell">{product.category || '—'}</td>
                    <td>KES {Number(product.price || 0).toLocaleString('en-KE')}</td>
                    <td>{product.stock ?? 0}</td>
                    <td>
                      <select
                        className={`product-status status-${product.status || 'inactive'}`}
                        value={PRODUCT_STATUSES.includes(product.status) ? product.status : 'inactive'}
                        onChange={(event) => changeStatus(product, event.target.value)}
                        disabled={busyProduct === product._id}
                        aria-label={`Status for ${product.title || product.name}`}
                      >
                        {PRODUCT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </td>
                    <td className="product-actions">
                      <button type="button" className="edit-product-button" onClick={() => startEditing(product)}>Edit</button>
                      <button
                        type="button"
                        className="delete-product-button"
                        onClick={() => handleDelete(product)}
                        disabled={busyProduct === product._id}
                      >
                        {busyProduct === product._id ? 'Working...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
