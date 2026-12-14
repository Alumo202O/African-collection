// routes/productRoutes.js  (merged version)
const express = require('express');
const router = express.Router();
const {
  listProducts,
  getProduct,
  listVendorProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  adminListProducts,
  adminSetProductStatus,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/authMiddleware');

/* Public */
router.get('/products', listProducts);
router.get('/products/:id', getProduct);

/* Vendor + Admin */
router.get('/vendor/products',    protect, authorize('vendor', 'admin'), listVendorProducts);
router.post('/vendor/products',   protect, authorize('vendor', 'admin'), createProduct);
router.put('/vendor/products/:id',protect, authorize('vendor', 'admin'), updateProduct);
router.delete('/vendor/products/:id', protect, authorize('vendor','admin'), deleteProduct);

/* Admin-only */
router.get('/admin/products',           protect, authorize('admin'), adminListProducts);
router.post('/admin/products',          protect, authorize('admin'), createProduct);
router.put('/admin/products/:id',       protect, authorize('admin'), updateProduct);
router.delete('/admin/products/:id',    protect, authorize('admin'), deleteProduct);
router.put('/admin/products/:id/status',protect, authorize('admin'), adminSetProductStatus);

/* Optional: if you really want admin+vendor to share the create/delete endpoints above,
   use authorize('admin','vendor') on the /vendor/* ones instead. */

module.exports = router;