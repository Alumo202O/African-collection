import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  IconGlobe, IconCart, IconHeart, IconPackage, IconSearch, IconLogout,
  IconUser, IconSettings, IconBell, IconPlus, IconX, IconCheck, IconClock,
  IconMonitor, IconShirt, IconWatch,
} from '../../icons/Icons';
import { addToCart, readCart, readWishlist, writeCart, writeWishlist } from './customerStorage';
import PaymentReceipt from '../../components/PaymentReceipt';
import PaymentModal from './PaymentModal';
import './Dashboard.css';
import './PaymentModal.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';
const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=600&q=70';
const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  addressLine: '',
  city: '',
  county: '',
  isDefault: false,
};

function getProductName(product) {
  return product.title || product.name || 'African Collection item';
}

function getProductId(product) {
  return product._id || product.id;
}

function getPaymentStatus(payment) {
  if (payment.status === 'successful' && (
    !payment.mpesaReceiptNumber
    || !payment.transactionDate
    || Number(payment.resultCode) !== 0
  )) {
    return 'review';
  }
  if (payment.status) return payment.status;
  if (Number(payment.resultCode) === 0 && payment.mpesaReceiptNumber && payment.transactionDate) return 'successful';
  if (Number(payment.resultCode) === 0) return 'review';
  return Number(payment.resultCode) === -1 ? 'pending' : 'failed';
}

function getProductImage(product) {
  const image = Array.isArray(product.images) ? product.images[0] : product.images;
  return (image && typeof image === 'object' ? image.url : image) || product.image || DEFAULT_PRODUCT_IMAGE;
}

