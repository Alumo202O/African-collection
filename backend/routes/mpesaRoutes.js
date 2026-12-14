const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { generateToken } = require('../middleware/mpesaAuth');
const {
  stkPush,
  stkCallback,
  getPaymentStatus,
  getPaymentHistory,
} = require('../controllers/mpesaController');

router.post('/stkpush', protect, generateToken, stkPush);
router.post('/callback', stkCallback);
router.get('/status/:checkoutRequestID', protect, getPaymentStatus);
router.get('/history', protect, getPaymentHistory);

module.exports = router;
