// models/User.js
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  addressLine: { type: String, required: true, trim: true, maxlength: 180 },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  county: { type: String, required: true, trim: true, maxlength: 80 },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Social-only accounts can sign in without a password.
    password: { type: String, required: false, select: false },

    // Google identity
    googleId: { type: String, unique: true, sparse: true },

    name: { type: String, default: 'New User', trim: true },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '' },
    mpesaPhone: { type: String, default: '' },
    addresses: { type: [addressSchema], default: [] },

    // RBAC — three roles, least privilege default
    role: {
      type: String,
      enum: {
        values: ['customer', 'vendor', 'admin'],
        message: '{VALUE} is not a valid role',
      },
      default: 'customer',
    },

    // Vendor-only fields
    storeName: { type: String, default: '', trim: true },
    storeDescription: { type: String, default: '', trim: true },
    storeCategory: {
      type: String,
      enum: ['clothing', 'shoes', 'accessories', 'watches', 'electronics', 'handbags-wallets', 'mixed', ''],
      default: '',
    },
    vendorStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected', 'suspended'],
      default: 'none',
    },

    // Auth state
    otp: { type: String, default: null },
    otpExpiry: { type: Date, default: null },
    passwordResetOtpHash: { type: String, default: null, select: false },
    passwordResetOtpExpiresAt: { type: Date, default: null, select: false },
    passwordResetOtpAttempts: { type: Number, default: 0, select: false },
    passwordChangedAt: { type: Date, default: null },
    oauthCodeHash: { type: String, default: null, select: false },
    oauthCodeExpiresAt: { type: Date, default: null, select: false },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);