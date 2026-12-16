
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { addToCart as saveCartProduct, readCart } from "./customerStorage";
import PaymentModal from "./PaymentModal";
import "./Categories.css";
import "./PaymentModal.css";

const API_URL =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const sampleProducts = [
  {
    _id: "1",
    title: "Denim Jacket",
    category: "clothing",
    price: 285,
    images: ["https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=600"],
    brand: "Denim",
    status: "active",
  },
  {
    _id: "2",
    title: "Leather Handbag",
    category: "accessories",
    price: 85,
    images: ["https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600"],
    brand: "Gucci",
    status: "active",
  },
  {
    _id: "3",
    title: "Trench Coat",
    category: "clothing",
    price: 180,
    images: ["https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=600"],
    brand: "Denim",
    status: "active",
  },
  {
    _id: "4",
    title: "Hooded Sweatshirt",
    category: "clothing",
    price: 110,
    images: ["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600"],
    brand: "Nike",
    status: "active",
  },
  {
    _id: "5",
    title: "Beige Sweater",
    category: "clothing",
    price: 99,
    images: ["https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600"],
    brand: "Adidas",
    status: "active",
  },
  {
    _id: "6",
    title: "Denim T-Shirt",
    category: "clothing",
    price: 55,
    images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600"],
    brand: "Levi",
    status: "active",
  },
  {
    _id: "7",
    title: "Bold Sunglasses",
    category: "accessories",
    price: 59,
    images: ["https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600"],
    brand: "Gucci",
    status: "active",
  },
  {
    _id: "8",
    title: "Contrast Trainers",
    category: "shoes",
    price: 199,
    images: ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"],
    brand: "Nike",
    status: "active",
  },
  {
    _id: "9",
    title: "Floral Summer Dress",
    category: "clothing",
    price: 85,
    images: ["https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=600"],
    brand: "Denim",
    status: "active",
  },
];

const categories = [
  { name: "All Product", value: "all" },
  { name: "Shirts", value: "clothing" },
  { name: "Tops", value: "clothing" },
  { name: "Jacket", value: "clothing" },
  { name: "Bag", value: "accessories" },
  { name: "Handbags and Wallets", value: "handbags-wallets" },
  { name: "Sunglasses", value: "accessories" },
  { name: "Electronics", value: "electronics" },
  { name: "Shoes", value: "shoes" },
  { name: "Watches", value: "watches" },
];

const brands = ["Nike", "Louis Vuitton", "Denim", "Adidas", "Levi", "Lee", "Puma", "Gucci"];
const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
const colors = ["#ffffff", "#e9a23b", "#ef4949", "#e63b9b", "#111111",
  "#21b84b", "#a6a6a6", "#b9a58c", "#6251ed", "#f2d32b"];

