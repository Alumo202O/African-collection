const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const FinanceMovement = require('../models/FinanceMovement');
const User = require('../models/User');
const { normalizePhone } = require('../utils/mpesaPayment');

router.use(protect, authorize('admin'));

const confirmedPaymentFilter = {
  status: 'successful',
  resultCode: 0,
  mpesaReceiptNumber: { $exists: true, $ne: '' },
  transactionDate: { $type: 'date' },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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
      Transaction.countDocuments(confirmedPaymentFilter),
      Transaction.countDocuments(),
      Transaction.aggregate([
        { $match: confirmedPaymentFilter },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('userId', 'name email')
        .lean(),
      Transaction.countDocuments({
        $or: [{ status: { $in: ['pending', 'review'] } }, { resultCode: -1 }],
      }),
      Transaction.aggregate([
        { $match: { ...confirmedPaymentFilter, createdAt: { $gte: yearAgo } } },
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
        { $match: confirmedPaymentFilter },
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
        { $match: confirmedPaymentFilter },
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
      status: (transaction.status === 'successful' || (!transaction.status && transaction.resultCode === 0)) && (
        transaction.resultCode !== 0
        || !transaction.mpesaReceiptNumber
        || !transaction.transactionDate
      ) ? 'review' : transaction.status || (
        transaction.resultCode === 0 ? 'successful' :
          transaction.resultCode === -1 ? 'pending' : 'failed'
      ),
      createdAt: transaction.createdAt,
      transactionDate: transaction.transactionDate || null,
      items: transaction.items || [],
      mpesaReceiptNumber: transaction.mpesaReceiptNumber || '',
      phoneNumber: transaction.phoneNumber || '',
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

router.get('/payments', async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  const status = String(req.query.status || '').trim();
  const query = String(req.query.q || '').trim();
  const supportedStatuses = ['pending', 'successful', 'failed', 'review'];
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ message: 'Page must be positive and limit must be between 1 and 50.' });
  }
  if (status && status !== 'all' && !supportedStatuses.includes(status)) {
    return res.status(400).json({ message: 'Unsupported payment status filter.' });
  }

  try {
    const filter = {};
    if (status === 'successful') filter.status = 'successful';
    else if (status && status !== 'all') filter.status = status;
    if (query) {
      const search = new RegExp(escapeRegex(query), 'i');
      const matchingUsers = await User.find({
        role: { $in: ['customer', 'vendor', 'admin'] },
        $or: [{ name: search }, { email: search }],
      }).select('_id').lean();
      filter.$or = [
        { checkoutRequestID: search },
        { merchantRequestID: search },
        { mpesaReceiptNumber: search },
        { phoneNumber: search },
        { userId: { $in: matchingUsers.map((user) => user._id) } },
      ];
    }

    const [total, transactions] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.find(filter)
        .populate('userId', 'name email')
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);
    return res.json({
      transactions,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    console.error('Admin payments error:', error);
    return res.status(500).json({ message: 'Could not load payment records.' });
  }
});

router.post('/payments/:checkoutRequestID/reconcile', async (req, res) => {
  const { receiptNumber, amount, phoneNumber, transactionDate, statementReference } = req.body || {};
  const normalizedPhone = normalizePhone(phoneNumber);
  const parsedAmount = Number(amount);
  const paidAt = new Date(transactionDate);
  const trimmedReceipt = String(receiptNumber || '').trim();
  const trimmedReference = String(statementReference || '').trim();
  if (!trimmedReceipt || trimmedReceipt.length > 40 || !trimmedReference || trimmedReference.length > 100) {
    return res.status(400).json({ message: 'Enter the M-Pesa receipt number and a statement reference.' });
  }
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || !normalizedPhone || Number.isNaN(paidAt.getTime())) {
    return res.status(400).json({ message: 'Enter a valid amount, Kenyan phone number, and payment date.' });
  }

  try {
    const transaction = await Transaction.findOne({ checkoutRequestID: req.params.checkoutRequestID });
    if (!transaction) return res.status(404).json({ message: 'Payment request not found.' });
    if (!['pending', 'review', 'failed'].includes(transaction.status)
      && !(transaction.status === 'successful' && (
        transaction.resultCode !== 0
        || !transaction.mpesaReceiptNumber
        || !transaction.transactionDate
      ))) {
      return res.status(409).json({ message: 'Only unconfirmed payments can be reconciled.' });
    }
    if (parsedAmount !== Number(transaction.amount) || normalizedPhone !== normalizePhone(transaction.phoneNumber)) {
      return res.status(400).json({ message: 'The statement amount and phone must match the checkout record.' });
    }
    const receiptAlreadyUsed = await Transaction.exists({
      mpesaReceiptNumber: trimmedReceipt,
      _id: { $ne: transaction._id },
    });
    if (receiptAlreadyUsed) {
      return res.status(409).json({ message: 'That M-Pesa receipt is already attached to another payment.' });
    }

    const reconciledAt = new Date();
    const reconciledTransaction = await Transaction.findOneAndUpdate(
      {
        _id: transaction._id,
        $or: [
          { status: { $in: ['pending', 'review', 'failed'] } },
          {
            status: 'successful',
            $or: [
              { resultCode: { $ne: 0 } },
              { mpesaReceiptNumber: { $exists: false } },
              { mpesaReceiptNumber: null },
              { mpesaReceiptNumber: '' },
              { transactionDate: { $exists: false } },
              { transactionDate: null },
            ],
          },
        ],
      },
      {
        $set: {
          status: 'successful',
          resultCode: 0,
          resultDesc: 'Payment manually reconciled against an M-Pesa statement.',
          mpesaReceiptNumber: trimmedReceipt,
          phoneNumber: normalizedPhone,
          transactionDate: paidAt,
          reconciliationSource: 'statement',
          reconciliationReference: trimmedReference,
          reconciledAt,
          reconciledBy: req.user._id,
        },
      },
      { new: true, runValidators: true },
    );
    if (!reconciledTransaction) {
      return res.status(409).json({ message: 'This payment was updated by another request. Refresh before reconciling.' });
    }

    return res.json({ transaction: reconciledTransaction });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'That M-Pesa receipt is already recorded.' });
    }
    console.error('Payment reconciliation error:', error);
    return res.status(500).json({ message: 'Could not reconcile this payment.' });
  }
});

