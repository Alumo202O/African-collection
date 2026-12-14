// backend/models/Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    title:       { type: String, trim: true },
    description: { type: String, default: '' },
    price:       { type: Number, required: true, min: 0 },
    stock:       { type: Number, default: 0, min: 0 },
    category:    { type: String, default: '' },
    images:      [{ type: String }],
    vendor:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    vendorName:  { type: String, default: '' },
    status:      { type: String, enum: ['active', 'inactive', 'draft', 'out-of-stock', 'suspended'], default: 'active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);