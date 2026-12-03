// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

const {
  registerUser,
  loginUser,
  verifyOTP,
  getMe,
  updateVendorStatus,
} = require('../controllers/authController');

const User = require('../models/User');
const { protect, authorize } = require('../middleware/authMiddleware');

/* =========================================================
   Minimal in-memory rate limiter
   Swap for redis / express-rate-limit in multi-instance deployments.
   ========================================================= */
const rateLimit = ({ windowMs, max, message }) => {
  const hits = new Map();

  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now > entry.reset) hits.delete(key);
    }
  }, windowMs);
  if (sweeper.unref) sweeper.unref();

  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const entry = hits.get(key) || { count: 0, reset: now + windowMs };

    if (now > entry.reset) {
      entry.count = 0;
      entry.reset = now + windowMs;
    }

    entry.count += 1;
    hits.set(key, entry);

    if (entry.count > max) {
      res.set('Retry-After', Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({ message });
    }
    return next();
  };
};

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many registrations from this IP. Please try again later.',
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many login attempts. Please try again later.',
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Too many OTP attempts. Please try again later.',
});

/* =========================================================
   PUBLIC ROUTES
   ========================================================= */

// Email + password signup (customer or vendor only — admin is seeded/invited)
router.post('/register', registerLimiter, registerUser);

// Email + password login → triggers OTP
router.post('/login', loginLimiter, loginUser);

// OTP verification → returns JWT + user
router.post('/verify-otp', otpLimiter, verifyOTP);

/* =========================================================
   GOOGLE OAUTH TOKEN EXCHANGE
   After Google redirects to the frontend `/oauth/callback` page,
   that page calls this endpoint (session-authenticated by Passport)
   to obtain a JWT for localStorage. Google accounts are always
   resolved to `role: 'customer'` unless the account already exists.
   ========================================================= */
router.get('/google-token', (req, res) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  const user = req.user;
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'supersecretkey',
    { expiresIn: '1d' }
  );
  res.json({
    token,
    user: {
      id: user._id,
      email: user.email || '',
      name: user.name || user.email?.split('@')[0] || 'User',
      role: user.role,
      avatar: user.avatar || '',
      storeName: user.storeName || '',
      vendorStatus: user.vendorStatus || 'none',
    },
  });
});

/* =========================================================
   AUTHENTICATED ROUTES
   ========================================================= */

// Current user (accepts Bearer header OR httpOnly cookie via `protect`)
router.get('/me', protect, getMe);

// Quick dashboard ping (kept from original, now role-agnostic)
router.get('/dashboard', protect, (req, res) =>
  res.json({
    message: `Welcome, ${req.user.role}`,
    id: req.user.id,
    role: req.user.role,
  })
);

/* =========================================================
   ADMIN ROUTES
   ========================================================= */

// Approve / reject / suspend a vendor
router.post('/vendor/status', protect, authorize('admin'), updateVendorStatus);

// List all vendors (used by the Vendors tab in the Admin Dashboard)
router.get('/admin/vendors', protect, authorize('admin'), async (req, res) => {
  try {
    const vendors = await User.find({ role: 'vendor' })
      .select('-password -otp -otpExpiry')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ vendors });
  } catch (error) {
    console.error('admin/vendors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;