export default function Categories() {
  const [products, setProducts] = useState(sampleProducts);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(150000);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [cartCount, setCartCount] = useState(() =>
    readCart().reduce((count, item) => count + item.quantity, 0)
  );
  const [mobileFilters, setMobileFilters] = useState(false);
  const [paymentProduct, setPaymentProduct] = useState(null);
  const handlePaymentComplete = useCallback(() => {}, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/api/products`);
        if (!response.ok) throw new Error("Could not load products");

        const result = await response.json();
        const list = Array.isArray(result)
          ? result
          : result.products || result.data || [];

        if (list.length) {
          setProducts(list.filter(p => p.status !== "suspended"));
        }
      } catch (error) {
        console.error("Product loading:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let result = products.filter(product => {
      const name = (product.title || product.name || "").toLowerCase();
      const matchesSearch = name.includes(search.toLowerCase());

      const matchesCategory =
        category === "all" ||
        (product.category || "").toLowerCase() === category;

      const price = Number(product.price) || 0;
      const matchesPrice = price >= minPrice && price <= maxPrice;

      const matchesBrand =
        !selectedBrand ||
        (product.brand || product.vendorName || "")
          .toLowerCase() === selectedBrand.toLowerCase();

      return matchesSearch && matchesCategory && matchesPrice && matchesBrand;
    });

    if (sort === "low") result.sort((a, b) => a.price - b.price);
    if (sort === "high") result.sort((a, b) => b.price - a.price);
    if (sort === "name") {
      result.sort((a, b) =>
        (a.title || "").localeCompare(b.title || "")
      );
    }

    return result;
  }, [products, category, search, minPrice, maxPrice, selectedBrand, sort]);

  const addProductToCart = (product) => {
    const cart = saveCartProduct(product);
    setCartCount(cart.reduce((count, item) => count + item.quantity, 0));
  };

  const getImage = (product) => {
    if (Array.isArray(product.images)) {
      return product.images[0]?.url || product.images[0] ||
        "https://placehold.co/500x600/f5e7d2/164e42?text=African+Collection";
    }
    return product.images ||
      product.image ||
      "https://placehold.co/500x600/f5e7d2/164e42?text=African+Collection";
  };

  return (
    <div className="fashion-page">

      {/* NAVIGATION */}
      <nav className="fashion-nav">
        <Link to="/customer/dashboard" className="fashion-logo">African Collection</Link>

        <div className="fashion-links">
          <Link to="/customer/dashboard">Dashboard</Link>
          <a href="#about">About</a>
          <a href="#categories">Categories</a>
          <a href="#sale">Sale</a>
        </div>

        <div className="fashion-nav-right">
          <Link to="/customer/dashboard" title="My account">Account</Link>
          <Link to="/customer/dashboard#cart" className="cart-link">
            Cart ({cartCount})
          </Link>
        </div>

        <button
          className="mobile-filter-toggle"
          onClick={() => setMobileFilters(!mobileFilters)}
        >
          ☰ Filters
        </button>
      </nav>

      {/* HERO */}
      <section className="fashion-hero">
        <div>
          <p className="hero-small">AFRICAN COLLECTION / 2026</p>
          <h1>Browse Fashion<br />Categories</h1>
          <p className="hero-description">
            Discover carefully selected fashion collections
            designed for every style and moment.
          </p>
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>›</span> Categories
          </div>
        </div>
        <div className="hero-decoration">
          <img src="/fashion-icon.png" alt="Sustainable fashion" />
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="fashion-main" id="categories">

        {/* SIDEBAR */}
        <aside className={`fashion-sidebar ${mobileFilters ? "show-filters" : ""}`}>

          <div className="filter-heading">
            <h2>Product Categories</h2>
            <button onClick={() => setMobileFilters(false)}>✕</button>
          </div>

          <div className="category-list">
            {categories.map((item, index) => (
              <button
                key={index}
                className={category === item.value ? "active-category" : ""}
                onClick={() => {
                  setCategory(item.value);
                  setMobileFilters(false);
                }}
              >
                <span>{item.name}</span>
                <span>
                  {item.value === "all"
                    ? products.length
                    : products.filter(p =>
                        p.category?.toLowerCase() === item.value
                      ).length}
                </span>
              </button>
            ))}
          </div>

          {/* PRICE */}
          <div className="filter-section">
            <h3>Pricing</h3>
            <div className="price-inputs">
              <label>
                Min
                <input
                  type="number"
                  value={minPrice}
                  min="0"
                  onChange={e => setMinPrice(Number(e.target.value))}
                />
              </label>
              <label>
                Max
                <input
                  type="number"
                  value={maxPrice}
                  min={minPrice}
                  onChange={e => setMaxPrice(Number(e.target.value))}
                />
              </label>
            </div>
            <input
              className="price-slider"
              type="range"
              min="0"
              max="150000"
              value={maxPrice}
              onChange={e => setMaxPrice(Number(e.target.value))}
            />
            <div className="price-range">
              <span>KSh {Number(minPrice).toLocaleString("en-KE")}</span>
              <span>KSh {Number(maxPrice).toLocaleString("en-KE")}</span>
            </div>
          </div>

          {/* SIZE */}
          <div className="filter-section">
            <h3>Item Size</h3>
            <div className="size-options">
              {sizes.map(size => (
                <button
                  key={size}
                  className={selectedSize === size ? "selected-size" : ""}
                  onClick={() =>
                    setSelectedSize(selectedSize === size ? "" : size)
                  }
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* COLOR */}
          <div className="filter-section">
            <h3>Color</h3>
            <div className="color-options">
              {colors.map(color => (
                <button
                  key={color}
                  aria-label={`Select ${color}`}
                  onClick={() =>
                    setSelectedColor(selectedColor === color ? "" : color)
                  }
                  className={selectedColor === color ? "selected-color" : ""}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* BRAND */}
          <div className="filter-section">
            <h3>Brand</h3>
            <div className="brand-options">
              {brands.map(brand => (
                <button
                  key={brand}
                  className={selectedBrand === brand ? "selected-brand" : ""}
                  onClick={() =>
                    setSelectedBrand(selectedBrand === brand ? "" : brand)
                  }
                >
                  {brand}
                </button>
              ))}
            </div>
          </div>

          <button
            className="reset-filters"
            onClick={() => {
              setCategory("all");
              setSearch("");
              setMinPrice(0);
              setMaxPrice(150000);
              setSelectedSize("");
              setSelectedColor("");
              setSelectedBrand("");
              setSort("default");
            }}
          >
            Reset Filters
          </button>
        </aside>

        {/* PRODUCTS */}
        <section className="products-section">

          <div className="products-toolbar">
            <span>{filteredProducts.length} items</span>

            <input
              type="search"
              placeholder="⌕ Search for products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select value={sort} onChange={e => setSort(e.target.value)}>
              <option value="default">Sort by</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name</option>
            </select>
          </div>

          {loading && (
            <p className="loading-products">Loading products...</p>
          )}

          {!loading && filteredProducts.length === 0 && (
            <div className="empty-products">
              <h2>No products found</h2>
              <p>Try changing your search or filters.</p>
            </div>
          )}

          <div className="fashion-product-grid">
            {filteredProducts.map((product, index) => (
              <article className="fashion-product-card" key={product._id || index}>
                <div className="product-image-wrap">
                  {index % 3 === 1 && (
                    <span className="product-badge">Hot</span>
                  )}

                  <img
                    src={getImage(product)}
                    alt={product.title || "Fashion product"}
                    onError={e => {
                      e.currentTarget.src =
                        "https://placehold.co/500x600/f5e7d2/164e42?text=Product";
                    }}
                  />

                  <button
                    className="add-product-button"
                    onClick={() => addProductToCart(product)}
                          aria-label="Add to cart"
                          disabled={Number(product.stock || 0) <= 0}
                  >
                    +
                  </button>
                </div>

                <div className="product-info">
                  <h3>{product.title || product.name}</h3>
                  <p>KSh {Number(product.price || 0).toLocaleString("en-KE")}</p>
                  <button
                    className="category-buy-now"
                    type="button"
                    disabled={!/^[a-f\d]{24}$/i.test(String(product._id || "")) || Number(product.stock || 0) <= 0}
                    onClick={() => setPaymentProduct({ ...product, quantity: 1 })}
                  >
                    Buy now with M-Pesa
                  </button>
                </div>
              </article>
            ))}
          </div>

        </section>
      </main>

      {/* FOOTER */}
      <footer className="fashion-footer" id="about">
        <h2>Let's Stay Stylish</h2>
        <p>Discover your style with African Collection.</p>

        <div className="footer-links">
          <div>
            <h4>Explore</h4>
            <a href="#categories">New Arrivals</a>
            <a href="#categories">Best Sellers</a>
          </div>

          <div>
            <h4>About Us</h4>
            <a href="#about">Our Story</a>
            <a href="#about">Sustainability</a>
          </div>

          <div>
            <h4>Customer Care</h4>
            <a href="#about">Size Guide</a>
            <a href="#about">Shipping Info</a>
          </div>
        </div>

        <p className="copyright">
          © 2026 African Collection. All Rights Reserved.
        </p>
      </footer>

      {paymentProduct && (
        <PaymentModal
          items={[paymentProduct]}
          onClose={() => setPaymentProduct(null)}
          onPaid={handlePaymentComplete}
        />
      )}
    </div>
  );
}
