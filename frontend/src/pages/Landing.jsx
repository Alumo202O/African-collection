import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconCart,
  IconCheck,
  IconGlobe,
  IconHeart,
  IconMonitor,
  IconPackage,
  IconShirt,
  IconStore,
  IconWatch,
} from '../icons/Icons';
import './Landing.css';

const API_URL = (
  import.meta.env.VITE_API_URL
  || import.meta.env.VITE_BACKEND_URL
  || 'http://localhost:5000'
).replace(/\/+$/, '');

const collections = [
  { name: 'Fashion', description: 'Everyday looks and standout pieces', icon: <IconShirt size={22} /> },
  { name: 'Shoes', description: 'Find your next favorite pair', icon: <IconCart size={22} /> },
  { name: 'Accessories', description: 'The details that make it yours', icon: <IconHeart size={22} /> },
  { name: 'Handbags & wallets', description: 'Carry your essentials in style', icon: <IconPackage size={22} /> },
  { name: 'Electronics', description: 'Useful tech for every day', icon: <IconMonitor size={22} /> },
  { name: 'Watches', description: 'Timepieces for every occasion', icon: <IconWatch size={22} /> },
];

function getProductName(product) {
  return product.title || product.name || 'African Collection find';
}

function getProductImage(product) {
  const image = Array.isArray(product.images) ? product.images[0] : product.images;
  return (image && typeof image === 'object' ? image.url : image) || product.image || '';
}

function formatPrice(price) {
  const amount = Number(price);
  return Number.isFinite(amount) ? `KSh ${amount.toLocaleString('en-KE')}` : 'Price on request';
}

