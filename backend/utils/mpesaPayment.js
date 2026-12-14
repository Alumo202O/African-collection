const normalizePhone = (value) => {
  const phone = String(value || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  const normalized = phone.startsWith('0') ? `254${phone.slice(1)}` : phone;
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
};

const parseMpesaDate = (value) => {
  const match = String(value || '').match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
  if (!match) return null;

  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    utcDate.getUTCFullYear() !== year
    || utcDate.getUTCMonth() !== month - 1
    || utcDate.getUTCDate() !== day
    || utcDate.getUTCHours() !== hour
    || utcDate.getUTCMinutes() !== minute
    || utcDate.getUTCSeconds() !== second
  ) return null;

  return new Date(utcDate.getTime() - 3 * 60 * 60 * 1000);
};

const assessStkCallback = (callback, transaction) => {
  const metadata = callback.CallbackMetadata?.Item || [];
  const findMetadata = (name) => metadata.find((item) => item.Name === name)?.Value;
  const receipt = String(findMetadata('MpesaReceiptNumber') || '').trim();
  const amount = Number(findMetadata('Amount'));
  const phoneNumber = normalizePhone(findMetadata('PhoneNumber'));
  const transactionDate = parseMpesaDate(findMetadata('TransactionDate'));

  if (callback.ResultCode !== 0) {
    return {
      status: 'failed',
      resultCode: callback.ResultCode,
      resultDesc: callback.ResultDesc || 'M-Pesa payment failed.',
    };
  }

  if (
    !receipt
    || amount !== Number(transaction.amount)
    || phoneNumber !== transaction.phoneNumber
    || !transactionDate
  ) {
    return {
      status: 'review',
      resultCode: callback.ResultCode,
      resultDesc: 'M-Pesa reported success, but payment details need manual review.',
    };
  }

  return {
    status: 'successful',
    resultCode: callback.ResultCode,
    resultDesc: callback.ResultDesc || 'Payment confirmed.',
    receipt,
    phoneNumber,
    transactionDate,
  };
};

module.exports = { assessStkCallback, normalizePhone, parseMpesaDate };
