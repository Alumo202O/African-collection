const test = require('node:test');
const assert = require('node:assert/strict');
const { assessStkCallback, normalizePhone, parseMpesaDate } = require('../utils/mpesaPayment');

const transaction = {
  amount: 1250,
  phoneNumber: '254712345678',
};

const successfulCallback = {
  ResultCode: 0,
  ResultDesc: 'The service request is processed successfully.',
  CallbackMetadata: {
    Item: [
      { Name: 'Amount', Value: 1250 },
      { Name: 'MpesaReceiptNumber', Value: 'RCP1234567' },
      { Name: 'PhoneNumber', Value: 254712345678 },
      { Name: 'TransactionDate', Value: 20261214123456 },
    ],
  },
};

test('confirms callbacks only when receipt, amount, and phone match the checkout', () => {
  const result = assessStkCallback(successfulCallback, transaction);

  assert.equal(result.status, 'successful');
  assert.equal(result.receipt, 'RCP1234567');
  assert.equal(result.phoneNumber, transaction.phoneNumber);
  assert.equal(result.transactionDate.toISOString(), '2026-12-14T09:34:56.000Z');
});

test('moves successful callbacks with mismatched payment details to review', () => {
  const callback = structuredClone(successfulCallback);
  callback.CallbackMetadata.Item[0].Value = 1200;

  const result = assessStkCallback(callback, transaction);
  assert.equal(result.status, 'review');
  assert.equal(result.resultCode, 0);
});

test('requires a valid provider payment timestamp before confirming a receipt', () => {
  const callback = structuredClone(successfulCallback);
  callback.CallbackMetadata.Item.find((item) => item.Name === 'TransactionDate').Value = 20260230123456;

  const result = assessStkCallback(callback, transaction);
  assert.equal(result.status, 'review');
});

test('marks provider failures as failed without requiring success metadata', () => {
  const result = assessStkCallback({
    ResultCode: 1032,
    ResultDesc: 'Request cancelled by user.',
  }, transaction);

  assert.equal(result.status, 'failed');
  assert.equal(result.resultCode, 1032);
});

test('normalizes supported Kenyan phone formats and rejects invalid values', () => {
  assert.equal(normalizePhone('+254 712 345 678'), transaction.phoneNumber);
  assert.equal(normalizePhone('0712-345-678'), transaction.phoneNumber);
  assert.equal(normalizePhone('12345'), null);
});

test('does not invent a payment timestamp for malformed provider dates', () => {
  assert.equal(parseMpesaDate('bad-date'), null);
  assert.equal(parseMpesaDate('20260230123456'), null);
});