export default function Landing() {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/api/products?limit=8`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load product previews.');
        if (!cancelled) {
          setProducts(Array.isArray(data.products) ? data.products : []);
          setProductsError('');
        }
      } catch (error) {
        if (!cancelled) setProductsError(error.message || 'Could not load product previews.');
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    };

    loadProducts();
    return () => { cancelled = true; };
  }, []);

  const featuredProducts = products.slice(0, 4);
  const collageProducts = products.slice(0, 3);

  return (
    <main className="landing-page" id="home">
      <header className="landing-header">
        <a className="landing-brand" href="#home" aria-label="African Collection home">
          <span className="landing-brand-mark"><IconGlobe size={22} /></span>
          <span>African <strong>Collection</strong></span>
        </a>

        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#collections">Collections</a>
          <a href="#discover">Discover</a>
          <Link to="/about">About</Link>
          <a href="#vendors">Sell with us</a>
        </nav>

        <div className="landing-header-actions">
          <Link className="landing-sign-in" to="/login">Sign In</Link>
          <Link className="landing-button landing-button-small" to="/register">Get Started</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="landing-eyebrow"><span /> A marketplace for African style</span>
          <h1>Find your next favorite. <em>Support local.</em></h1>
          <p>
            Discover fashion, accessories, shoes, and everyday finds from vendors
            bringing their collections together in one place.
          </p>
          <div className="landing-hero-actions">
            <Link className="landing-button" to="/register">Get Started <span aria-hidden="true">→</span></Link>
            <Link className="landing-text-link" to="/login">Already a member? Sign in</Link>
          </div>
          <div className="landing-proof-points">
            <span><IconCheck size={16} /> Shop independent stores</span>
            <span><IconCheck size={16} /> M-Pesa checkout</span>
          </div>
        </div>

        <div className="landing-hero-visual" aria-label="A preview of products on African Collection">
          <div className="landing-visual-orbit landing-visual-orbit-one" />
          <div className="landing-visual-orbit landing-visual-orbit-two" />
          <div className="landing-visual-label">A little something for every style</div>
          {collageProducts.length > 0 ? (
            <div className="landing-product-collage">
              {collageProducts.map((product, index) => {
                const image = getProductImage(product);
                return (
                  <article className={`landing-collage-card collage-card-${index + 1}`} key={product._id || product.id || index}>
                    {image ? (
                      <img
                        src={image}
                        alt={getProductName(product)}
                        onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }}
                      />
                    ) : (
                      <span className="landing-collage-placeholder"><IconPackage size={30} /></span>
                    )}
                    <span className="landing-collage-caption">{getProductName(product)}</span>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="landing-visual-empty">
              <span><IconStore size={32} /></span>
              <strong>Discover local collections</strong>
              <small>Fashion, accessories, shoes, and more</small>
            </div>
          )}
          <div className="landing-visual-stamp"><span>Made to</span><strong>be found</strong></div>
        </div>
      </section>

      <section className="landing-collection-section" id="collections">
        <div className="landing-section-heading">
          <div>
            <span className="landing-section-kicker">EXPLORE THE MARKETPLACE</span>
            <h2>Find a collection that feels like you.</h2>
          </div>
          <Link to="/register" className="landing-text-link">Explore all collections <span aria-hidden="true">→</span></Link>
        </div>
        <div className="landing-collection-grid">
          {collections.map((collection, index) => (
            <Link className={`landing-collection-card collection-tone-${index + 1}`} to="/register" key={collection.name}>
              <span className="landing-collection-icon">{collection.icon}</span>
              <strong>{collection.name}</strong>
              <small>{collection.description}</small>
              <span className="landing-collection-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="landing-discover-section" id="discover">
        <div className="landing-section-heading">
          <div>
            <span className="landing-section-kicker">THE LATEST FINDS</span>
            <h2>Fresh from the marketplace.</h2>
          </div>
          <Link to="/login" className="landing-text-link">Sign in to shop <span aria-hidden="true">→</span></Link>
        </div>

        {productsLoading ? (
          <div className="landing-product-grid" aria-label="Loading product previews">
            {[0, 1, 2, 3].map((item) => <div className="landing-product-skeleton" key={item} />)}
          </div>
        ) : productsError ? (
          <p className="landing-product-message" role="status">
            Product previews are temporarily unavailable. You can still create an account to explore the marketplace.
          </p>
        ) : featuredProducts.length ? (
          <div className="landing-product-grid">
            {featuredProducts.map((product, index) => {
              const image = getProductImage(product);
              return (
                <article className="landing-product-card" key={product._id || product.id || index}>
                  <Link className="landing-product-image" to="/register" aria-label={`Get started to shop ${getProductName(product)}`}>
                    {image
                      ? <img src={image} alt={getProductName(product)} loading="lazy" />
                      : <span className="landing-product-placeholder"><IconPackage size={32} /></span>}
                    <span className="landing-product-badge">Collection find</span>
                  </Link>
                  <div className="landing-product-details">
                    <span>{product.category || 'African Collection'}</span>
                    <h3>{getProductName(product)}</h3>
                    <strong>{formatPrice(product.price)}</strong>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="landing-product-message">New products are on the way. Join African Collection to be ready for the next drop.</p>
        )}
      </section>

      <section className="landing-how-section" id="how-it-works">
        <div className="landing-how-intro">
          <span className="landing-section-kicker">MADE FOR SHOPPERS & SELLERS</span>
          <h2>Good finds. A smoother way to shop.</h2>
          <p>Browse the marketplace, save products you love, and check out when you’re ready.</p>
        </div>
        <div className="landing-steps">
          <article>
            <span className="landing-step-number">01</span>
            <h3>Create your account</h3>
            <p>Join as a customer or start the process of opening your vendor store.</p>
          </article>
          <article>
            <span className="landing-step-number">02</span>
            <h3>Explore and save</h3>
            <p>Search products across fashion, shoes, watches, accessories, bags, and electronics.</p>
          </article>
          <article>
            <span className="landing-step-number">03</span>
            <h3>Check out with M-Pesa</h3>
            <p>Pay for your order through the integrated M-Pesa checkout.</p>
          </article>
        </div>
      </section>

      <section className="landing-vendor-section" id="vendors">
        <div className="landing-vendor-icon"><IconStore size={28} /></div>
        <div>
          <span className="landing-section-kicker">FOR LOCAL BUSINESSES</span>
          <h2>Bring your store to the marketplace.</h2>
          <p>Create a vendor account and submit your store for approval. Once approved, you can list products and manage your collection.</p>
        </div>
        <Link className="landing-button landing-button-light" to="/register">Start selling <span aria-hidden="true">→</span></Link>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-content">
          <div className="landing-footer-brand-column">
            <a className="landing-brand" href="#home">
              <span className="landing-brand-mark"><IconGlobe size={20} /></span>
              <span>African <strong>Collection</strong></span>
            </a>
            <p>Discover local style, explore independent stores, and shop with intention.</p>
            <span className="landing-footer-payment"><IconCheck size={16} /> M-Pesa checkout available</span>
          </div>

          <nav className="landing-footer-links" aria-label="Explore African Collection">
            <h3>Explore</h3>
            <a href="#collections">Collections</a>
            <a href="#discover">Latest finds</a>
            <a href="#how-it-works">How it works</a>
            <Link to="/about">About African Collection</Link>
          </nav>

          <nav className="landing-footer-links" aria-label="Account and selling">
            <h3>Get started</h3>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create an account</Link>
            <a href="#vendors">Sell with us</a>
          </nav>
        </div>
        <div className="landing-footer-bottom">
          <small>© {new Date().getFullYear()} African Collection. All rights reserved.</small>
          <span>Made for local style.</span>
        </div>
      </footer>
    </main>
  );
}