router.get('/finance', async (req, res) => {
  try {
    const [collections, movementTotals, pendingPayments, reviewPayments, recentMovements] = await Promise.all([
      Transaction.aggregate([
        { $match: confirmedPaymentFilter },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      FinanceMovement.aggregate([
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.countDocuments({ status: 'pending' }),
      Transaction.countDocuments({ status: 'review' }),
      FinanceMovement.find({})
        .populate('beneficiaryId', 'name email storeName')
        .populate('recordedBy', 'name email')
        .sort({ paidAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const movementSummary = movementTotals.reduce((summary, movement) => {
      summary[movement._id] = { total: Number(movement.total || 0), count: movement.count };
      return summary;
    }, {});
    const grossCollections = Number(collections[0]?.total || 0);
    const totalOutflows = movementTotals.reduce((total, movement) => total + Number(movement.total || 0), 0);

    return res.json({
      grossCollections,
      confirmedReceiptCount: Number(collections[0]?.count || 0),
      platformEarnings: null,
      vendorPayable: null,
      commissionConfigured: false,
      ledgerBalanceEstimate: grossCollections - totalOutflows,
      balanceDescription: 'App-ledger estimate only; not a live M-Pesa wallet balance or vendor payable balance.',
      movements: movementSummary,
      pendingPayments,
      reviewPayments,
      recentMovements,
    });
  } catch (error) {
    console.error('Admin finance summary error:', error);
    return res.status(500).json({ message: 'Could not load finance summary.' });
  }
});

router.get('/finance/movements', async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ message: 'Page must be positive and limit must be between 1 and 50.' });
  }

  try {
    const [total, movements] = await Promise.all([
      FinanceMovement.countDocuments(),
      FinanceMovement.find({})
        .populate('beneficiaryId', 'name email storeName')
        .populate('recordedBy', 'name email')
        .sort({ paidAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);
    return res.json({
      movements,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    console.error('Admin finance movements error:', error);
    return res.status(500).json({ message: 'Could not load finance movements.' });
  }
});

router.get('/finance/vendors', async (req, res) => {
  try {
    const vendors = await User.find({ role: 'vendor' })
      .select('name email storeName')
      .sort({ storeName: 1, name: 1 })
      .lean();
    return res.json({ vendors });
  } catch (error) {
    console.error('Admin finance vendors error:', error);
    return res.status(500).json({ message: 'Could not load vendor list.' });
  }
});

router.post('/finance/movements', async (req, res) => {
  const {
    type,
    beneficiaryId,
    beneficiaryName,
    amount,
    method,
    externalReference,
    transactionId,
    paidAt,
    notes,
  } = req.body || {};
  const parsedAmount = Number(amount);
  const parsedDate = new Date(paidAt);
  const reference = String(externalReference || '').trim();
  const name = String(beneficiaryName || '').trim();

  if (!['company_withdrawal', 'vendor_payout', 'refund'].includes(type)) {
    return res.status(400).json({ message: 'Choose a company withdrawal, vendor payout, or refund.' });
  }
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || !['mpesa', 'bank', 'other'].includes(method)) {
    return res.status(400).json({ message: 'Enter a positive amount and supported transfer method.' });
  }
  if (
    !reference
    || reference.length > 100
    || (type !== 'vendor_payout' && !name)
    || name.length > 120
    || Number.isNaN(parsedDate.getTime())
  ) {
    return res.status(400).json({ message: 'Enter the beneficiary, external transfer reference, and transfer date.' });
  }
  if (String(notes || '').length > 500) {
    return res.status(400).json({ message: 'Notes cannot exceed 500 characters.' });
  }

  try {
    let linkedBeneficiary;
    if (type === 'vendor_payout') {
      if (!mongoose.isValidObjectId(beneficiaryId)) {
        return res.status(400).json({ message: 'Select a valid vendor for this payout.' });
      }
      linkedBeneficiary = await User.findOne({ _id: beneficiaryId, role: 'vendor' }).select('name email storeName');
      if (!linkedBeneficiary) return res.status(404).json({ message: 'Vendor not found.' });
    }

    let linkedTransaction;
    if (type === 'refund') {
      if (!mongoose.isValidObjectId(transactionId)) {
        return res.status(400).json({ message: 'Select the original payment for this refund.' });
      }
      linkedTransaction = await Transaction.findOne({
        _id: transactionId,
        ...confirmedPaymentFilter,
      }).select('amount');
      if (!linkedTransaction) return res.status(404).json({ message: 'Confirmed payment not found.' });
      const alreadyRefunded = await FinanceMovement.aggregate([
        { $match: { type: 'refund', transactionId: linkedTransaction._id } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);
      if (Number(alreadyRefunded[0]?.total || 0) + parsedAmount > linkedTransaction.amount) {
        return res.status(400).json({ message: 'Total refunds cannot exceed the original payment amount.' });
      }
    }

    const movement = await FinanceMovement.create({
      type,
      ...(linkedBeneficiary ? { beneficiaryId: linkedBeneficiary._id } : {}),
      beneficiaryName: linkedBeneficiary
        ? linkedBeneficiary.storeName || linkedBeneficiary.name || linkedBeneficiary.email
        : name,
      amount: parsedAmount,
      method,
      externalReference: reference,
      ...(linkedTransaction ? { transactionId: linkedTransaction._id } : {}),
      paidAt: parsedDate,
      notes: String(notes || '').trim(),
      recordedBy: req.user._id,
    });

    return res.status(201).json({ movement });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This transfer reference has already been recorded.' });
    }
    console.error('Admin finance movement error:', error);
    return res.status(500).json({ message: 'Could not record this finance movement.' });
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
