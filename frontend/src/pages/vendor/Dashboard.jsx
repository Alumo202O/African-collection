
import { useEffect, useState } from "react";
import "./Dashboard.css";

const VendorDashboard = () => {
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  const menuItems = [
    { name: "Dashboard", icon: "⌂" },
    { name: "My Products", icon: "▣" },
    { name: "Add Product", icon: "+" },
    { name: "Orders", icon: "▤" },
    { name: "Sales Analytics", icon: "↗" },
    { name: "Profile", icon: "♙" },
    { name: "Notifications", icon: "♧" },
    { name: "AI Assistant", icon: "✧" },
    { name: "Settings", icon: "⚙" }
  ];

  return (
    <div className="vendor-layout">
      {sidebarOpen && (
        <button
          type="button"
          className="vendor-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      {/* SIDEBAR */}
      <aside className={`vendor-sidebar ${sidebarOpen ? "is-open" : ""}`} id="vendor-sidebar">

        <div className="vendor-brand">
          <div className="brand-icon">🌍</div>
          <h2>African<br />Collection</h2>
          <p>Shop African. Live Stylish.</p>
        </div>

        <nav className="vendor-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={
                activeMenu === item.name
                  ? "vendor-nav-item active"
                  : "vendor-nav-item"
              }
              onClick={() => {
                setActiveMenu(item.name);
                setSidebarOpen(false);
              }}
            >
              <span className="vendor-nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="vendor-promo">
          <h3>Grow Your Business!</h3>
          <p>Reach more customers with African Collection.</p>
        </div>

        <button
          className="vendor-logout"
          onClick={() => {
            localStorage.removeItem("jwt_token");
            localStorage.removeItem("user_data");
            window.location.href = "/login";
          }}
        >
          ⇥ Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="vendor-main">

        {/* TOPBAR */}
        <header className="vendor-topbar">
          <button
            type="button"
            className="vendor-mobile-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            aria-expanded={sidebarOpen}
            aria-controls="vendor-sidebar"
          >
            <span />
            <span />
            <span />
          </button>
          <div className="vendor-topbar-title">
            <h3>Vendor Portal</h3>
            <span>Manage your online business</span>
          </div>

          <div className="vendor-top-actions">
            <button className="vendor-notification">♧</button>
            <div className="vendor-avatar">V</div>
            <div>
              <strong>Vendor Account</strong>
              <small>Seller</small>
            </div>
          </div>
        </header>

        <section className="vendor-content">

          <div className="vendor-welcome">
            <div>
              <h1>
                Welcome to Your Store! 👋
              </h1>
              <p>
                Here's an overview of your business.
              </p>
            </div>

            <span className="vendor-date">
              African Collection Vendor
            </span>
          </div>

          {/* SUMMARY CARDS */}
          <div className="vendor-stats">

            <div className="vendor-stat-card green">
              <span>My Products</span>
              <h2>—</h2>
              <small>Products in your store</small>
              <div className="stat-icon">▣</div>
            </div>

            <div className="vendor-stat-card blue">
              <span>Total Sales</span>
              <h2>—</h2>
              <small>Your sales revenue</small>
              <div className="stat-icon">KSh</div>
            </div>

            <div className="vendor-stat-card purple">
              <span>Total Orders</span>
              <h2>—</h2>
              <small>Customer orders</small>
              <div className="stat-icon">▤</div>
            </div>

            <div className="vendor-stat-card orange">
              <span>Average Rating</span>
              <h2>—</h2>
              <small>Customer reviews</small>
              <div className="stat-icon">★</div>
            </div>

          </div>

          {/* MAIN GRID */}
          <div className="vendor-dashboard-grid">

            {/* SALES OVERVIEW */}
            <section className="vendor-panel sales-panel">
              <div className="vendor-panel-heading">
                <h2>Sales Overview</h2>
                <span>Analytics</span>
              </div>

              <div className="vendor-chart-placeholder">
                <div className="chart-symbol">↗</div>
                <h3>Sales analytics</h3>
                <p>
                  Your sales performance will appear here
                  when sales data is connected.
                </p>
              </div>
            </section>

            {/* RECENT ORDERS */}
            <section className="vendor-panel">
              <div className="vendor-panel-heading">
                <h2>Recent Orders</h2>
                <span>View orders</span>
              </div>

              <div className="vendor-empty">
                <div>▤</div>
                <h3>No orders to display</h3>
                <p>New customer orders will appear here.</p>
              </div>
            </section>

          </div>

          {/* PRODUCTS AND STOCK */}
          <div className="vendor-dashboard-grid bottom-grid">

            <section className="vendor-panel products-panel">
              <div className="vendor-panel-heading">
                <h2>My Products</h2>
                <span>Product management</span>
              </div>

              <div className="vendor-empty">
                <div>▣</div>
                <h3>Your products will appear here</h3>
                <p>
                  Start adding fashion, shoes, watches and accessories
                  to your store.
                </p>
                <button
                  className="vendor-primary-button"
                  onClick={() => setActiveMenu("Add Product")}
                >
                  + Add Product
                </button>
              </div>
            </section>

            <section className="vendor-panel stock-panel">
              <div className="vendor-panel-heading">
                <h2>Stock Status</h2>
              </div>

              <div className="stock-empty">
                <div className="stock-circle">—</div>
                <p>Inventory data will appear here.</p>
              </div>
            </section>

          </div>

          {/* AI ASSISTANT */}
          <section className="vendor-ai-panel">
            <div className="ai-heading">
              <div>
                <span className="ai-icon">✧</span>
                <h2>AI Vendor Assistant</h2>
              </div>
              <span className="ai-status">● Assistant</span>
            </div>

            <p>
              Get help managing your African Collection store.
              Ask questions about products, orders and sales.
            </p>

            <div className="ai-suggestions">
              <button onClick={() => setActiveMenu("My Products")}>
                How do I manage products?
              </button>
              <button onClick={() => setActiveMenu("Orders")}>
                How do I manage orders?
              </button>
              <button onClick={() => setActiveMenu("Sales Analytics")}>
                How can I view my sales?
              </button>
            </div>

            <small>
              AI chat connection will be activated when the
              backend AI service is integrated.
            </small>
          </section>

          <footer className="vendor-footer">
            © 2026 African Collection. All rights reserved.
          </footer>

        </section>
      </main>
    </div>
  );
};

export default VendorDashboard;