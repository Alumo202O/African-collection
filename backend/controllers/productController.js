// controllers/productController.js
const Product = require('../models/Product');

// ── Public / Customer ─────────────────────────────────────
exports.listProducts = async (req, res) => {
  try {
    const { category, q, limit = 60 } = req.query;
    const filter = { status: 'active' };
    if (category && ['clothing', 'shoes', 'accessories', 'electronics', 'handbags-wallets'].includes(category)) {
      filter.category = category;
    }
    if (q) filter.$text = { $search: String(q) };

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 60, 120))
      .lean();

    res.json({ products });
  } catch (error) {
    console.error('listProducts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ product });
  } catch (error) {
    console.error('getProduct error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── Vendor ────────────────────────────────────────────────
exports.listVendorProducts = async (req, res) => {
  try {
    const products = await Product.find({ vendor: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ products });
  } catch (error) {
    console.error('listVendorProducts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createProduct = async (req, res) => {
  try {
    if (req.user.vendorStatus !== 'approved' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Your store must be approved before adding products.' });
    }

    const { title, description, price, category, images, stock } = req.body;

    const numericPrice = Number(price);
    const numericStock = stock === '' || stock == null ? 0 : Number(stock);
    if (!String(title || '').trim() || price == null || !category) {
      return res.status(400).json({ message: 'Title, price and category are required.' });
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Price must be greater than zero.' });
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      return res.status(400).json({ message: 'Stock must be a non-negative whole number.' });
    }
    if (!['clothing', 'shoes', 'accessories', 'electronics', 'handbags-wallets'].includes(category)) {
      return res.status(400).json({ message: 'Invalid category.' });
    }

    const product = await Product.create({
      name: String(title).trim(),
      title: String(title).trim(),
      description: String(description || '').trim(),
      price: numericPrice,
      category,
      images: Array.isArray(images) ? images.filter((u) => typeof u === 'string').slice(0, 8) : [],
      stock: numericStock,
      vendor: req.user._id,
      vendorName: req.user.storeName || req.user.name || 'African Collection Vendor',
      status: Number(stock) > 0 ? 'active' : 'inactive',
    });

    res.status(201).json({ message: 'Product created', product });
  } catch (error) {
    console.error('createProduct error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Ownership check — vendors can only edit their own products
    if (req.user.role !== 'admin' && String(product.vendor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to edit this product.' });
    }

    const allowed = ['description', 'price', 'category', 'images', 'stock'];
    if (req.body.price !== undefined && (!Number.isFinite(Number(req.body.price)) || Number(req.body.price) <= 0)) {
      return res.status(400).json({ message: 'Price must be greater than zero.' });
    }
    if ((req.body.title !== undefined || req.body.name !== undefined)
      && !String(req.body.title ?? req.body.name).trim()) {
      return res.status(400).json({ message: 'Product name is required.' });
    }
    if (req.body.stock !== undefined && (!Number.isInteger(Number(req.body.stock)) || Number(req.body.stock) < 0)) {
      return res.status(400).json({ message: 'Stock must be a non-negative whole number.' });
    }
    if (req.body.category !== undefined && !['clothing', 'shoes', 'accessories', 'electronics', 'handbags-wallets'].includes(req.body.category)) {
      return res.status(400).json({ message: 'Invalid category.' });
    }
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) product[key] = req.body[key];
    });
    if (req.body.title !== undefined || req.body.name !== undefined) {
      product.name = String(req.body.title ?? req.body.name).trim();
      product.title = product.name;
    }

    // Auto-derive status from stock unless admin overrides
    if (req.user.role !== 'admin') {
      product.status = product.stock > 0 ? 'active' : 'inactive';
    } else if (!['draft', 'suspended'].includes(product.status)) {
      product.status = product.stock > 0 ? 'active' : 'out-of-stock';
    }

    await product.save();
    res.json({ message: 'Product updated', product });
  } catch (error) {
    console.error('updateProduct error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (req.user.role !== 'admin' && String(product.vendor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this product.' });
    }

    await product.deleteOne();
    res.json({ message: 'Product deleted' });
  } catch (error) {
    console.error('deleteProduct error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── Admin ─────────────────────────────────────────────────
exports.adminListProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ products });
  } catch (error) {
    console.error('adminListProducts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.adminSetProductStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['active', 'inactive', 'draft', 'out-of-stock', 'suspended'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (status === 'active' && product.stock <= 0) {
      return res.status(400).json({ message: 'Add stock before activating this product.' });
    }
    product.status = status;
    await product.save();
    res.json({ message: 'Product status updated', product });
  } catch (error) {
    console.error('adminSetProductStatus error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};