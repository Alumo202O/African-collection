// controllers/authController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendOTPEmail = require('../utils/sendEmail');

/* ─────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────── */

const generateOTP = () => crypto.randomInt(100000, 1000000).toString();

/** Timing-safe string compare — defeats OTP timing side-channels. */
const safeCompare = (a, b) => {
  const bufA = Buffer.from(String(a ?? ''));
  const bufB = Buffer.from(String(b ?? ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const signAuthToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'supersecretkey',
    { expiresIn: '1d' }
  );

const setAuthCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  });
};

/** Build a consistent user payload for the frontend. */
const publicUser = (user) => ({
  id: user._id,
  email: user.email || '',
  name: user.name || 'User',
  role: user.role,
  avatar: user.avatar || '',
  storeName: user.storeName || '',
  vendorStatus: user.vendorStatus || 'none',
  isVerified: Boolean(user.isVerified),
});

/** Only these roles can self-register. Admin is seeded or invited. */
const SELF_REGISTER_ROLES = ['customer', 'vendor'];

/* ─────────────────────────────────────────────────────────
   Register
   ───────────────────────────────────────────────────────── */
exports.registerUser = async (req, res) => {
  try {
    const { email, password, name, role, storeName, storeCategory } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const requestedRole = SELF_REGISTER_ROLES.includes(role) ? role : 'customer';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const otp = generateOTP();

    const doc = {
      email: normalizedEmail,
      password: hashedPassword,
      name: name || 'New User',
      role: requestedRole,
      otp,
      otpExpiry: Date.now() + 10 * 60 * 1000,
    };

    if (requestedRole === 'vendor') {
      doc.storeName = storeName || '';
      doc.storeCategory = ['clothing', 'shoes', 'accessories', 'watches', 'electronics', 'handbags-wallets', 'mixed'].includes(storeCategory)
        ? storeCategory
        : '';
      doc.vendorStatus = 'pending';
    }

    const newUser = await User.create(doc);

    try {
      await sendOTPEmail(normalizedEmail, otp);
    } catch {
      newUser.otp = null;
      newUser.otpExpiry = null;
      await newUser.save();
      return res.status(503).json({
        message: 'Your account was created, but we could not send the verification email. Please sign in to request a new code.',
      });
    }

    return res.status(201).json({
      message: 'Registration successful. Please verify your OTP.',
      requiresOTP: true,
      email: newUser.email,
      role: newUser.role,
    });
  } catch (error) {
    console.error('Error in register route:', error);
    return res.status(500).json({ message: 'Server error during registration' });
  }
};

/* ─────────────────────────────────────────────────────────
   Login
   ───────────────────────────────────────────────────────── */
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is disabled. Please contact support.' });
    }
    if (!user.password) {
      return res.status(401).json({
        message: 'This account uses Google sign-in. Please continue with Google.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000;
    await user.save();

    try {
      await sendOTPEmail(user.email, otp);
    } catch {
      user.otp = null;
      user.otpExpiry = null;
      await user.save();
      return res.status(503).json({
        message: 'We could not send your verification email. Please try again later.',
      });
    }

    return res.status(200).json({
      message: 'Credentials valid. OTP sent to email.',
      requiresOTP: true,
      email: user.email,
    });
  } catch (error) {
    console.error('Error in login route:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
};

/* ─────────────────────────────────────────────────────────
   Verify OTP
   ───────────────────────────────────────────────────────── */
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !/^\d{6}$/.test(String(otp || ''))) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !user.otp || !user.otpExpiry) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    if (new Date(user.otpExpiry).getTime() < Date.now()) {
      user.otp = null;
      user.otpExpiry = null;
      await user.save();
      return res.status(400).json({ error: 'OTP has expired' });
    }

    if (!safeCompare(user.otp, otp)) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // Single-use: invalidate immediately
    user.otp = null;
    user.otpExpiry = null;
    user.isVerified = true;
    await user.save();

    if (req.session) {
      req.session.userId = user._id.toString();
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      message: 'Authentication successful',
      token,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Error in verify route:', error);
    return res.status(500).json({ error: 'Server error during verification' });
  }
};

/* ─────────────────────────────────────────────────────────
   Current user (Bearer + cookie aware)
   ───────────────────────────────────────────────────────── */
exports.getMe = async (req, res) => {
  try {
    const user = req.user; // set by `protect`
    return res.json({
      authenticated: true,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Error in /me:', error);
    return res.status(500).json({ error: 'Server error' });
  }
};

/* ─────────────────────────────────────────────────────────
   Admin: approve / reject / suspend a vendor
   ───────────────────────────────────────────────────────── */
exports.updateVendorStatus = async (req, res) => {
  try {
    const { userId, status } = req.body;
    const allowed = ['pending', 'approved', 'rejected', 'suspended'];

    if (!userId || !allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid request' });
    }

    const user = await User.findById(userId);
    if (!user || user.role !== 'vendor') {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    user.vendorStatus = status;
    await user.save();

    res.json({ message: 'Vendor status updated', vendorStatus: user.vendorStatus });
  } catch (error) {
    console.error('Error updating vendor status:', error);
    res.status(500).json({ message: 'Server error' });
  }
};