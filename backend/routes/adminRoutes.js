const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

router.use(protect, authorize('admin'));

router.get('/summary', async (req, res) => {
  try {
    const yearAgo = new Date();
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);
    const [
      products,
      activeProducts,
      customers,
      vendors,
      vendorRecords,
      orders,
      payments,
      sales,
      recentTransactions,
      pendingOrders,
      revenueTrend,
      salesByCategory,
      topProducts,
      lowStockProducts,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: 'active', stock: { $gt: 0 } }),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'vendor' }),
      User.find({ role: 'vendor' })
        .select('name email storeName storeCategory vendorStatus isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Transaction.countDocuments({ $or: [{ status: 'successful' }, { resultCode: 0 }] }),
      Transaction.countDocuments(),
      Transaction.aggregate([
        { $match: { $or: [{ status: 'successful' }, { resultCode: 0 }] } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('userId', 'name email')
        .lean(),
      Transaction.countDocuments({
        $or: [{ status: 'pending' }, { resultCode: -1 }],
      }),
      Transaction.aggregate([
        { $match: { $or: [{ status: 'successful' }, { resultCode: 0 }], createdAt: { $gte: yearAgo } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: 'Africa/Nairobi',
              },
            },
            revenue: { $sum: '$amount' },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Transaction.aggregate([
        { $match: { $or: [{ status: 'successful' }, { resultCode: 0 }] } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: Product.collection.name,
            localField: 'items.productId',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$product.category', 'uncategorized'] },
            revenue: { $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] } },
            unitsSold: { $sum: '$items.quantity' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { $or: [{ status: 'successful' }, { resultCode: 0 }] } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            name: { $first: '$items.name' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] } },
          },
        },
        {
          $lookup: {
            from: Product.collection.name,
            localField: '_id',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            productId: '$_id',
            name: { $ifNull: ['$product.title', '$name'] },
            category: { $ifNull: ['$product.category', 'uncategorized'] },
            image: { $arrayElemAt: ['$product.images', 0] },
            unitsSold: 1,
            revenue: 1,
          },
        },
        { $sort: { unitsSold: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Product.find({ stock: { $lte: 5 }, status: { $nin: ['draft', 'suspended'] } })
        .select('name title category images stock status')
        .sort({ stock: 1, updatedAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const recentOrders = recentTransactions.map((transaction) => ({
      id: transaction.checkoutRequestID,
      customer: transaction.userId?.name || transaction.userId?.email || 'Customer',
      amount: Number(transaction.amount || 0),
      status: transaction.status || (
        transaction.resultCode === 0 ? 'successful' :
          transaction.resultCode === -1 ? 'pending' : 'failed'
      ),
      createdAt: transaction.createdAt,
      items: transaction.items || [],
      mpesaReceiptNumber: transaction.mpesaReceiptNumber || '',
      deliveryAddress: transaction.deliveryAddress || null,
    }));

    return res.json({
      metrics: {
        totalSales: Number(sales[0]?.total || 0),
        totalOrders: orders,
        payments,
        products,
        activeProducts,
        customers,
        vendors,
        pendingOrders,
      },
      recentOrders,
      analytics: {
        revenueTrend: revenueTrend.map((point) => ({
          date: point._id,
          revenue: Number(point.revenue || 0),
          transactions: Number(point.transactions || 0),
        })),
        salesByCategory: salesByCategory.map((category) => ({
          category: category._id,
          revenue: Number(category.revenue || 0),
          unitsSold: Number(category.unitsSold || 0),
        })),
        topProducts,
        lowStockProducts,
      },
      vendors: vendorRecords,
    });
  } catch (error) {
    console.error('Admin summary error:', error);
    return res.status(500).json({ message: 'Could not load admin dashboard data.' });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    const limit = Math.min(Math.max(Number(req.query.limit) || 250, 1), 500);
    const filter = { role: 'customer' };
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const search = new RegExp(escapedQuery, 'i');
      filter.$or = [{ name: search }, { email: search }];
    }

    const [customers, totalCustomers] = await Promise.all([
      User.find(filter)
        .select('name email phone role isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);
    return res.json({ customers, totalCustomers });
  } catch (error) {
    console.error('Admin customers error:', error);
    return res.status(500).json({ message: 'Could not load customers.' });
  }
});

router.patch('/customers/:id/status', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid customer ID.' });
  }
  if (typeof req.body.isActive !== 'boolean') {
    return res.status(400).json({ message: 'isActive must be true or false.' });
  }

  try {
    const customer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'customer' },
      { isActive: req.body.isActive },
      { new: true, runValidators: true },
    ).select('name email phone role isActive createdAt');
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }
    return res.json({ customer });
  } catch (error) {
    console.error('Admin customer status error:', error);
    return res.status(500).json({ message: 'Could not update customer status.' });
  }
});

module.exports = router;
