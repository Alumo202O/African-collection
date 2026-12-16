import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AdminFinance from "./AdminFinance";
import "./Dashboard.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
const API_URL = `${BACKEND_URL}/api`;
const TOKEN_KEY = "jwt_token";

/* ── Inline SVG icons (no extra deps) ── */
const Icon = ({ path, size = 20, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {path}
  </svg>
);

const icons = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  products: (
    <>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </>
  ),
  orders: (
    <>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </>
  ),
  customers: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  payments: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </>
  ),
  trendUp: (
    <>
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </>
  ),
  trendDown: (
    <>
      <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
      <polyline points="16 17 22 17 22 11" />
    </>
  ),
  wallet: (
    <>
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </>
  ),
  cart: (
    <>
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </>
  ),
  box: (
    <>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <polyline points="3.3 7 12 12 20.7 7" />
      <line x1="12" y1="22" x2="12" y2="12" />
    </>
  ),
  users: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  chevronDown: <polyline points="6 9 12 15 18 9" />,
  menu: (
    <>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </>
  ),
};

/* ── Admin sections backed by the current application APIs ── */
const NAV_ITEMS = [
  { label: "Overview", href: "/admin/dashboard", icon: icons.dashboard },
  { label: "Products", href: "/admin/products", icon: icons.products },
  { label: "Categories", href: "/admin/dashboard#categories", icon: icons.box },
  { label: "Orders", href: "/admin/dashboard#orders", icon: icons.orders },
  { label: "Customers", href: "/admin/customers", icon: icons.customers },
  { label: "Vendors", href: "/admin/dashboard#vendors", icon: icons.users },
  { label: "Payments", href: "/admin/dashboard#payments", icon: icons.payments },
  { label: "Finance", href: "/admin/dashboard#finance", icon: icons.wallet },
  { label: "Reports & Analytics", href: "/admin/dashboard#analytics", icon: icons.trendUp },
];

const statusVariant = (status) => {
  if (status === "successful") return "success";
  if (status === "pending") return "warning";
  if (status === "review") return "warning";
  if (status === "failed") return "neutral";
  return "info";
};

