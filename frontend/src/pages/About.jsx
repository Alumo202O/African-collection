import { Link } from 'react-router-dom';
import {
  IconCart,
  IconCheck,
  IconGlobe,
  IconHeart,
  IconPackage,
  IconStore,
} from '../icons/Icons';
import './Landing.css';
import './About.css';

const marketplaceFeatures = [
  {
    icon: <IconHeart size={22} />,
    title: 'For shoppers',
    description: 'Browse active products, search by category, save favorites, and keep the things you like in your wishlist or cart.',
    detail: 'Fashion · Shoes · Watches · Accessories · Bags · Electronics',
  },
  {
    icon: <IconStore size={22} />,
    title: 'For vendors',
    description: 'Create a vendor account and submit your store for approval. Approved vendors can list products and manage their catalog.',
    detail: 'A store profile · Product listings · Inventory',
  },
  {
    icon: <IconCart size={22} />,
    title: 'Checkout with M-Pesa',
    description: 'Customers can complete checkout using the platform’s M-Pesa payment flow and follow payment updates in their account.',
    detail: 'Cart · M-Pesa prompt · Payment status',
  },
];

export default function About() {
  return (
    <main className="landing-page about-page">
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="African Collection home">
          <span className="landing-brand-mark"><IconGlobe size={22} /></span>
          <span>African <strong>Collection</strong></span>
        </Link>

        <nav className="landing-nav" aria-label="Main navigation">
          <Link to="/">Home</Link>
          <Link to="/#collections">Collections</Link>
          <Link to="/about" aria-current="page">About</Link>
        </nav>

        <div className="landing-header-actions">
          <Link className="landing-sign-in" to="/login">Sign In</Link>
          <Link className="landing-button landing-button-small" to="/register">Get Started</Link>
        </div>
      </header>

      <section className="about-hero">
        <span className="landing-eyebrow"><span /> About the marketplace</span>
        <h1>Discover more. Shop local. Grow your collection.</h1>
        <p>
          African Collection brings customers and vendors together in one online
          marketplace for fashion, accessories, shoes, watches, electronics, and more.
        </p>
        <div className="about-hero-actions">
          <Link className="landing-button" to="/register">Join African Collection <span aria-hidden="true">→</span></Link>
          <Link className="landing-text-link" to="/">Explore the marketplace</Link>
        </div>
        <div className="about-hero-mark" aria-hidden="true"><IconGlobe size={110} /></div>
      </section>

      <section className="about-purpose-section">
        <div className="about-purpose-heading">
          <span className="landing-section-kicker">WHAT WE BRING TOGETHER</span>
          <h2>One marketplace, with room for every kind of find.</h2>
        </div>
        <p>
          Whether you’re looking for something new or building a store of your own,
          African Collection gives you a place to discover products and connect
          with local vendors. The platform includes customer shopping tools,
          vendor product management, and admin tools for overseeing the marketplace.
        </p>
      </section>

      <section className="about-features-section" aria-label="Marketplace features">
        {marketplaceFeatures.map((feature, index) => (
          <article className={`about-feature-card about-feature-${index + 1}`} key={feature.title}>
            <span className="about-feature-icon">{feature.icon}</span>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
            <span className="about-feature-detail">{feature.detail}</span>
          </article>
        ))}
      </section>

      <section className="about-steps-section">
        <div className="about-steps-copy">
          <span className="landing-section-kicker">HOW IT WORKS</span>
          <h2>From discovering a product to managing a store.</h2>
          <p>Each account type has tools suited to its part of the marketplace.</p>
        </div>
        <div className="about-step-list">
          <article>
            <span>01</span>
            <div>
              <h3>Create an account</h3>
              <p>Sign up as a customer to shop, or choose vendor registration to submit a store for approval.</p>
            </div>
            <IconCheck size={18} />
          </article>
          <article>
            <span>02</span>
            <div>
              <h3>Discover and manage products</h3>
              <p>Customers browse, search, wishlist, and add products to cart. Approved vendors manage their catalog.</p>
            </div>
            <IconCheck size={18} />
          </article>
          <article>
            <span>03</span>
            <div>
              <h3>Complete checkout</h3>
              <p>Customers can pay through M-Pesa and check payment progress in their account.</p>
            </div>
            <IconCheck size={18} />
          </article>
        </div>
      </section>

      <section className="about-values-band">
        <span className="about-values-icon"><IconPackage size={26} /></span>
        <div>
          <span className="landing-section-kicker">BUILT AROUND DISCOVERY</span>
          <h2>Find the pieces, products, and stores that fit your life.</h2>
        </div>
        <Link className="landing-button landing-button-light" to="/register">Get Started <span aria-hidden="true">→</span></Link>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-content">
          <div className="landing-footer-brand-column">
            <Link className="landing-brand" to="/">
              <span className="landing-brand-mark"><IconGlobe size={20} /></span>
              <span>African <strong>Collection</strong></span>
            </Link>
            <p>Discover local style, explore independent stores, and shop with intention.</p>
            <span className="landing-footer-payment"><IconCheck size={16} /> M-Pesa checkout available</span>
          </div>
          <nav className="landing-footer-links" aria-label="Explore African Collection">
            <h3>Explore</h3>
            <Link to="/">Home</Link>
            <Link to="/#collections">Collections</Link>
            <Link to="/about">About</Link>
          </nav>
          <nav className="landing-footer-links" aria-label="Account links">
            <h3>Get started</h3>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create an account</Link>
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
