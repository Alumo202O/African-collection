import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  IconGlobe, IconDollar, IconPackage, IconAlert, IconTrend, IconStore,
  IconPlus, IconEdit, IconTrash, IconX, IconLogout, IconCheck,
} from '../../icons/Icons';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';

const EMPTY_FORM = { title: '', description: '', price: '', category: 'clothing', images: '', stock: '' };

export default function VendorDashboard() {
  const navigate = useNavigate();
  const { session } = useOutletContext() || {};
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const storedUser = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || '{}'); } catch { return {}; }
  }, []);
  const user = session?.user || storedUser;
  const displayName = user.name || user.email?.split('@')[0] || 'Vendor';
  const storeName = user.storeName || 'Your Store';
  const vendorStatus = user.vendorStatus || 'pending';
  const token = localStorage.getItem(TOKEN_KEY);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/vendor/products`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not load products.');
      setProducts(data.products || []);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); /* eslint-disable-next-line */ }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try { await fetch(`${BACKEND_URL}/auth/logout`, { credentials: 'include' }); } catch { /* ignore */ }
    finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      navigate('/login', { replace: true });
    }
  };

  const resetForm = () => { setForm(EMPTY_FORM); setEditingId(null); setShowForm(false); };

  const startCreate = () => { setForm(EMPTY_FORM); setEditingId(null); setShowForm(true); };

  const startEdit = (p) => {
    setForm({
      title: p.title,
      description: p.description || '',
      price: p.price,
      category: p.category,
      images: (p.images || []).join('\n'),
      stock: p.stock,
    });
    setEditingId(p._id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      stock: Number(form.stock) || 0,
      images: form.images.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 8),
    };

    try {
      const url = editingId
        ? `${BACKEND_URL}/api/vendor/products/${editingId}`
        : `${BACKEND_URL}/api/vendor/products`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Save failed.');

      resetForm();
      await loadProducts();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/vendor/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Delete failed.');
      }
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  const totalRevenue = products.reduce((s, p) => s + (p.price * (p.sold || 0)), 0);
  const lowStock = products.filter((p) => p.stock <= 5 && p.stock > 0).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;

  const statusConfig = {
    pending:   { bg: '#FEF3C7', border: '#FCD34D', text: '#92400E', label: 'Pending admin approval' },
    approved:  { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46', label: 'Store is live' },
    rejected:  { bg: '#FEF2F2', border: '#FECACA', text: '#991B1B', label: 'Application rejected' },
    suspended: { bg: '#F3F4F6', border: '#E5E7EB', text: '#374151', label: 'Store suspended' },
    none:      { bg: '#F3F4F6', border: '#E5E7EB', text: '#374151', label: 'Vendor' },
  };
  const status = statusConfig[vendorStatus] || statusConfig.none;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FAFAF9', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', color: '#111827' }}>

      {/* Header */}
      <header style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E7E5E4', padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FEF3C7' }}>
            <IconStore size={20} />
          </div>
          <div>
            <div style={{ fontWeight: '700', fontSize: '15px' }}>{storeName}</div>
            <div style={{ fontSize: '12px', color: '#6B7280' }}>Vendor Portal · African Collection</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ padding: '5px 12px', fontSize: '12px', fontWeight: '700', borderRadius: '999px', backgroundColor: status.bg, color: status.text, border: `1px solid ${status.border}` }}>{status.label}</span>
          <button onClick={handleLogout} disabled={isLoggingOut}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '14px', fontWeight: '600', color: '#B91C1C', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', cursor: isLoggingOut ? 'not-allowed' : 'pointer' }}>
            <IconLogout size={16} /> {isLoggingOut ? 'Signing out…' : 'Logout'}
          </button>
        </div>
      </header>

      <main style={{ padding: '32px', maxWidth: '1280px', margin: '0 auto' }}>

        {/* Hero */}
        <section style={{ borderRadius: '20px', overflow: 'hidden', position: 'relative', marginBottom: '28px', minHeight: '220px', display: 'flex', alignItems: 'center' }}>
          <img src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1600&q=80" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(60,20,5,0.88) 0%, rgba(60,20,5,0.55) 60%, rgba(60,20,5,0.15) 100%)' }} />
          <div style={{ position: 'relative', padding: '36px', color: '#FFFFFF', maxWidth: '580px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: '700', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>Welcome to your store, {displayName}</h1>
            <p style={{ margin: '0 0 22px 0', fontSize: '15px', opacity: 0.92, lineHeight: 1.55 }}>
              Manage your catalog, track stock, and grow your African fashion brand. Products you publish here are instantly visible to every customer.
            </p>
            <button onClick={startCreate}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px', borderRadius: '10px', backgroundColor: '#FFFFFF', color: '#7C2D12', fontWeight: '700', fontSize: '15px', border: 'none', cursor: 'pointer' }}>
              <IconPlus size={18} /> Add Product
            </button>
          </div>
        </section>

        {vendorStatus === 'pending' && (
          <section style={{ backgroundColor: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: '14px', padding: '16px 20px', marginBottom: '24px', color: '#92400E', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <IconAlert size={22} />
            <div>
              <div style={{ fontWeight: '700', fontSize: '14px' }}>Your vendor account is awaiting approval</div>
              <div style={{ fontSize: '13px' }}>You can prepare products now — they will go live once an admin approves your store.</div>
            </div>
          </section>
        )}

        {error && (
          <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', borderRadius: '10px', padding: '12px 14px', fontSize: '14px', marginBottom: '20px' }}>{error}</div>
        )}

        {/* Stats */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          {[
            { label: 'Total Revenue', value: `KSh ${totalRevenue.toLocaleString()}`, icon: <IconDollar size={20} />, tint: '#ECFDF5', accent: '#059669' },
            { label: 'Active Products', value: products.length, icon: <IconPackage size={20} />, tint: '#FEF3C7', accent: '#B45309' },
            { label: 'Low Stock', value: lowStock, icon: <IconAlert size={20} />, tint: '#FEF3C7', accent: '#D97706' },
            { label: 'Out of Stock', value: outOfStock, icon: <IconTrend size={20} />, tint: '#FEF2F2', accent: '#DC2626' },
          ].map((s) => (
            <div key={s.label} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '20px', border: '1px solid #F5F5F4', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: s.tint, color: s.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: s.accent }}>{s.value}</div>
                <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '500' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </section>

        {/* Product list */}
        <section style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '24px', border: '1px solid #F5F5F4', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>My Products</h2>
            <button onClick={startCreate}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '9px', backgroundColor: '#7C2D12', color: '#FFFFFF', fontWeight: '600', fontSize: '14px', border: 'none', cursor: 'pointer' }}>
              <IconPlus size={16} /> New Product
            </button>
          </div>

          {loading ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: '#6B7280' }}>Loading products…</div>
          ) : products.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', border: '1px dashed #E7E5E4', borderRadius: '14px' }}>
              <div style={{ color: '#9CA3AF', marginBottom: '12px', display: 'flex', justifyContent: 'center' }}><IconPackage size={36} /></div>
              <p style={{ color: '#6B7280', fontWeight: '600', margin: '0 0 6px 0' }}>You haven't added any products yet.</p>
              <p style={{ color: '#9CA3AF', fontSize: '14px', marginBottom: '20px' }}>Start by adding your first item to the catalog.</p>
              <button onClick={startCreate}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '10px 18px', borderRadius: '9px', backgroundColor: '#7C2D12', color: '#FFFFFF', fontWeight: '600', fontSize: '14px', border: 'none', cursor: 'pointer' }}>
                <IconPlus size={16} /> Add Product
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #F5F5F4', textAlign: 'left' }}>
                    <th style={{ padding: '10px 8px', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Product</th>
                    <th style={{ padding: '10px 8px', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Category</th>
                    <th style={{ padding: '10px 8px', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Price</th>
                    <th style={{ padding: '10px 8px', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Stock</th>
                    <th style={{ padding: '10px 8px', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Status</th>
                    <th style={{ padding: '10px 8px', fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const img = p.images?.[0];
                    return (
                      <tr key={p._id} style={{ borderBottom: '1px solid #FAFAF9' }}>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: '#F5F5F4', overflow: 'hidden', flexShrink: 0 }}>
                              {img ? <img src={img} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: '600', color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '220px' }}>{p.title}</div>
                              <div style={{ fontSize: '12px', color: '#9CA3AF' }}>{p.sold || 0} sold</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px', textTransform: 'capitalize', color: '#6B7280' }}>{p.category}</td>
                        <td style={{ padding: '12px 8px', fontWeight: '700', color: '#B45309' }}>KSh {Number(p.price).toLocaleString()}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{ padding: '3px 10px', fontSize: '12px', fontWeight: '600', borderRadius: '999px', backgroundColor: p.stock === 0 ? '#FEF2F2' : p.stock <= 5 ? '#FEF3C7' : '#ECFDF5', color: p.stock === 0 ? '#991B1B' : p.stock <= 5 ? '#92400E' : '#065F46' }}>
                            {p.stock === 0 ? 'Out' : p.stock <= 5 ? `Low · ${p.stock}` : p.stock}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{ padding: '3px 10px', fontSize: '12px', fontWeight: '600', borderRadius: '999px', backgroundColor: p.status === 'active' ? '#ECFDF5' : p.status === 'suspended' ? '#FEF2F2' : '#F3F4F6', color: p.status === 'active' ? '#065F46' : p.status === 'suspended' ? '#991B1B' : '#374151', textTransform: 'capitalize' }}>{p.status}</span>
                        </td>
                        <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button onClick={() => startEdit(p)} title="Edit"
                              style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#F5F5F4', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#374151' }}>
                              <IconEdit size={15} />
                            </button>
                            <button onClick={() => handleDelete(p._id)} title="Delete"
                              style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#B91C1C' }}>
                              <IconTrash size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Modal form */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 50 }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '18px', width: '100%', maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto', padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>{editingId ? 'Edit product' : 'Add new product'}</h3>
              <button onClick={resetForm} aria-label="Close"
                style={{ width: '34px', height: '34px', borderRadius: '8px', border: 'none', backgroundColor: '#F5F5F4', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#374151' }}>
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <Field label="Title">
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Ankara Print Midi Dress" style={inputStyle} />
              </Field>

              <Field label="Description">
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Describe the fabric, fit, and origin…" style={{ ...inputStyle, height: 'auto', paddingTop: '10px', paddingBottom: '10px', resize: 'vertical' }} />
              </Field>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Price (KSh)">
                  <input type="number" min="0" step="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required placeholder="4500" style={inputStyle} />
                </Field>
                <Field label="Stock">
                  <input type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required placeholder="12" style={inputStyle} />
                </Field>
              </div>

              <Field label="Category">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ ...inputStyle, paddingRight: '14px' }}>
                  <option value="clothing">Clothing</option>
                  <option value="shoes">Shoes</option>
                  <option value="accessories">Accessories</option>
                </select>
              </Field>

              <Field label="Image URLs (one per line, up to 8)">
                <textarea value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} rows={3}
                  placeholder={"https://images.unsplash.com/photo-...\nhttps://images.unsplash.com/photo-..."}
                  style={{ ...inputStyle, height: 'auto', paddingTop: '10px', paddingBottom: '10px', resize: 'vertical', fontSize: '13px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }} />
              </Field>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" onClick={resetForm}
                  style={{ padding: '11px 20px', borderRadius: '10px', backgroundColor: '#F5F5F4', color: '#374151', fontWeight: '600', fontSize: '14px', border: 'none', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '11px 22px', borderRadius: '10px', background: saving ? '#FCD9A0' : 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', color: '#FFFFFF', fontWeight: '700', fontSize: '14px', border: 'none', cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Saving…' : <><IconCheck size={16} /> {editingId ? 'Save changes' : 'Publish product'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle = { width: '100%', height: '44px', paddingLeft: '14px', borderRadius: '10px', border: '1px solid #E7E5E4', fontSize: '14px', outline: 'none', backgroundColor: '#FFFFFF', boxSizing: 'border-box' };

function Field({ label, children }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>{label}</label>
      {children}
    </div>
  );
}