const formatCurrency = (amount) => `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;
const formatPaymentDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};
const categoryColors = {
  clothing: "#763be4",
  shoes: "#ffab18",
  accessories: "#43c98b",
  watches: "#8b5e3c",
  electronics: "#3182ce",
  "handbags-wallets": "#b7791f",
  uncategorized: "#94a3b8",
};
const DEFAULT_PRODUCT_IMAGE = "https://placehold.co/120x120/f5f1fa/553078?text=Product";

function getRevenueSeries(points, range) {
  const days = range === "30days" ? 30 : range === "7months" ? 7 * 31 : 12 * 31;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const recent = points.filter((point) => new Date(`${point.date}T00:00:00`) >= cutoff);
  if (range === "30days") return recent;

  const monthly = recent.reduce((groups, point) => {
    const month = point.date.slice(0, 7);
    if (!groups[month]) groups[month] = { date: `${month}-01`, revenue: 0, transactions: 0 };
    groups[month].revenue += Number(point.revenue || 0);
    groups[month].transactions += Number(point.transactions || 0);
    return groups;
  }, {});
  return Object.values(monthly);
}

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [summary, setSummary] = useState({ metrics: {}, recentOrders: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState({ products: [], customers: [], payments: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [analyticsRange, setAnalyticsRange] = useState("7months");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [busyVendor, setBusyVendor] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const adminUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user_data") || "{}");
    } catch (parseError) {
      console.error("Could not read the admin profile:", parseError);
      return {};
    }
  }, []);
  const adminName = adminUser.name || "Administrator";
  const adminEmail = adminUser.email || "";

  const fetchSummary = useCallback(async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const response = await fetch(`${API_URL}/admin/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("user_data");
        navigate("/login", { replace: true });
        return;
      }
      if (response.status === 403) {
        navigate("/unauthorized", { replace: true });
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load admin summary.");
      setSummary(data);
      setLastUpdated(new Date());
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Could not load admin summary.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const timer = window.setTimeout(fetchSummary, 0);
    return () => window.clearTimeout(timer);
  }, [fetchSummary]);

  useEffect(() => {
    const refreshVisibleDashboard = () => {
      if (document.visibilityState === "visible") fetchSummary();
    };
    const timer = window.setInterval(refreshVisibleDashboard, 15000);
    window.addEventListener("focus", refreshVisibleDashboard);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisibleDashboard);
    };
  }, [fetchSummary]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);

  useEffect(() => {
    const term = search.trim();
    if (term.length < 2) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");
      try {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) throw new Error("Your session expired. Please sign in again.");
        const [productsResponse, customersResponse] = await Promise.all([
          fetch(`${API_URL}/admin/products`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/admin/customers?q=${encodeURIComponent(term)}&limit=5`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (productsResponse.status === 401 || customersResponse.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem("user_data");
          navigate("/login", { replace: true });
          return;
        }
        if (productsResponse.status === 403 || customersResponse.status === 403) {
          navigate("/unauthorized", { replace: true });
          return;
        }
        const [productsData, customersData] = await Promise.all([
          productsResponse.json(),
          customersResponse.json(),
        ]);
        if (!productsResponse.ok) throw new Error(productsData.message || "Could not search products.");
        if (!customersResponse.ok) throw new Error(customersData.message || "Could not search customers.");
        if (cancelled) return;

        const productList = Array.isArray(productsData.products) ? productsData.products : [];
        const normalizedTerm = term.toLowerCase();
        setSearchResults({
          products: productList.filter((product) => (
            `${product.title || product.name || ""} ${product.category || ""}`.toLowerCase().includes(normalizedTerm)
          )).slice(0, 5),
          customers: Array.isArray(customersData.customers) ? customersData.customers.slice(0, 5) : [],
          payments: (summary.recentOrders || []).filter((order) => (
            `${order.id} ${order.customer} ${order.status}`.toLowerCase().includes(normalizedTerm)
          )).slice(0, 5),
        });
      } catch (requestError) {
        if (!cancelled) setSearchError(requestError.message || "Search failed.");
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [navigate, search, summary.recentOrders]);

  const metrics = summary.metrics || {};
  const pendingOrders = Number(metrics.pendingOrders || 0);
  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return summary.recentOrders || [];
    return (summary.recentOrders || []).filter((order) =>
      `${order.id} ${order.customer} ${order.status}`.toLowerCase().includes(term),
    );
  }, [search, summary.recentOrders]);
  const stats = [
    { label: "Gross M-Pesa collections", value: formatCurrency(metrics.totalSales), hint: "Confirmed receipts; not net profit", icon: icons.wallet, accent: "amber" },
    { label: "Total Orders", value: loading ? "—" : Number(metrics.totalOrders || 0).toLocaleString(), hint: "Successful checkouts", icon: icons.cart, accent: "emerald" },
    { label: "Active Products", value: loading ? "—" : Number(metrics.activeProducts || 0).toLocaleString(), hint: "In-stock listings", icon: icons.box, accent: "indigo" },
    { label: "Registered Customers", value: loading ? "—" : Number(metrics.customers || 0).toLocaleString(), hint: "Customer accounts", icon: icons.users, accent: "rose" },
  ];

  const analytics = summary.analytics || {};
  const vendors = summary.vendors || [];
  const revenueSeries = useMemo(
    () => getRevenueSeries(analytics.revenueTrend || [], analyticsRange),
    [analytics.revenueTrend, analyticsRange],
  );
  const maxRevenue = Math.max(0, ...revenueSeries.map((point) => Number(point.revenue || 0)));
  const chartPoints = revenueSeries.map((point, index) => ({
    ...point,
    x: revenueSeries.length < 2 ? 50 : 50 + (index * 650) / (revenueSeries.length - 1),
    y: 200 - (maxRevenue ? (Number(point.revenue || 0) / maxRevenue) * 170 : 0),
  }));
  const chartLine = chartPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const chartArea = chartPoints.length
    ? `50,200 ${chartLine} ${chartPoints[chartPoints.length - 1].x},200`
    : "";
  const salesByCategory = analytics.salesByCategory || [];
  const categoryRevenue = salesByCategory.reduce((total, category) => total + Number(category.revenue || 0), 0);
  let categoryDegree = 0;
  const categoryGradient = salesByCategory.length
    ? `conic-gradient(${salesByCategory.map((category) => {
      const start = categoryDegree;
      categoryDegree += categoryRevenue ? (Number(category.revenue || 0) / categoryRevenue) * 360 : 0;
      return `${categoryColors[category.category] || categoryColors.uncategorized} ${start}deg ${categoryDegree}deg`;
    }).join(", ")})`
    : "conic-gradient(#ece8f2 0deg 360deg)";

  const updateVendorStatus = async (vendor, status) => {
    setBusyVendor(vendor._id);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const response = await fetch(`${API_URL}/auth/vendor/status`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: vendor._id, status }),
      });
      const data = await response.json();
      if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("user_data");
        navigate("/login", { replace: true });
        return;
      }
      if (response.status === 403) {
        navigate("/unauthorized", { replace: true });
        return;
      }
      if (!response.ok) throw new Error(data.message || "Could not update vendor status.");
      setSummary((current) => ({
        ...current,
        vendors: (current.vendors || []).map((item) => (
          item._id === vendor._id ? { ...item, vendorStatus: data.vendorStatus } : item
        )),
      }));
    } catch (requestError) {
      setError(requestError.message || "Could not update vendor status.");
    } finally {
      setBusyVendor("");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${BACKEND_URL}/auth/logout`, { method: "GET", credentials: "include" });
    } catch (logoutError) {
      console.error("Could not end the admin session:", logoutError);
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("user_data");
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="admin-dashboard">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? "is-open" : ""}`} id="admin-sidebar">
        <div className="brand">
          <div className="brand-mark">AC</div>
          <div className="brand-text">
            <strong>African Collection</strong>
            <span>Admin Console</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const [pathname, hash] = item.href.split("#");
            const isActive = hash
              ? location.pathname === pathname && location.hash === `#${hash}`
              : location.pathname === pathname && !location.hash;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={isActive ? "active" : ""}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="nav-icon">
                  <Icon path={item.icon} size={18} />
                </span>
                <span className="nav-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="footer-card">
            <p className="footer-title">Need help?</p>
            <p className="footer-text">Check the admin docs or contact support.</p>
            <Link to="/admin/customers" className="footer-link">Manage customers →</Link>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="dashboard-main">
        {/* Topbar */}
        <header className="topbar">
          <button
            type="button"
            className="icon-btn mobile-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar"
          >
            <Icon path={icons.menu} size={20} />
          </button>

          <div className="search-wrap">
            <span className="search-icon">
              <Icon path={icons.search} size={18} />
            </span>
            <input
              type="search"
              placeholder="Search products, payments, customers..."
              aria-label="Search products, payments, and customers"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search.trim().length >= 2 && (
              <div className="admin-search-results" role="region" aria-label="Search results">
                {searchLoading && <p>Searching store data...</p>}
                {searchError && <p className="search-error">{searchError}</p>}
                {!searchLoading && !searchError && (
                  <>
                    {searchResults.products.length > 0 && (
                      <div>
                        <strong>Products</strong>
                        {searchResults.products.map((product) => (
                          <Link key={product._id} to="/admin/products" onClick={() => setSearch("")}>
                            {product.title || product.name} <small>{product.category || "Uncategorized"}</small>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.customers.length > 0 && (
                      <div>
                        <strong>Customers</strong>
                        {searchResults.customers.map((customer) => (
                          <Link key={customer._id} to="/admin/customers" onClick={() => setSearch("")}>
                            {customer.name} <small>{customer.email}</small>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.payments.length > 0 && (
                      <div>
                        <strong>Payments</strong>
                        {searchResults.payments.map((payment) => (
                          <Link key={payment.id} to="/admin/dashboard#orders" onClick={() => setSearch("")}>
                            {payment.customer} · {formatCurrency(payment.amount)} <small>{payment.status}</small>
                          </Link>
                        ))}
                      </div>
                    )}
                    {!searchResults.products.length && !searchResults.customers.length && !searchResults.payments.length
                      && <p>No matching products, customers, or recent payments.</p>}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label={`${pendingOrders} pending payments`}
              aria-expanded={notificationsOpen}
              onClick={() => {
                setNotificationsOpen((open) => !open);
                setProfileOpen(false);
              }}
            >
              <Icon path={icons.bell} size={20} />
              {pendingOrders > 0 && <span className="notification-count">{pendingOrders}</span>}
            </button>
            {notificationsOpen && (
              <div className="admin-notification-popover">
                <strong>Payment notifications</strong>
                <p>{pendingOrders ? `${pendingOrders} payment(s) awaiting confirmation.` : "There are no pending payments."}</p>
                <Link to="/admin/dashboard#payments" onClick={() => setNotificationsOpen(false)}>Review payments</Link>
              </div>
            )}

            <div className="profile-menu-wrap">
              <button
                type="button"
                className="profile"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
              >
                <div className="avatar">{adminName.charAt(0).toUpperCase()}</div>
                <span className="profile-meta">
                  <strong>{adminName}</strong>
                  <small>Administrator</small>
                </span>
                <span className="chevron"><Icon path={icons.chevronDown} size={16} /></span>
              </button>
              {profileOpen && (
                <div className="admin-profile-popover">
                  <strong>{adminName}</strong>
                  <small>{adminEmail}</small>
                  <button type="button" onClick={handleLogout}>Log out</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="admin-toolbar">
          <span>{loading ? "Updating dashboard..." : lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Dashboard data not loaded"}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              fetchSummary();
            }}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh data"}
          </button>
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}

        <section className="admin-hero">
          <div>
            <p className="admin-eyebrow">AFRICAN COLLECTION / ADMINISTRATION</p>
            <h1>Admin Overview</h1>
            <p>Manage your marketplace at a glance.</p>
          </div>
          <span className="hero-pattern" aria-hidden="true">AFRICA · CULTURE · STYLE</span>
        </section>

        <section className="stats-grid" aria-label="Key metrics">
          {stats.map((stat) => (
            <article key={stat.label} className={`stat-card accent-${stat.accent}`}>
              <div className="stat-top">
                <div className="stat-icon">
                  <Icon path={stat.icon} size={20} />
                </div>
                <span className="stat-trend"><Icon path={icons.trendUp} size={13} /> Live</span>
              </div>
              <h3>{stat.label}</h3>
              <h2>{loading ? "—" : stat.value}</h2>
              <p>{stat.hint}</p>
            </article>
          ))}
        </section>

        <AdminFinance onUpdated={fetchSummary} />

        <section className="analytics-grid" id="analytics">
          <article className="admin-panel revenue-panel">
            <div className="section-head">
              <div>
                <h2><Icon path={icons.trendUp} size={17} /> Revenue Analytics</h2>
                <p>Successful M-Pesa payments over time</p>
              </div>
              <div className="range-tabs" aria-label="Revenue chart range">
                {[
                  { value: "7months", label: "7 Months" },
                  { value: "30days", label: "30 Days" },
                  { value: "12months", label: "12 Months" },
                ].map((range) => (
                  <button
                    key={range.value}
                    type="button"
                    className={analyticsRange === range.value ? "active" : ""}
                    onClick={() => setAnalyticsRange(range.value)}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>
            {revenueSeries.length ? (
              <>
                <div className="revenue-chart">
                  <div className="chart-y-labels">
                    {[1, 0.75, 0.5, 0.25, 0].map((fraction) => (
                      <span key={fraction}>{formatCurrency(maxRevenue * fraction)}</span>
                    ))}
                  </div>
                  <svg viewBox="0 0 720 230" role="img" aria-label="Revenue trend chart">
                    {[30, 72.5, 115, 157.5, 200].map((y) => (
                      <line key={y} x1="50" y1={y} x2="700" y2={y} className="chart-grid-line" />
                    ))}
                    <polygon points={chartArea} className="chart-area" />
                    {chartPoints.length > 1 && <polyline points={chartLine} className="chart-line" />}
                    {chartPoints.map((point) => (
                      <circle key={point.date} cx={point.x} cy={point.y} r="4" className="chart-point">
                        <title>{point.date}: {formatCurrency(point.revenue)}</title>
                      </circle>
                    ))}
                  </svg>
                </div>
                <div className="chart-x-labels">
                  {chartPoints.filter((_, index) => (
                    index === 0 || index === chartPoints.length - 1
                    || index === Math.floor((chartPoints.length - 1) / 2)
                  )).map((point) => (
                    <span key={point.date}>
                      {new Date(`${point.date}T00:00:00`).toLocaleDateString("en-KE", {
                        month: "short",
                        ...(analyticsRange === "30days" ? { day: "numeric" } : {}),
                      })}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="admin-empty-state">No successful payments in this period yet.</p>
            )}
          </article>

          <article className="admin-panel category-panel" id="categories">
            <div className="section-head">
              <div>
                <h2><span className="panel-title-icon">◔</span> Sales by Category</h2>
                <p>Revenue from successful product purchases</p>
              </div>
            </div>
            {salesByCategory.length ? (
              <div className="category-chart-layout">
                <div className="category-donut" style={{ background: categoryGradient }}>
                  <div>
                    <strong>{formatCurrency(categoryRevenue)}</strong>
                    <span>Paid sales</span>
                  </div>
                </div>
                <ul className="category-legend">
                  {salesByCategory.map((category) => {
                    const percentage = categoryRevenue
                      ? (Number(category.revenue || 0) / categoryRevenue) * 100
                      : 0;
                    return (
                      <li key={category.category}>
                        <i style={{ background: categoryColors[category.category] || categoryColors.uncategorized }} />
                        <span>
                          <strong>{category.category}</strong>
                          <small>{percentage.toFixed(1)}% · {formatCurrency(category.revenue)}</small>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="admin-empty-state">Category sales will appear after successful purchases.</p>
            )}
          </article>
        </section>

        <section className="operations-grid">
          <article className="admin-panel recent-orders" id="orders">
            <span id="payments" className="admin-anchor" />
            <div className="section-head">
              <div>
                <h2>Recent Orders</h2>
                <p>Latest payment-backed checkouts</p>
              </div>
              <a href="#payments" className="link-btn">View payments →</a>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Reference</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th><th /></tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="mono">#{String(order.id).slice(-8)}</td>
                      <td><span className="customer"><span className="customer-avatar">{order.customer?.charAt(0) || "C"}</span>{order.customer || "Customer"}</span></td>
                      <td>{formatPaymentDateTime(order.transactionDate || order.createdAt)}</td>
                      <td className="amount">{formatCurrency(order.amount)}</td>
                      <td><span className={`badge badge-${statusVariant(order.status)}`}>{order.status}</span></td>
                      <td><button type="button" className="view-row-button" onClick={() => setSelectedPayment(order)}>View</button></td>
                    </tr>
                  ))}
                  {!loading && filteredOrders.length === 0 && (
                    <tr><td colSpan="6" className="admin-empty-row">{search ? "No recent payments match your search." : "No payment records yet."}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="admin-panel top-products-panel">
            <div className="section-head">
              <div>
                <h2><span className="panel-title-icon gold-icon">★</span> Top Selling Products</h2>
                <p>Based on successful checkouts</p>
              </div>
              <Link to="/admin/products" className="link-btn">Products →</Link>
            </div>
            {analytics.topProducts?.length ? (
              <div className="top-products-list">
                {analytics.topProducts.map((product) => (
                  <div className="top-product" key={product.productId || product.name}>
                    <img
                      src={product.image || DEFAULT_PRODUCT_IMAGE}
                      alt=""
                      onError={(event) => { event.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }}
                    />
                    <div className="top-product-info">
                      <strong>{product.name}</strong>
                      <span>{product.category} · {Number(product.unitsSold || 0).toLocaleString()} sold</span>
                      <small>{formatCurrency(product.revenue)}</small>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="admin-empty-state">Product sales will appear after successful purchases.</p>}
          </article>

          <div className="admin-side-stack">
            <article className="admin-panel low-stock-panel">
              <div className="section-head">
                <div>
                  <h2><span className="low-stock-icon">!</span> Low Stock Alert</h2>
                  <p>Five units or fewer</p>
                </div>
                <Link to="/admin/products" className="link-btn">Manage →</Link>
              </div>
              {analytics.lowStockProducts?.length ? (
                <ul className="low-stock-list">
                  {analytics.lowStockProducts.map((product) => (
                    <li key={product._id}>
                      <img src={product.images?.[0] || DEFAULT_PRODUCT_IMAGE} alt="" onError={(event) => { event.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }} />
                      <span><strong>{product.title || product.name}</strong><small>{product.category || "Uncategorized"}</small></span>
                      <b>{Number(product.stock || 0)} left</b>
                    </li>
                  ))}
                </ul>
              ) : <p className="admin-empty-state compact-empty">No low-stock products.</p>}
            </article>

            <article className="quick-actions-panel">
              <h2>Quick Actions</h2>
              <Link to="/admin/products">＋ Add Product</Link>
              <a href="#orders">▤ Manage Orders</a>
              <a href="#categories">▦ View Categories</a>
            </article>
          </div>
        </section>

        <section className="admin-panel vendors-panel" id="vendors">
          <div className="section-head">
            <div>
              <h2>Vendor Applications</h2>
              <p>{Number(metrics.vendors || 0)} registered vendors · review recent accounts</p>
            </div>
          </div>
          {vendors.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Vendor</th><th>Store</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {vendors.map((vendor) => (
                    <tr key={vendor._id}>
                      <td>{vendor.name}<small className="vendor-email">{vendor.email}</small></td>
                      <td>{vendor.storeName || "—"}</td>
                      <td>{vendor.storeCategory || "—"}</td>
                      <td><span className={`badge badge-${vendor.vendorStatus === "approved" ? "success" : vendor.vendorStatus === "rejected" || vendor.vendorStatus === "suspended" ? "neutral" : "warning"}`}>{vendor.vendorStatus || "pending"}</span></td>
                      <td className="vendor-actions">
                        {vendor.vendorStatus !== "approved" && (
                          <button type="button" className="vendor-approve" disabled={busyVendor === vendor._id} onClick={() => updateVendorStatus(vendor, "approved")}>Approve</button>
                        )}
                        {vendor.vendorStatus === "approved" ? (
                          <button type="button" className="vendor-reject" disabled={busyVendor === vendor._id} onClick={() => updateVendorStatus(vendor, "suspended")}>Suspend</button>
                        ) : (
                          <button type="button" className="vendor-reject" disabled={busyVendor === vendor._id} onClick={() => updateVendorStatus(vendor, "rejected")}>Reject</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="admin-empty-state">No vendor accounts found.</p>}
        </section>
      </main>
      {selectedPayment && (
        <div className="payment-detail-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedPayment(null);
        }}>
          <section className="payment-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-detail-title">
            <button type="button" className="detail-close" aria-label="Close payment details" onClick={() => setSelectedPayment(null)}>×</button>
            <h2 id="payment-detail-title">Payment details</h2>
            <p>Reference: <strong>{selectedPayment.id}</strong></p>
            <p>Customer: <strong>{selectedPayment.customer}</strong></p>
            <p>Payment time: <strong>{formatPaymentDateTime(selectedPayment.transactionDate || selectedPayment.createdAt)}</strong></p>
            <p>Status: <span className={`badge badge-${statusVariant(selectedPayment.status)}`}>{selectedPayment.status}</span></p>
            <ul>
              {(selectedPayment.items || []).map((item, index) => (
                <li key={`${item.productId || item.name}-${index}`}>{item.name} × {item.quantity} <span>{formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</span></li>
              ))}
            </ul>
            {selectedPayment.deliveryAddress && (
              <p>Delivery: <strong>{selectedPayment.deliveryAddress.addressLine}, {selectedPayment.deliveryAddress.city}</strong></p>
            )}
            {selectedPayment.mpesaReceiptNumber && <p>M-Pesa receipt: <strong>{selectedPayment.mpesaReceiptNumber}</strong></p>}
            <div className="payment-detail-total"><span>Total</span><strong>{formatCurrency(selectedPayment.amount)}</strong></div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Dashboard;