function formatPrice(value) {
  return `KSh ${Number(value || 0).toLocaleString('en-KE')}`;
}

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { session } = useOutletContext() || {};
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(readCart);
  const [wishlist, setWishlist] = useState(readWishlist);
  const [payments, setPayments] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState({
    totalPayments: 0,
    pendingPayments: 0,
    reviewPayments: 0,
    successfulPayments: 0,
    totalSpent: 0,
  });
  const [paymentPagination, setPaymentPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentRefreshKey, setPaymentRefreshKey] = useState(0);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState('');
  const [checkout, setCheckout] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sortOption, setSortOption] = useState('newest');
  const [activeSection, setActiveSection] = useState('dashboard');
  const [notice, setNotice] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [editingAddressId, setEditingAddressId] = useState('');
  const [savedPhone, setSavedPhone] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [profileName, setProfileName] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || '{}').name || ''; } catch { return ''; }
  });
  const [profilePhone, setProfilePhone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || '{}').phone || ''; } catch { return ''; }
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState('');
  const [accountNotice, setAccountNotice] = useState('');
  const [accountError, setAccountError] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: 'Hi! I can help you find products, compare prices, or understand checkout.' },
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const featuredTrackRef = useRef(null);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileNavOpen]);

  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || '{}');
    } catch (storageError) {
      console.error('Could not read the signed-in user:', storageError);
      return {};
    }
  }, []);
  const user = session?.user || storedUser || {};
  const displayName = profileName || user.name || user.email?.split('@')[0] || 'Shopper';
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    let cancelled = false;
    const loadProfile = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setProfileLoading(false);
        setProfileLoadError('Your session expired. Please sign in again.');
        return;
      }

      try {
        const response = await fetch(`${BACKEND_URL}/api/customer/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (response.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          navigate('/login', { replace: true });
          return;
        }
        if (response.status === 403) {
          navigate('/unauthorized', { replace: true });
          return;
        }
        if (!response.ok) throw new Error(data.message || 'Could not load your profile.');

        const profile = data.profile;
        if (!cancelled) {
          setAddresses(Array.isArray(profile.addresses) ? profile.addresses : []);
          setSavedPhone(profile.mpesaPhone || '');
          setPhoneDraft(profile.mpesaPhone || '');
          setProfileName(profile.name || '');
          setProfilePhone(profile.phone || '');
          setProfileLoadError('');
        }
      } catch (loadError) {
        if (!cancelled) setProfileLoadError(loadError.message || 'Could not load your profile.');
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };

    loadProfile();
    return () => { cancelled = true; };
  }, [navigate]);

  useEffect(() => {
    let cancelled = false;
    const loadProducts = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${BACKEND_URL}/api/products?limit=120`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Could not load products.');
        }
        if (!cancelled) {
          setProducts(Array.isArray(data.products) ? data.products : []);
          setError('');
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Could not load products.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProducts();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const syncStoredData = (event) => {
      if (event.key === 'cart') setCart(readCart());
      if (event.key === 'wishlist') setWishlist(readWishlist());
    };
    window.addEventListener('storage', syncStoredData);
    return () => window.removeEventListener('storage', syncStoredData);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const loadPayments = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        if (!cancelled) {
          setPaymentsError('Your session expired. Please sign in again.');
          setPaymentsLoading(false);
        }
        return;
      }

      setPaymentsLoading(true);
      setPaymentsError('');
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/mpesa/history?page=${paymentPage}&limit=10`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          },
        );
        const data = await response.json();
        if (response.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          navigate('/login', { replace: true });
          return;
        }
        if (response.status === 403) {
          navigate('/unauthorized', { replace: true });
          return;
        }
        if (!response.ok) throw new Error(data.message || 'Could not load payment history.');
        if (!cancelled) {
          const pagination = data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
          setPayments(Array.isArray(data.transactions) ? data.transactions : []);
          setPaymentSummary({
            totalPayments: Number(data.summary?.totalPayments || 0),
            pendingPayments: Number(data.summary?.pendingPayments || 0),
            reviewPayments: Number(data.summary?.reviewPayments || 0),
            successfulPayments: Number(data.summary?.successfulPayments || 0),
            totalSpent: Number(data.summary?.totalSpent || 0),
          });
          setPaymentPagination(pagination);
          if (pagination.page !== paymentPage) setPaymentPage(pagination.page);
        }
      } catch (historyError) {
        if (!cancelled && historyError.name !== 'AbortError') {
          setPaymentsError(historyError.message || 'Could not load payment history.');
        }
      } finally {
        if (!cancelled) setPaymentsLoading(false);
      }
    };
    loadPayments();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [navigate, paymentPage, paymentRefreshKey]);

  const matchingProducts = useMemo(() => {
    const matching = products.filter((product) => {
      const searchableText = `${getProductName(product)} ${product.category || ''} ${product.vendorName || ''}`.toLowerCase();
      const matchesQuery = searchableText.includes(query.trim().toLowerCase());
      const matchesCategory = category === 'all' || product.category === category;
      return matchesQuery && matchesCategory;
    });

    if (sortOption === 'price-low') matching.sort((left, right) => Number(left.price) - Number(right.price));
    if (sortOption === 'price-high') matching.sort((left, right) => Number(right.price) - Number(left.price));
    if (sortOption === 'name') matching.sort((left, right) => getProductName(left).localeCompare(getProductName(right)));
    return matching;
  }, [category, products, query, sortOption]);

  useEffect(() => {
    if (activeSection !== 'dashboard' || loading || matchingProducts.length < 2) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = window.setInterval(() => {
      const track = featuredTrackRef.current;
      if (!track || track.matches(':hover') || track.contains(document.activeElement) || document.hidden) return;

      const firstCard = track.firstElementChild;
      if (!firstCard) return;

      const gap = Number.parseFloat(window.getComputedStyle(track).gap) || 0;
      const step = firstCard.getBoundingClientRect().width + gap;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - step / 2;
      track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step, behavior: 'smooth' });
    }, 2800);

    return () => window.clearInterval(timer);
  }, [activeSection, loading, matchingProducts.length]);

  const wishlistProducts = useMemo(
    () => products.filter((product) => wishlist.includes(String(getProductId(product)))),
    [products, wishlist],
  );
  const cartTotal = cart.reduce((total, item) => total + Number(item.price || 0) * item.quantity, 0);
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const pendingPayments = paymentSummary.pendingPayments + paymentSummary.reviewPayments;
  const paymentMetricsUnavailable = paymentsLoading || Boolean(paymentsError);

  useEffect(() => {
    if (pendingPayments === 0) return undefined;
    const timer = window.setInterval(() => {
      setPaymentRefreshKey((current) => current + 1);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [pendingPayments]);

  const handleAddToCart = (product) => {
    const id = getProductId(product);
    const currentQuantity = cart.find((item) => getProductId(item) === id)?.quantity || 0;
    const stock = Number(product.stock);
    if (Number.isFinite(stock) && currentQuantity >= stock) {
      setNotice(`Only ${stock} ${stock === 1 ? 'unit is' : 'units are'} available for ${getProductName(product)}.`);
      return;
    }
    const nextCart = addToCart(product);
    setCart(nextCart);
    setNotice(`${getProductName(product)} added to your cart.`);
  };

  const scrollFeatured = (direction) => {
    const track = featuredTrackRef.current;
    const firstCard = track?.firstElementChild;
    if (!track || !firstCard) return;

    const gap = Number.parseFloat(window.getComputedStyle(track).gap) || 0;
    track.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: 'smooth',
    });
  };

  const startCheckout = (items, clearCartOnSuccess = false) => {
    if (!items.length) return;
    setCheckout({ items, clearCartOnSuccess });
  };

  const handlePaymentComplete = useCallback((transaction) => {
    setPayments((current) => [
      transaction,
      ...current.filter((item) => item.checkoutRequestID !== transaction.checkoutRequestID),
    ].slice(0, 10));
    setPaymentPage(1);
    setPaymentRefreshKey((current) => current + 1);
    if (checkout?.clearCartOnSuccess) {
      writeCart([]);
      setCart([]);
    }
  }, [checkout]);

  const updateCustomerProfile = async (updates) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) throw new Error('Your session expired. Please sign in again.');
    const response = await fetch(`${BACKEND_URL}/api/customer/profile`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });
    const data = await response.json();
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      navigate('/login', { replace: true });
      throw new Error('Your session expired. Please sign in again.');
    }
    if (response.status === 403) {
      navigate('/unauthorized', { replace: true });
      throw new Error('You are not allowed to update this profile.');
    }
    if (!response.ok) throw new Error(data.message || 'Could not save your profile.');
    setProfileLoadError('');
    return data.profile;
  };

  const toggleWishlist = (product) => {
    const id = String(getProductId(product));
    const nextWishlist = wishlist.includes(id)
      ? wishlist.filter((itemId) => itemId !== id)
      : [...wishlist, id];
    writeWishlist(nextWishlist);
    setWishlist(nextWishlist);
  };

  const changeQuantity = (productId, change) => {
    const item = cart.find((cartItem) => getProductId(cartItem) === productId);
    if (change > 0 && item && Number.isFinite(Number(item.stock)) && item.quantity >= Number(item.stock)) {
      setNotice(`Only ${item.stock} ${Number(item.stock) === 1 ? 'unit is' : 'units are'} available for ${getProductName(item)}.`);
      return;
    }
    const nextCart = cart
      .map((item) => (getProductId(item) === productId
        ? { ...item, quantity: item.quantity + change }
        : item))
      .filter((item) => item.quantity > 0);
    writeCart(nextCart);
    setCart(nextCart);
  };

  const removeFromCart = (productId) => {
    const nextCart = cart.filter((item) => getProductId(item) !== productId);
    writeCart(nextCart);
    setCart(nextCart);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await fetch(`${BACKEND_URL}/auth/logout`, { method: 'GET', credentials: 'include' });
    } catch (logoutError) {
      console.error('Could not end the server session:', logoutError);
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem('pending_otp_email');
      navigate('/login', { replace: true });
    }
  };

  const selectSection = (section) => {
    setActiveSection(section);
    setMobileNavOpen(false);
    if (section === 'dashboard' || section === 'orders') {
      setPaymentPage(1);
      setPaymentRefreshKey((current) => current + 1);
    }
    setNotice('');
    setAccountNotice('');
    setAccountError('');
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  };

  const handleAddressSubmit = async (event) => {
    event.preventDefault();
    const nextAddress = {
      ...addressForm,
      id: editingAddressId || `${Date.now()}`,
      isDefault: addressForm.isDefault || addresses.length === 0,
    };
    let nextAddresses = addresses.filter((address) => address.id !== editingAddressId);
    if (nextAddress.isDefault) {
      nextAddresses = nextAddresses.map((address) => ({ ...address, isDefault: false }));
    } else if (!nextAddresses.some((address) => address.isDefault)) {
      nextAddress.isDefault = true;
    }
    nextAddresses = [nextAddress, ...nextAddresses];

    try {
      const profile = await updateCustomerProfile({ addresses: nextAddresses });
      setAddresses(profile.addresses);
      setAddressForm(EMPTY_ADDRESS);
      setEditingAddressId('');
      setAccountError('');
      setAccountNotice('Address saved.');
    } catch (saveError) {
      setAccountError(saveError.message || 'Could not save the address.');
      setAccountNotice('');
    }
  };

  const editAddress = (address) => {
    setAddressForm({
      fullName: address.fullName || '',
      phone: address.phone || '',
      addressLine: address.addressLine || '',
      city: address.city || '',
      county: address.county || '',
      isDefault: Boolean(address.isDefault),
    });
    setEditingAddressId(address.id);
    setAccountNotice('');
    setAccountError('');
  };

  const deleteAddress = async (addressId) => {
    let nextAddresses = addresses.filter((address) => address.id !== addressId);
    if (addresses.find((address) => address.id === addressId)?.isDefault && nextAddresses.length) {
      nextAddresses = nextAddresses.map((address, index) => ({ ...address, isDefault: index === 0 }));
    }
    try {
      const profile = await updateCustomerProfile({ addresses: nextAddresses });
      setAddresses(profile.addresses);
      if (editingAddressId === addressId) {
        setAddressForm(EMPTY_ADDRESS);
        setEditingAddressId('');
      }
      setAccountError('');
      setAccountNotice('Address removed.');
    } catch (saveError) {
      setAccountError(saveError.message || 'Could not remove the address.');
      setAccountNotice('');
    }
  };

  const setDefaultAddress = async (addressId) => {
    const nextAddresses = addresses.map((address) => ({
      ...address,
      isDefault: address.id === addressId,
    }));
    try {
      const profile = await updateCustomerProfile({ addresses: nextAddresses });
      setAddresses(profile.addresses);
      setAccountError('');
      setAccountNotice('Default address updated.');
    } catch (saveError) {
      setAccountError(saveError.message || 'Could not update the default address.');
      setAccountNotice('');
    }
  };

  const savePaymentPhone = async (event) => {
    event.preventDefault();
    const normalizedPhone = phoneDraft.replace(/[\s-]/g, '');
    if (!/^(?:\+?254|0)[17]\d{8}$/.test(normalizedPhone)) {
      setAccountError('Enter a valid Kenyan mobile number, such as 0712345678.');
      setAccountNotice('');
      return;
    }
    const localPhone = normalizedPhone.startsWith('+254')
      ? `0${normalizedPhone.slice(4)}`
      : normalizedPhone.startsWith('254')
        ? `0${normalizedPhone.slice(3)}`
        : normalizedPhone;
    try {
      const profile = await updateCustomerProfile({ mpesaPhone: localPhone });
      setSavedPhone(profile.mpesaPhone || localPhone);
      setPhoneDraft(profile.mpesaPhone || localPhone);
      setAccountError('');
      setAccountNotice('M-Pesa number saved to your account.');
    } catch (saveError) {
      setAccountError(saveError.message || 'Could not save the M-Pesa number.');
      setAccountNotice('');
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    try {
      const profile = await updateCustomerProfile({ name: profileName, phone: profilePhone });
      setProfileName(profile.name || '');
      setProfilePhone(profile.phone || '');
      try {
        localStorage.setItem(USER_KEY, JSON.stringify({ ...user, name: profile.name, phone: profile.phone }));
      } catch (storageError) {
        console.error('Could not update cached user profile:', storageError);
      }
      setAccountError('');
      setAccountNotice('Profile updated.');
    } catch (saveError) {
      setAccountError(saveError.message || 'Could not update your profile.');
      setAccountNotice('');
    }
  };

  const sendChatMessage = async (event) => {
    event.preventDefault();
    const message = chatInput.trim();
    if (!message || chatLoading) return;

    const nextMessages = [...chatMessages, { role: 'user', content: message }];
    setChatMessages(nextMessages);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: chatMessages.slice(-10),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'The AI assistant is unavailable.');
      setChatMessages((current) => [...current, { role: 'assistant', content: data.reply }]);
    } catch (chatError) {
      setChatMessages((current) => [
        ...current,
        { role: 'assistant', content: chatError.message || 'The AI assistant is unavailable.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const productCards = (items, className = '') => (
    <div
      ref={className ? featuredTrackRef : undefined}
      className={`customer-product-grid${className ? ` ${className}` : ''}`}
    >
      {items.map((product) => {
        const id = String(getProductId(product));
        const image = getProductImage(product);
        const isWishlisted = wishlist.includes(id);
        const isOutOfStock = Number(product.stock || 0) <= 0;
        return (
          <article className="customer-product-card" key={id}>
            <div className="customer-product-image">
              <img
                src={image || DEFAULT_PRODUCT_IMAGE}
                alt={getProductName(product)}
                loading="lazy"
                onError={(event) => { event.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }}
              />
              <button
                className={`wishlist-toggle${isWishlisted ? ' is-wishlisted' : ''}`}
                type="button"
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={isWishlisted}
                onClick={() => toggleWishlist(product)}
              >
                <IconHeart size={17} />
              </button>
            </div>
            <div className="customer-product-details">
              <span className="product-category">{product.category || 'Collection'}</span>
              <h3 title={getProductName(product)}>{getProductName(product)}</h3>
              <p className="product-vendor">{product.vendorName || 'African Collection'}</p>
              <div className="customer-product-footer">
                <strong>{formatPrice(product.price)}</strong>
                <div className="customer-product-actions">
                  <button
                    type="button"
                    className="add-cart-button"
                    disabled={isOutOfStock}
                    onClick={() => handleAddToCart(product)}
                  >
                    <IconCart size={15} /> {isOutOfStock ? 'Sold out' : 'Add'}
                  </button>
                  <button
                    type="button"
                    className="buy-now-button"
                    disabled={isOutOfStock}
                    onClick={() => startCheckout([{ ...product, quantity: 1 }])}
                  >
                    Buy now
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderMainContent = () => {
    if (activeSection === 'orders') {
      const firstVisiblePayment = paymentPagination.total
        ? (paymentPagination.page - 1) * paymentPagination.limit + 1
        : 0;
      const lastVisiblePayment = Math.min(
        paymentPagination.page * paymentPagination.limit,
        paymentPagination.total,
      );
      return (
        <section className="customer-panel">
          <div className="panel-heading">
            <div><h2>Recent Orders</h2><p>Checkout and payment updates</p></div>
          </div>
          {paymentsError && (
            <div className="payment-history-error" role="alert">
              <span>{paymentsError}</span>
              <button type="button" className="text-link" onClick={() => setPaymentRefreshKey((current) => current + 1)}>
                Try again
              </button>
            </div>
          )}
          {paymentsLoading && payments.length === 0 ? (
            <p className="inline-empty">Loading your payment history...</p>
          ) : payments.length ? (
            <ul className="order-history-list">
              {payments.map((payment) => (
                <li key={payment.checkoutRequestID}>
                  <div className="order-history-main">
                    <strong>{payment.items?.map((item) => `${item.name} × ${item.quantity}`).join(', ') || 'African Collection order'}</strong>
                    <small>{new Date(payment.transactionDate || payment.createdAt).toLocaleString('en-KE')}</small>
                    {payment.mpesaReceiptNumber && <small>M-Pesa receipt: {payment.mpesaReceiptNumber}</small>}
                    {payment.deliveryAddress && (
                      <small>Delivery to: {payment.deliveryAddress.addressLine}, {payment.deliveryAddress.city}</small>
                    )}
                    {getPaymentStatus(payment) === 'failed' && payment.resultDesc && (
                      <small>{payment.resultDesc}</small>
                    )}
                  </div>
                  <strong>{formatPrice(payment.amount)}</strong>
                  <span className={`payment-status status-${getPaymentStatus(payment)}`}>
                    {getPaymentStatus(payment) === 'successful' && <IconCheck size={15} />}
                    {getPaymentStatus(payment)}
                  </span>
                  {getPaymentStatus(payment) === 'successful' && payment.mpesaReceiptNumber && (
                    <button type="button" className="payment-receipt-link" onClick={() => setSelectedReceipt(payment)}>
                      View receipt
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : !paymentsLoading && !paymentsError ? (
            <div className="customer-empty-panel">
              <IconPackage size={36} />
              <h2>No orders yet</h2>
              <p>Your M-Pesa payments and orders will appear here.</p>
              <button type="button" className="primary-button" onClick={() => selectSection('shop')}>Explore products</button>
            </div>
          ) : null}
          {paymentPagination.totalPages > 1 && (
            <div className="payment-history-pagination" aria-label="Payment history pages">
              <span>Showing {firstVisiblePayment}–{lastVisiblePayment} of {paymentPagination.total} payments</span>
              <div>
                <button
                  type="button"
                  onClick={() => setPaymentPage(Math.max(1, paymentPagination.page - 1))}
                  disabled={paymentPagination.page <= 1 || paymentsLoading}
                >
                  Previous
                </button>
                <span>Page {paymentPagination.page} of {paymentPagination.totalPages}</span>
                <button
                  type="button"
                  onClick={() => setPaymentPage(Math.min(paymentPagination.totalPages, paymentPagination.page + 1))}
                  disabled={paymentPagination.page >= paymentPagination.totalPages || paymentsLoading}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      );
    }

    if (activeSection === 'wishlist') {
      return (
        <section className="customer-panel">
          <div className="panel-heading">
            <div><h2>My Wishlist</h2><p>Your saved favorites</p></div>
            <span className="product-count">{wishlistProducts.length} items</span>
          </div>
          {wishlistProducts.length
            ? productCards(wishlistProducts)
            : <p className="inline-empty">Tap the heart on a product to save it here.</p>}
        </section>
      );
    }

    if (activeSection === 'cart') {
      return (
        <section className="customer-panel">
          <div className="panel-heading">
            <div><h2>My Cart</h2><p>Review items before checkout</p></div>
            <span className="product-count">{cartItemCount} items</span>
          </div>
          <CartContents cart={cart} onChangeQuantity={changeQuantity} onRemove={removeFromCart} />
          <div className="cart-total"><span>Total</span><strong>{formatPrice(cartTotal)}</strong></div>
          {cart.length > 0 && (
            <button type="button" className="pay-cart-button" onClick={() => startCheckout(cart, true)}>
              Proceed to M-Pesa payment
            </button>
          )}
        </section>
      );
    }

    if (activeSection === 'addresses') {
      return (
        <section className="customer-panel account-panel">
          <div className="panel-heading">
            <div><h2>My Addresses</h2><p>Save and manage your delivery details</p></div>
          </div>
          {profileLoading && <p className="inline-empty">Loading saved addresses...</p>}
          {profileLoadError && <p className="inline-error" role="alert">{profileLoadError}</p>}
          {accountNotice && <p className="account-notice" role="status">{accountNotice}</p>}
          {accountError && <p className="inline-error" role="alert">{accountError}</p>}
          <p className="account-storage-note">
            Addresses are saved to your account and can be selected during M-Pesa checkout.
          </p>
          {addresses.length > 0 && (
            <div className="saved-address-list">
              {addresses.map((address) => (
                <article className="saved-address-card" key={address.id}>
                  <div>
                    <strong>{address.fullName}</strong>
                    {address.isDefault && <span className="default-address-badge">Default</span>}
                    <p>{address.addressLine}, {address.city}, {address.county}</p>
                    <small>{address.phone}</small>
                  </div>
                  <div className="address-actions">
                    {!address.isDefault && (
                      <button type="button" className="text-link" onClick={() => setDefaultAddress(address.id)}>Make default</button>
                    )}
                    <button type="button" className="text-link" onClick={() => editAddress(address)}>Edit</button>
                    <button type="button" className="text-link address-remove" onClick={() => deleteAddress(address.id)}>Remove</button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <form className="account-form" onSubmit={handleAddressSubmit}>
            <h3>{editingAddressId ? 'Edit address' : 'Add an address'}</h3>
            <div className="account-form-grid">
              <label>
                Full name
                <input
                  required
                  maxLength="100"
                  value={addressForm.fullName}
                  onChange={(event) => setAddressForm((current) => ({ ...current, fullName: event.target.value }))}
                />
              </label>
              <label>
                Phone number
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  value={addressForm.phone}
                  onChange={(event) => setAddressForm((current) => ({ ...current, phone: event.target.value }))}
                />
              </label>
              <label className="account-form-wide">
                Street / delivery address
                <input
                  required
                  maxLength="180"
                  value={addressForm.addressLine}
                  onChange={(event) => setAddressForm((current) => ({ ...current, addressLine: event.target.value }))}
                />
              </label>
              <label>
                Town / city
                <input
                  required
                  maxLength="80"
                  value={addressForm.city}
                  onChange={(event) => setAddressForm((current) => ({ ...current, city: event.target.value }))}
                />
              </label>
              <label>
                County
                <input
                  required
                  maxLength="80"
                  value={addressForm.county}
                  onChange={(event) => setAddressForm((current) => ({ ...current, county: event.target.value }))}
                />
              </label>
            </div>
            <label className="default-address-toggle">
              <input
                type="checkbox"
                checked={addressForm.isDefault}
                onChange={(event) => setAddressForm((current) => ({ ...current, isDefault: event.target.checked }))}
              />
              Set as default address
            </label>
            <div className="account-form-actions">
              {editingAddressId && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setAddressForm(EMPTY_ADDRESS);
                    setEditingAddressId('');
                  }}
                >
                  Cancel edit
                </button>
              )}
              <button type="submit" className="primary-button" disabled={profileLoading}>
                {editingAddressId ? 'Save address' : 'Add address'}
              </button>
            </div>
          </form>
        </section>
      );
    }

    if (activeSection === 'payment-methods') {
      return (
        <section className="customer-panel account-panel">
          <div className="panel-heading">
            <div><h2>Payment Methods</h2><p>Manage your M-Pesa checkout number</p></div>
          </div>
          {profileLoading && <p className="inline-empty">Loading saved payment method...</p>}
          {profileLoadError && <p className="inline-error" role="alert">{profileLoadError}</p>}
          {accountNotice && <p className="account-notice" role="status">{accountNotice}</p>}
          {accountError && <p className="inline-error" role="alert">{accountError}</p>}
          <article className="saved-payment-card">
            <span className="mpesa-mark">M-PESA</span>
            <div>
              <strong>Mobile money</strong>
              <p>{savedPhone || 'No M-Pesa number saved'}</p>
            </div>
            <span className="payment-method-active">{savedPhone ? 'Saved' : 'Not set up'}</span>
          </article>
          <form className="account-form payment-method-form" onSubmit={savePaymentPhone}>
            <h3>{savedPhone ? 'Update M-Pesa number' : 'Add M-Pesa number'}</h3>
            <label>
              Kenyan mobile number
              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="0712 345 678"
                value={phoneDraft}
                onChange={(event) => setPhoneDraft(event.target.value)}
                required
              />
            </label>
            <p className="account-storage-note">Saved to your account and prefilled at checkout. Your number is only sent when you request an M-Pesa payment.</p>
            <button type="submit" className="primary-button" disabled={profileLoading}>Save M-Pesa number</button>
          </form>
        </section>
      );
    }

    if (activeSection === 'support') {
      return (
        <section className="customer-panel account-panel support-panel">
          <div className="panel-heading">
            <div><h2>Customer Support</h2><p>Quick help for shopping and account tasks</p></div>
          </div>
          <div className="support-faq-grid">
            <article>
              <h3>How do I pay?</h3>
              <p>Add available products to your cart and choose M-Pesa checkout. Approve the STK prompt on your phone.</p>
              <button type="button" className="text-link" onClick={() => selectSection('payment-methods')}>Manage M-Pesa number</button>
            </article>
            <article>
              <h3>Where can I see my purchases?</h3>
              <p>Payment attempts and confirmation updates are listed in Recent Orders.</p>
              <button type="button" className="text-link" onClick={() => selectSection('orders')}>View my orders</button>
            </article>
            <article>
              <h3>How do I manage my account?</h3>
              <p>Update your contact details and saved addresses from the account menu.</p>
              <button type="button" className="text-link" onClick={() => selectSection('addresses')}>Manage addresses</button>
            </article>
          </div>
          {import.meta.env.VITE_SUPPORT_EMAIL ? (
            <a className="support-contact-link" href={`mailto:${import.meta.env.VITE_SUPPORT_EMAIL}`}>Email customer support</a>
          ) : (
            <p className="account-storage-note">Direct support email is not configured yet. Ask the store administrator for help.</p>
          )}
        </section>
      );
    }

    if (activeSection === 'profile') {
      return (
        <section className="customer-panel account-panel">
          <div className="panel-heading">
            <div><h2>My Profile</h2><p>Update your account contact details</p></div>
          </div>
          {profileLoading && <p className="inline-empty">Loading your profile...</p>}
          {profileLoadError && <p className="inline-error" role="alert">{profileLoadError}</p>}
          {accountNotice && <p className="account-notice" role="status">{accountNotice}</p>}
          {accountError && <p className="inline-error" role="alert">{accountError}</p>}
          <form className="account-form payment-method-form" onSubmit={saveProfile}>
            <label>
              Full name
              <input
                required
                maxLength="100"
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
              />
            </label>
            <label>
              Email address
              <input type="email" value={user.email || ''} disabled />
            </label>
            <label>
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                value={profilePhone}
                onChange={(event) => setProfilePhone(event.target.value)}
              />
            </label>
            <button type="submit" className="primary-button" disabled={profileLoading}>Save profile</button>
          </form>
        </section>
      );
    }

    if (activeSection === 'settings') {
      return (
        <section className="customer-panel customer-empty-panel">
          <IconSettings size={36} />
          <h2>Settings</h2>
          <p>Manage the details used for shopping and checkout.</p>
          <div className="account-shortcuts">
            <button type="button" className="text-link" onClick={() => selectSection('profile')}>Edit profile</button>
            <button type="button" className="text-link" onClick={() => selectSection('addresses')}>Manage addresses</button>
            <button type="button" className="text-link" onClick={() => selectSection('payment-methods')}>Manage payment methods</button>
          </div>
        </section>
      );
    }

    const isShop = activeSection === 'shop';
    const displayedProducts = isShop ? matchingProducts : matchingProducts.slice(0, 10);

    return (
      <>
        {!isShop && (
          <section className="customer-hero">
            <div className="hero-copy">
              <span className="hero-eyebrow">AFRICAN COLLECTION</span>
              <h1>Hello, {displayName}! <span aria-hidden="true">👋</span></h1>
              <p>Discover beautiful African fashion, explore new collections and enjoy your shopping experience.</p>
              <button type="button" className="primary-button" onClick={() => selectSection('shop')}>
                Start Shopping <span aria-hidden="true">→</span>
              </button>
            </div>
            {products.length > 0 && (
              <div className="hero-product-window" aria-label="Featured product images">
                <div className="hero-product-track">
                  {[0, 1].map((copy) => (
                    <div className="hero-product-group" key={copy} aria-hidden={copy === 1}>
                      {products.slice(0, 6).map((product) => (
                        <img
                          key={String(getProductId(product))}
                          src={getProductImage(product)}
                          alt={copy === 0 ? getProductName(product) : ''}
                          loading="lazy"
                          draggable="false"
                          onError={(event) => { event.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className="customer-stats" aria-label="Shopping summary">
          <StatCard icon={<IconPackage size={21} />} label="Total Checkouts" value={paymentMetricsUnavailable ? '—' : paymentSummary.totalPayments} hint="All checkout attempts" tone="violet" />
          <StatCard icon={<IconClock size={21} />} label="Pending Payments" value={paymentMetricsUnavailable ? '—' : pendingPayments} hint="Awaiting M-Pesa confirmation" tone="orange" />
          <StatCard icon={<IconCheck size={21} />} label="Paid Checkouts" value={paymentMetricsUnavailable ? '—' : paymentSummary.successfulPayments} hint="Payment confirmed" tone="green" />
          <StatCard icon={<span className="currency-icon">KSh</span>} label="Total Spent" value={paymentMetricsUnavailable ? '—' : formatPrice(paymentSummary.totalSpent)} hint="Successful payments" tone="blue" />
        </section>
        <section className="customer-panel top-categories-panel" aria-label="Top categories">
          <div className="panel-heading">
            <div><h2>Top Categories</h2></div>
          </div>
          <div className="top-categories-grid">
            {[
              { value: 'all', label: 'All Products', icon: <IconPackage size={25} /> },
              { value: 'electronics', label: 'Electronics', icon: <IconMonitor size={25} /> },
              { value: 'handbags-wallets', label: 'Handbags and Wallets', icon: <IconPackage size={25} /> },
              { value: 'clothing', label: 'Fashion', icon: <IconShirt size={25} /> },
              { value: 'shoes', label: 'Shoes', icon: <IconCart size={25} /> },
              { value: 'accessories', label: 'Accessories', icon: <IconHeart size={25} /> },
              { value: 'watches', label: 'Watches', icon: <IconWatch size={25} /> },
            ].map((item) => (
              <button
                type="button"
                key={item.value}
                className="top-category-card"
                onClick={() => setCategory(item.value)}
                aria-pressed={category === item.value}
              >
                <span className="top-category-icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>
        <section className={`customer-panel products-panel${isShop ? '' : ' featured-products-panel'}`} id="products">
          <div className="panel-heading">
            <div>
              <h2>{isShop ? 'Shop Products' : 'Top deals & Featured'}</h2>
              <p>Find something special for yourself.</p>
            </div>
            <div className="featured-heading-actions">
              <span className="product-count">{matchingProducts.length} products</span>
              {!isShop && (
                <div className="featured-carousel-controls" aria-label="Featured products carousel controls">
                  <button
                    type="button"
                    aria-label="Scroll featured products left"
                    onClick={() => scrollFeatured(-1)}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Scroll featured products right"
                    onClick={() => scrollFeatured(1)}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="product-filters">
            <label className="dashboard-search">
              <IconSearch size={17} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
              />
            </label>
            <select value={sortOption} onChange={(event) => setSortOption(event.target.value)} aria-label="Sort products">
              <option value="newest">Sort: Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
          {notice && <p className="cart-notice" role="status">{notice}</p>}
          {loading ? (
            <p className="inline-empty">Loading products...</p>
          ) : error ? (
            <p className="inline-error" role="alert">{error}</p>
          ) : displayedProducts.length ? (
            isShop
              ? productCards(displayedProducts)
              : productCards(displayedProducts, 'featured-product-track')
          ) : (
            <p className="inline-empty">No products match your search yet.</p>
          )}
          {!isShop && !loading && matchingProducts.length > displayedProducts.length && (
            <button type="button" className="view-products-button" onClick={() => selectSection('shop')}>View all products →</button>
          )}
        </section>
      </>
    );
  };

  return (
    <div className="customer-dashboard">
      {mobileNavOpen && (
        <button
          className="customer-sidebar-overlay"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <aside className={`customer-sidebar${mobileNavOpen ? ' is-open' : ''}`} id="customer-navigation">
        <button className="customer-brand" type="button" onClick={() => selectSection('dashboard')}>
          <span className="brand-symbol"><IconGlobe size={25} /></span>
          <span><strong>AFRICAN</strong><small>COLLECTION</small></span>
        </button>
        <p className="sidebar-label">MENU</p>
        <nav className="customer-nav" aria-label="Customer navigation">
          <NavButton active={activeSection === 'dashboard'} icon={<IconGlobe size={19} />} label="Dashboard" onClick={() => selectSection('dashboard')} />
          <NavButton active={activeSection === 'shop'} icon={<IconPackage size={19} />} label="Shop Products" onClick={() => selectSection('shop')} />
          <NavButton active={activeSection === 'orders'} icon={<IconPackage size={19} />} label="Recent Orders" onClick={() => selectSection('orders')} />
          <NavButton active={activeSection === 'wishlist'} icon={<IconHeart size={19} />} label="Wishlist" count={wishlist.length} onClick={() => selectSection('wishlist')} />
          <NavButton active={activeSection === 'cart'} icon={<IconCart size={19} />} label="My Cart" count={cartItemCount} onClick={() => selectSection('cart')} />
        </nav>
        <p className="sidebar-label account-label">ACCOUNT</p>
        <nav className="customer-nav" aria-label="Account navigation">
          <NavButton active={activeSection === 'profile'} icon={<IconUser size={19} />} label="My Profile" onClick={() => selectSection('profile')} />
          <NavButton active={activeSection === 'addresses'} icon={<IconPackage size={19} />} label="Addresses" onClick={() => selectSection('addresses')} />
          <NavButton active={activeSection === 'payment-methods'} icon={<IconCart size={19} />} label="Payment Methods" onClick={() => selectSection('payment-methods')} />
          <NavButton active={activeSection === 'settings'} icon={<IconSettings size={19} />} label="Settings" onClick={() => selectSection('settings')} />
        </nav>
        <div className="support-card">
          <span className="support-icon"><IconBell size={23} /></span>
          <strong>Need Help?</strong>
          <p>Find answers about shopping, payments, and your account.</p>
          <button type="button" onClick={() => selectSection('support')}>Contact Support</button>
        </div>
        <button className="sidebar-logout" type="button" onClick={handleLogout} disabled={isLoggingOut}>
          <IconLogout size={18} /><span>{isLoggingOut ? 'Signing out...' : 'Logout'}</span>
        </button>
      </aside>

      <div className="customer-content">
        <header className="customer-topbar">
          <button
            className="customer-menu-toggle"
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="customer-navigation"
          >
            <span aria-hidden="true">{mobileNavOpen ? '×' : '☰'}</span>
          </button>
          <label className="topbar-search">
            <IconSearch size={18} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products..."
              aria-label="Search all products"
            />
          </label>
          <div className="topbar-user">
            <button
              className="topbar-notifications"
              type="button"
              aria-label={`Notifications, ${pendingPayments} pending payments`}
              aria-expanded={notificationsOpen}
              onClick={() => {
                setNotificationsOpen(!notificationsOpen);
                setProfileMenuOpen(false);
              }}
            >
              <IconBell size={19} />
              {pendingPayments > 0 && <span>{pendingPayments}</span>}
            </button>
            <button className="topbar-cart" type="button" onClick={() => selectSection('cart')} aria-label={`Open cart, ${cartItemCount} items`}>
              <IconCart size={19} /><span>{cartItemCount}</span>
            </button>
            <div className="topbar-profile-menu">
              <button
                className="topbar-profile"
                type="button"
                aria-expanded={profileMenuOpen}
                onClick={() => {
                  setProfileMenuOpen(!profileMenuOpen);
                  setNotificationsOpen(false);
                }}
              >
                {user.avatar
                  ? <img className="avatar" src={user.avatar} alt="" />
                  : <span className="avatar avatar-initials">{initials}</span>}
                <span className="topbar-user-name"><strong>{displayName}</strong><small>Customer</small></span>
                <span className="profile-chevron">⌄</span>
              </button>
              {profileMenuOpen && (
                <div className="customer-popover profile-popover">
                  <button type="button" onClick={() => selectSection('profile')}>My Profile</button>
                  <button type="button" onClick={() => selectSection('settings')}>Settings</button>
                  <button type="button" onClick={handleLogout}>Logout</button>
                </div>
              )}
            </div>
            {notificationsOpen && (
              <div className="customer-popover notification-popover">
                <strong>Notifications</strong>
                {payments.length ? (
                  payments.slice(0, 3).map((payment) => (
                    <p key={payment.checkoutRequestID}>
                      {getPaymentStatus(payment) === 'pending' ? 'Payment awaiting approval' : `Payment ${getPaymentStatus(payment)}`}
                      <small>{payment.items?.[0]?.name || 'African Collection order'}</small>
                    </p>
                  ))
                ) : <p>{paymentsLoading ? 'Loading payment updates...' : paymentsError ? 'Payment updates could not be loaded.' : 'No payment updates yet.'}</p>}
                <button type="button" onClick={() => selectSection('orders')}>View orders</button>
              </div>
            )}
          </div>
        </header>

        <main className="customer-main">
          {activeSection === 'dashboard' ? (
            <div className="dashboard-columns">
              <div className="dashboard-primary">{renderMainContent()}</div>
            </div>
          ) : renderMainContent()}
        </main>
        <footer className="customer-footer">
          <div className="customer-footer-content">
            <div className="customer-footer-brand">
              <strong>AFRICAN COLLECTION</strong>
              <p>Discover beautiful African fashion and shop with confidence.</p>
            </div>
            <nav className="customer-footer-links" aria-label="Shop links">
              <strong>Shop</strong>
              <button type="button" onClick={() => { setCategory('all'); selectSection('shop'); }}>All Products</button>
              <button type="button" onClick={() => { setCategory('electronics'); selectSection('shop'); }}>Electronics</button>
              <button type="button" onClick={() => { setCategory('handbags-wallets'); selectSection('shop'); }}>Handbags and Wallets</button>
              <button type="button" onClick={() => { setCategory('clothing'); selectSection('shop'); }}>Fashion</button>
              <button type="button" onClick={() => { setCategory('shoes'); selectSection('shop'); }}>Shoes</button>
              <button type="button" onClick={() => { setCategory('accessories'); selectSection('shop'); }}>Accessories</button>
              <button type="button" onClick={() => { setCategory('watches'); selectSection('shop'); }}>Watches</button>
            </nav>
            <nav className="customer-footer-links" aria-label="Customer help">
              <strong>Customer Care</strong>
              <button type="button" onClick={() => selectSection('orders')}>Recent Orders</button>
              <button type="button" onClick={() => selectSection('support')}>Contact Support</button>
              <button type="button" onClick={() => selectSection('profile')}>My Account</button>
            </nav>
          </div>
          <div className="customer-footer-bottom">
            <span>© 2026 African Collection. All rights reserved.</span>
            <span>Made for shoppers across Africa</span>
          </div>
        </footer>
      </div>
      <div className={`ai-chat${chatOpen ? ' open' : ''}`}>
        {chatOpen && (
          <section className="ai-chat-panel" aria-label="African Collection AI assistant">
            <header className="ai-chat-header">
              <div><strong>Shopping Assistant</strong><small>AI-powered help</small></div>
              <button type="button" onClick={() => setChatOpen(false)} aria-label="Close AI assistant"><IconX size={18} /></button>
            </header>
            <div className="ai-chat-messages" aria-live="polite">
              {chatMessages.map((item, index) => (
                <p className={`ai-chat-message ${item.role}`} key={`${item.role}-${index}`}>{item.content}</p>
              ))}
              {chatLoading && <p className="ai-chat-message assistant ai-chat-loading">Thinking...</p>}
            </div>
            <form className="ai-chat-form" onSubmit={sendChatMessage}>
              <input
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                placeholder="Ask about products..."
                maxLength={2000}
                aria-label="Message the AI assistant"
              />
              <button type="submit" disabled={chatLoading || !chatInput.trim()} aria-label="Send message">Send</button>
            </form>
          </section>
        )}
        <button
          className="ai-chat-toggle"
          type="button"
          onClick={() => setChatOpen((current) => !current)}
          aria-expanded={chatOpen}
          aria-label={chatOpen ? 'Close AI assistant' : 'Open AI assistant'}
        >
          {chatOpen ? <IconX size={22} /> : <span aria-hidden="true">AI</span>}
        </button>
      </div>
      {checkout && (
        <PaymentModal
          items={checkout.items}
          onClose={() => {
            setCheckout(null);
            setPaymentPage(1);
            setPaymentRefreshKey((current) => current + 1);
          }}
          onPaid={handlePaymentComplete}
          initialPhone={savedPhone}
          addresses={addresses}
        />
      )}
      {selectedReceipt && (
        <PaymentReceipt
          transaction={selectedReceipt}
          customerName={displayName}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, hint, tone }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <span className="stat-icon">{icon}</span>
      <span className="stat-copy"><small>{label}</small><strong>{value}</strong><small>{hint}</small></span>
    </article>
  );
}

function NavButton({ active, icon, label, count, onClick }) {
  return (
    <button className={`customer-nav-button${active ? ' active' : ''}`} type="button" onClick={onClick} aria-label={label} title={label}>
      {icon}<span>{label}</span>{count > 0 && <small>{count}</small>}
    </button>
  );
}

function CartContents({ cart, onChangeQuantity, onRemove, compact = false }) {
  if (!cart.length) return <p className="inline-empty cart-empty">Your cart is empty. Add something you love.</p>;

  return (
    <ul className={`cart-items${compact ? ' compact' : ''}`}>
      {cart.map((item) => {
        const id = getProductId(item);
        const image = getProductImage(item);
        return (
          <li className="cart-item" key={id}>
            <img src={image || DEFAULT_PRODUCT_IMAGE} alt="" />
            <div className="cart-item-info">
              <strong title={getProductName(item)}>{getProductName(item)}</strong>
              <span>{formatPrice(item.price)}</span>
              <div className="quantity-control">
                <button type="button" onClick={() => onChangeQuantity(id, -1)} aria-label={`Decrease ${getProductName(item)} quantity`}>−</button>
                <span>{item.quantity}</span>
                <button type="button" onClick={() => onChangeQuantity(id, 1)} aria-label={`Increase ${getProductName(item)} quantity`}><IconPlus size={12} /></button>
              </div>
            </div>
            <button className="remove-cart-item" type="button" onClick={() => onRemove(id)} aria-label={`Remove ${getProductName(item)} from cart`}>
              <IconX size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
