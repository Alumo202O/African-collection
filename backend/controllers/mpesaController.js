const mongoose = require('mongoose');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const { getApiBaseUrl } = require('../middleware/mpesaAuth');
const { assessStkCallback, normalizePhone, parseMpesaDate } = require('../utils/mpesaPayment');

exports.stkPush = async (req, res) => {
  const { phone, items, addressId } = req.body || {};
  const shortcode = process.env.MPESA_SHORTCODE || process.env.MPESA_SHORT_CODE;
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return res.status(400).json({ message: 'Enter a valid Kenyan mobile number, such as 0712345678.' });
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
    return res.status(400).json({ message: 'Add between 1 and 20 products before checkout.' });
  }
  if (!shortcode || !process.env.MPESA_PASSKEY || !process.env.MPESA_CALLBACK_URL) {
    return res.status(503).json({
      message: 'M-Pesa checkout needs a shortcode, passkey, and callback URL in backend/.env.',
    });
  }

  const quantities = new Map();
  for (const item of items) {
    const productId = String(item?.productId || '');
    const quantity = Number(item?.quantity);
    if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return res.status(400).json({ message: 'The cart contains an invalid product or quantity.' });
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }
  if ([...quantities.values()].some((quantity) => quantity > 20)) {
    return res.status(400).json({ message: 'A product quantity cannot exceed 20.' });
  }

  try {
    let deliveryAddress;
    if (addressId) {
      const savedAddress = req.user.addresses.id(String(addressId));
      if (!savedAddress) {
        return res.status(400).json({ message: 'Select a saved delivery address or remove the address selection.' });
      }
      deliveryAddress = {
        fullName: savedAddress.fullName,
        phone: savedAddress.phone,
        addressLine: savedAddress.addressLine,
        city: savedAddress.city,
        county: savedAddress.county,
      };
    }

    const products = await Product.find({
      _id: { $in: [...quantities.keys()] },
      status: 'active',
    }).lean();
    if (products.length !== quantities.size) {
      return res.status(400).json({ message: 'One or more cart products are no longer available.' });
    }

    const transactionItems = [];
    let amount = 0;
    for (const product of products) {
      const quantity = quantities.get(String(product._id));
      if (Number(product.stock) < quantity) {
        return res.status(400).json({ message: `${product.name} does not have enough stock.` });
      }
      const unitPrice = Number(product.price);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return res.status(400).json({ message: `${product.name} does not have a valid price.` });
      }
      amount += unitPrice * quantity;
      transactionItems.push({
        productId: product._id,
        name: product.name,
        quantity,
        unitPrice,
      });
    }
    amount = Math.round(amount);
    if (amount < 1 || amount > 150000) {
      return res.status(400).json({ message: 'The cart total must be between KSh 1 and KSh 150,000.' });
    }

    const timeParts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date()).reduce((parts, part) => {
      if (part.type !== 'literal') parts[part.type] = part.value;
      return parts;
    }, {});
    const timestamp = `${timeParts.year}${timeParts.month}${timeParts.day}${timeParts.hour}${timeParts.minute}${timeParts.second}`;
    const password = Buffer.from(`${shortcode}${process.env.MPESA_PASSKEY}${timestamp}`).toString('base64');
    const response = await fetch(`${getApiBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${req.mpesaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: normalizedPhone,
        PartyB: shortcode,
        PhoneNumber: normalizedPhone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: 'AfricanCollection',
        TransactionDesc: 'African Collection purchase',
      }),
    });
    const result = await response.json();
    if (!response.ok || result.ResponseCode !== '0' || !result.CheckoutRequestID || !result.MerchantRequestID) {
      console.error('M-Pesa STK request failed:', result);
      return res.status(502).json({ message: result.errorMessage || 'M-Pesa could not start the payment request.' });
    }

    await Transaction.create({
      merchantRequestID: result.MerchantRequestID,
      checkoutRequestID: result.CheckoutRequestID,
      userId: req.user._id,
      items: transactionItems,
      ...(deliveryAddress ? { deliveryAddress } : {}),
      amount,
      phoneNumber: normalizedPhone,
      resultCode: -1,
      resultDesc: result.CustomerMessage || 'Waiting for customer payment approval.',
      status: 'pending',
    });

    return res.status(202).json({
      message: result.CustomerMessage || 'Payment prompt sent. Approve it on your phone.',
      checkoutRequestID: result.CheckoutRequestID,
      amount,
      status: 'pending',
    });
  } catch (error) {
    console.error('M-Pesa checkout failed:', error.message);
    return res.status(502).json({ message: 'Could not start M-Pesa checkout. Please try again.' });
  }
};

exports.stkCallback = async (req, res) => {
  const callback = req.body?.Body?.stkCallback;
  if (!callback?.CheckoutRequestID || typeof callback.ResultCode !== 'number') {
    return res.status(400).send('Invalid callback');
  }

  try {
    const transaction = await Transaction.findOne({ checkoutRequestID: callback.CheckoutRequestID });
    if (!transaction) {
      console.warn('Received M-Pesa callback for an unknown checkout request.');
      return res.status(503).send('Payment record not available yet.');
    }

    const result = assessStkCallback(callback, transaction);
    if (result.status === 'successful') {
      const receiptAlreadyUsed = await Transaction.exists({
        mpesaReceiptNumber: result.receipt,
        _id: { $ne: transaction._id },
      });
      if (receiptAlreadyUsed) {
        result.status = 'review';
        result.resultDesc = 'M-Pesa receipt is already attached to another payment; manual review is required.';
        delete result.receipt;
        delete result.phoneNumber;
        delete result.transactionDate;
      }
    }

    const update = {
      resultCode: result.resultCode,
      resultDesc: result.resultDesc,
      status: result.status,
    };
    if (result.status === 'successful') {
      update.mpesaReceiptNumber = result.receipt;
      update.phoneNumber = result.phoneNumber;
      if (result.transactionDate) update.transactionDate = result.transactionDate;
    }

    const persisted = await Transaction.findOneAndUpdate(
      { checkoutRequestID: callback.CheckoutRequestID, status: { $ne: 'successful' } },
      { $set: update },
      { new: true, runValidators: true },
    );
    if (!persisted) return res.sendStatus(200);
    return res.sendStatus(200);
  } catch (error) {
    console.error('Could not save M-Pesa callback:', error.message);
    return res.status(500).send('Could not persist payment callback.');
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      checkoutRequestID: req.params.checkoutRequestID,
      userId: req.user._id,
    }).select('checkoutRequestID merchantRequestID amount resultDesc resultCode status mpesaReceiptNumber phoneNumber items deliveryAddress createdAt transactionDate reconciliationSource reconciliationReference reconciledAt');
    if (!transaction) {
      return res.status(404).json({ message: 'Payment request not found.' });
    }
    return res.json({ transaction });
  } catch (error) {
    console.error('Could not load M-Pesa status:', error.message);
    return res.status(500).json({ message: 'Could not load payment status.' });
  }
};

exports.getPaymentHistory = async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ message: 'Page must be positive and limit must be between 1 and 50.' });
  }

  try {
    const filter = { userId: req.user._id };
    const [total, totals] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            successfulPayments: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$status', 'successful'] },
                      { $eq: ['$resultCode', 0] },
                      { $ne: [{ $ifNull: ['$mpesaReceiptNumber', ''] }, ''] },
                      { $ne: [{ $ifNull: ['$transactionDate', null] }, null] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            pendingPayments: {
              $sum: {
                $cond: [
                  { $or: [{ $eq: ['$status', 'pending'] }, { $eq: ['$resultCode', -1] }] },
                  1,
                  0,
                ],
              },
            },
            reviewPayments: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'review'] },
                  1,
                  0,
                ],
              },
            },
            totalSpent: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$status', 'successful'] },
                      { $eq: ['$resultCode', 0] },
                      { $ne: [{ $ifNull: ['$mpesaReceiptNumber', ''] }, ''] },
                      { $ne: [{ $ifNull: ['$transactionDate', null] }, null] },
                    ],
                  },
                  { $ifNull: ['$amount', 0] },
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(page, totalPages);
    const transactions = await Transaction.find(filter)
      .select('checkoutRequestID merchantRequestID amount resultDesc resultCode status mpesaReceiptNumber phoneNumber items deliveryAddress createdAt transactionDate reconciliationSource reconciliationReference')
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit)
      .lean();

    return res.json({
      transactions,
      summary: {
        totalPayments: total,
        pendingPayments: Number(totals[0]?.pendingPayments || 0),
        reviewPayments: Number(totals[0]?.reviewPayments || 0),
        successfulPayments: Number(totals[0]?.successfulPayments || 0),
        totalSpent: Number(totals[0]?.totalSpent || 0),
      },
      pagination: { page: currentPage, limit, total, totalPages },
    });
  } catch (error) {
    console.error('Could not load payment history:', error.message);
    return res.status(500).json({ message: 'Could not load payment history.' });
  }
};
