
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  IconGlobe, IconCart, IconHeart, IconPackage, IconStar, IconTrophy,
  IconSearch, IconLogout, IconUser, IconCheck,
} from '../../icons/Icons';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=600&q=70';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { session } = useOutletContext() || {};
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const storedUser = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || '{}'); } catch { return {}; }
  }, []);
  const user = session?.user || storedUser;
  const displayName = user.name || user.email?.split('@')[0] || 'Shopper';
  const initials = displayName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  // Live product feed from the backend (populated by vendors)
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== 'all') params.set('category', category);
        if (query) params.set('q', query);
        const res = await fetch(`${BACKEND_URL}/api/products?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Could not load products.');
        }
        if (!cancelled) {
          setProducts(data.products || []);
          setError('');
        }
      } catch {
        if (!cancelled) setError('Could not load products.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const t = setTimeout(load, 250); // debounce search
    return () => { cancelled = true; clearTimeout(t); };
  }, [category, query]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try { await fetch(`${BACKEND_URL}/auth/logout`, { method: 'GET', credentials: 'include' }); }
    catch { /* ignore */ }
    finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem('pending_otp_email');
      navigate('/login', { replace: true });
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FAFAF9', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', color: '#111827' }}>

      {/* Header */}
      <header style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E7E5E4', padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FEF3C7' }}>
            <IconGlobe size={20} />
          </div>
          <span style={{ fontWeight: '700', fontSize: '17px', letterSpacing: '-0.01em' }}>African Collection</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '8px', background: '#F5F5F4', border: 'none', cursor: 'pointer', color: '#374151' }}>
            <IconCart size={18} />
            <span style={{ fontSize: '13px', fontWeight: '600' }}>Cart</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '5px 12px', borderRadius: '999px', backgroundColor: '#F5F5F4' }}>
            {user.avatar ? (
              <img src={user.avatar} alt={displayName} style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700' }}>{initials}</div>
            )}
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>{displayName}</span>
          </div>
          <button onClick={handleLogout} disabled={isLoggingOut}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '14px', fontWeight: '600', color: '#B91C1C', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', cursor: isLoggingOut ? 'not-allowed' : 'pointer' }}>
            <IconLogout size={16} /> {isLoggingOut ? 'Signing out…' : 'Logout'}
          </button>
        </div>
      </header>

      <main style={{ padding: '32px', maxWidth: '1280px', margin: '0 auto' }}>

        {/* Hero */}
        <section style={{ borderRadius: '20px', overflow: 'hidden', position: 'relative', marginBottom: '28px', minHeight: '260px', display: 'flex', alignItems: 'center' }}>
          <img src="https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=crop&w=1600&q=80" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(60,20,5,0.85) 0%, rgba(60,20,5,0.5) 60%, rgba(60,20,5,0.15) 100%)' }} />
          <div style={{ position: 'relative', padding: '40px', color: '#FFFFFF', maxWidth: '560px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 12px', borderRadius: '999px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', fontSize: '12px', fontWeight: '600', marginBottom: '14px', letterSpacing: '0.04em' }}>
              <IconCheck size={14} /> NEW SEASON
            </div>
            <h1 style={{ fontSize: '32px', fontWeight: '700', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>Welcome back, {displayName}</h1>
            <p style={{ margin: '0 0 22px 0', fontSize: '15px', opacity: 0.92, lineHeight: 1.55 }}>
              Discover handcrafted African fashion — clothing, shoes, and accessories sourced directly from verified vendors across the continent.
            </p>
            <button onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 22px', borderRadius: '10px', backgroundColor: '#FFFFFF', color: '#7C2D12', fontWeight: '700', fontSize: '15px', border: 'none', cursor: 'pointer' }}>
              Browse Catalog <IconTrendArrow />
            </button>
          </div>
        </section>

        {/* Stats */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          {[
            { label: 'Available Products', value: products.length, icon: <IconPackage size={20} />, tint: '#FEF3C7', accent: '#B45309' },
            { label: 'Wishlist', value: 0, icon: <IconHeart size={20} />, tint: '#FCE7F3', accent: '#BE185D' },
            { label: 'Orders', value: 0, icon: <IconCart size={20} />, tint: '#EFF6FF', accent: '#2563EB' },
            { label: 'Loyalty Points', value: 0, icon: <IconTrophy size={20} />, tint: '#F5F3FF', accent: '#7C3AED' },
          ].map((s) => (
            <div key={s.label} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '20px', border: '1px solid #F5F5F4', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: s.tint, color: s.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: '22px', fontWeight: '700', color: s.accent }}>{s.value}</div>
                <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '500' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </section>

        {/* Filters */}
        <section id="catalog" style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 320px', minWidth: '240px' }}>
            <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }}><IconSearch size={18} /></div>
            <input type="text" placeholder="Search products, designers, styles…" value={query} onChange={(e) => setQuery(e.target.value)}
              style={{ width: '100%', height: '46px', paddingLeft: '42px', paddingRight: '14px', borderRadius: '12px', border: '1px solid #E7E5E4', fontSize: '15px', outline: 'none', backgroundColor: '#FFFFFF', boxSizing: 'border-box' }} />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'clothing', label: 'Clothing' },
              { id: 'shoes', label: 'Shoes' },
              { id: 'accessories', label: 'Accessories' },
            ].map((c) => (
              <button key={c.id} onClick={() => setCategory(c.id)}
                style={{ padding: '10px 18px', borderRadius: '999px', border: category === c.id ? '1px solid #B45309' : '1px solid #E7E5E4', backgroundColor: category === c.id ? '#B45309' : '#FFFFFF', color: category === c.id ? '#FFFFFF' : '#374151', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                {c.label}
              </button>
            ))}
          </div>
        </section>

        {/* Product grid */}
        <section>
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {[...Array(8)].map((_, i) => (
                <div key={i} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', overflow: 'hidden', border: '1px solid #F5F5F4' }}>
                  <div style={{ width: '100%', aspectRatio: '1', backgroundColor: '#F5F5F4' }} />
                  <div style={{ padding: '16px' }}>
                    <div style={{ height: '14px', width: '70%', backgroundColor: '#F5F5F4', borderRadius: '4px', marginBottom: '8px' }} />
                    <div style={{ height: '12px', width: '40%', backgroundColor: '#F5F5F4', borderRadius: '4px' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #F5F5F4' }}>
              <p style={{ color: '#B91C1C', fontWeight: '600' }}>{error}</p>
            </div>
          ) : products.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #F5F5F4' }}>
              <div style={{ color: '#9CA3AF', marginBottom: '12px' }}><IconPackage size={40} /></div>
              <p style={{ color: '#6B7280', fontWeight: '600', margin: 0 }}>No products match your search yet.</p>
              <p style={{ color: '#9CA3AF', fontSize: '14px', marginTop: '4px' }}>Try another category or check back soon.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {products.map((p) => {
                const img = p.images?.[0] || DEFAULT_PRODUCT_IMAGE;
                return (
                  <article key={p._id} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', overflow: 'hidden', border: '1px solid #F5F5F4', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '1', overflow: 'hidden', backgroundColor: '#F5F5F4' }}>
                      <img
                        src={img}
                        alt={p.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <button aria-label="Add to wishlist"
                        style={{ position: 'absolute', top: '12px', right: '12px', width: '34px', height: '34px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.95)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#6B7280' }}>
                        <IconHeart size={16} />
                      </button>
                      {p.stock === 0 && (
                        <div style={{ position: 'absolute', bottom: '12px', left: '12px', padding: '4px 10px', borderRadius: '999px', backgroundColor: '#111827', color: '#FFFFFF', fontSize: '11px', fontWeight: '700', letterSpacing: '0.04em' }}>OUT OF STOCK</div>
                      )}
                    </div>
                    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <div style={{ fontSize: '11px', color: '#9CA3AF', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>{p.category}</div>
                      <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#111827', margin: '0 0 4px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</h3>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '10px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>by {p.vendorName || 'African Collection Vendor'}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '12px', color: '#F59E0B', fontSize: '12px', fontWeight: '600' }}>
                        <IconStar size={14} /> {p.rating || '—'} <span style={{ color: '#9CA3AF', fontWeight: '500' }}>({p.reviewCount || 0})</span>
                      </div>
                      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ fontSize: '17px', fontWeight: '700', color: '#B45309' }}>KSh {Number(p.price).toLocaleString()}</div>
                        <button disabled={p.stock === 0}
                          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '8px', backgroundColor: p.stock === 0 ? '#E7E5E4' : '#7C2D12', color: p.stock === 0 ? '#9CA3AF' : '#FFFFFF', border: 'none', fontSize: '13px', fontWeight: '600', cursor: p.stock === 0 ? 'not-allowed' : 'pointer' }}>
                          <IconCart size={14} /> Add
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Small helper arrow used in the hero
function IconTrendArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}
