// models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Social-only accounts (Google) have no password.
    password: { type: String, required: false, select: false },

    // Google identity
    googleId: { type: String, unique: true, sparse: true },

    name: { type: String, default: 'New User', trim: true },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '' },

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
      enum: ['clothing', 'shoes', 'accessories', 'mixed', ''],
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
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);