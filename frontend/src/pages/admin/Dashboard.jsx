import React, { useState } from "react";
import "./Dashboard.css";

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

/* ── Nav config (routes preserved exactly) ── */
const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin/dashboard", icon: icons.dashboard },
  { label: "Products", href: "/admin/products", icon: icons.products },
  { label: "Orders", href: "/admin/orders", icon: icons.orders },
  { label: "Customers", href: "/admin/customers", icon: icons.customers },
  { label: "Payments", href: "/admin/payments", icon: icons.payments },
  { label: "Settings", href: "/admin/settings", icon: icons.settings },
];

/* ── Stat card config ── */
const STATS = [
  {
    label: "Total Sales",
    value: "KES 125,000",
    hint: "Store revenue",
    icon: icons.wallet,
    trend: "+12.5%",
    trendUp: true,
    accent: "amber",
  },
  {
    label: "Total Orders",
    value: "245",
    hint: "All orders",
    icon: icons.cart,
    trend: "+8.2%",
    trendUp: true,
    accent: "emerald",
  },
  {
    label: "Products",
    value: "86",
    hint: "Available products",
    icon: icons.box,
    trend: "+3.1%",
    trendUp: true,
    accent: "indigo",
  },
  {
    label: "Customers",
    value: "156",
    hint: "Registered customers",
    icon: icons.users,
    trend: "-2.4%",
    trendUp: false,
    accent: "rose",
  },
];

/* ── Order status → badge variant ── */
const statusVariant = (status) => {
  const s = status.toLowerCase();
  if (s === "delivered") return "success";
  if (s === "pending") return "warning";
  if (s === "processing") return "info";
  return "neutral";
};

const ORDERS = [
  { id: "#ORD001", customer: "John", amount: "KES 3,500", status: "Delivered" },
  { id: "#ORD002", customer: "Mary", amount: "KES 2,000", status: "Pending" },
  { id: "#ORD003", customer: "Peter", amount: "KES 5,200", status: "Processing" },
];

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-dashboard">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">AC</div>
          <div className="brand-text">
            <strong>African Collection</strong>
            <span>Admin Console</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/admin/dashboard";
            return (
              <a
                key={item.href}
                href={item.href}
                className={isActive ? "active" : ""}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="nav-icon">
                  <Icon path={item.icon} size={18} />
                </span>
                <span className="nav-label">{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="footer-card">
            <p className="footer-title">Need help?</p>
            <p className="footer-text">Check the admin docs or contact support.</p>
            <a href="/admin/settings" className="footer-link">Go to settings →</a>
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
          >
            <Icon path={icons.menu} size={20} />
          </button>

          <div className="search-wrap">
            <span className="search-icon">
              <Icon path={icons.search} size={18} />
            </span>
            <input
              type="search"
              placeholder="Search orders, products, customers…"
              aria-label="Search"
            />
          </div>

          <div className="topbar-actions">
            <button type="button" className="icon-btn" aria-label="Notifications">
              <Icon path={icons.bell} size={20} />
              <span className="dot" />
            </button>

            <div className="profile">
              <div className="avatar">A</div>
              <div className="profile-meta">
                <strong>Administrator</strong>
                <span>admin@africancollection</span>
              </div>
              <span className="chevron">
                <Icon path={icons.chevronDown} size={16} />
              </span>
            </div>
          </div>
        </header>

        {/* Page heading */}
        <div className="page-head">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back — here's what's happening in your store.</p>
          </div>
          <span className="pill">Administrator</span>
        </div>

        {/* Stats */}
        <section className="stats-grid" aria-label="Key metrics">
          {STATS.map((stat) => (
            <article key={stat.label} className={`stat-card accent-${stat.accent}`}>
              <div className="stat-top">
                <div className="stat-icon">
                  <Icon path={stat.icon} size={20} />
                </div>
                <span className={`trend ${stat.trendUp ? "up" : "down"}`}>
                  <Icon path={stat.trendUp ? icons.trendUp : icons.trendDown} size={14} />
                  {stat.trend}
                </span>
              </div>
              <h3>{stat.label}</h3>
              <h2>{stat.value}</h2>
              <p>{stat.hint}</p>
            </article>
          ))}
        </section>

        {/* Recent orders */}
        <section className="recent-orders">
          <div className="section-head">
            <div>
              <h2>Recent Orders</h2>
              <p>Latest transactions across your store</p>
            </div>
            <a href="/admin/orders" className="link-btn">View all →</a>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {ORDERS.map((order) => (
                  <tr key={order.id}>
                    <td className="mono">{order.id}</td>
                    <td>
                      <span className="customer">
                        <span className="customer-avatar">
                          {order.customer.charAt(0)}
                        </span>
                        {order.customer}
                      </span>
                    </td>
                    <td className="amount">{order.amount}</td>
                    <td>
                      <span className={`badge badge-${statusVariant(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;