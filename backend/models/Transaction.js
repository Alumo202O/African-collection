const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    merchantRequestID: { type: String, required: true },
    checkoutRequestID: { type: String, required: true },
    resultCode: { type: Number, required: true },
    resultDesc: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
    }],
    deliveryAddress: {
        fullName: { type: String, trim: true },
        phone: { type: String, trim: true },
        addressLine: { type: String, trim: true },
        city: { type: String, trim: true },
        county: { type: String, trim: true },
    },
    status: { type: String, enum: ['pending', 'successful', 'failed'], default: 'pending' },
    amount: { type: Number },
    mpesaReceiptNumber: { type: String },
    phoneNumber: { type: String},
    transactionDate: { type: Date}
}, { timestamps: true });

transactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);