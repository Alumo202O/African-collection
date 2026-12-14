import { useEffect } from 'react';
import './PaymentReceipt.css';

const formatCurrency = (value) => `KSh ${Number(value || 0).toLocaleString('en-KE')}`;

const formatNairobiDate = (value) => {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
};

const formatPhone = (value, masked) => {
  const phone = String(value || '');
  if (!phone) return 'Unavailable';
  if (!masked || phone.length < 6) return phone;
  return `${phone.slice(0, 4)}••••${phone.slice(-3)}`;
};

export default function PaymentReceipt({
  transaction,
  customerName = '',
  maskedPhone = false,
  onClose,
}) {
  useEffect(() => {
    if (!onClose) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!transaction) return null;

  const paid = transaction.status === 'successful'
    && Number(transaction.resultCode) === 0
    && Boolean(transaction.mpesaReceiptNumber)
    && Boolean(transaction.transactionDate);
  const transactionTime = transaction.transactionDate;

  return (
    <div
      className="receipt-viewer"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        className="receipt-paper"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
      >
        <div className="receipt-actions">
          <button type="button" className="receipt-print-button" onClick={() => window.print()} disabled={!paid}>
            Print / Save as PDF
          </button>
          <button type="button" className="receipt-close-button" onClick={onClose} aria-label="Close receipt">
            Close
          </button>
        </div>

        <header className="receipt-header">
          <span className="receipt-brand-mark">AC</span>
          <div>
            <h2 id="receipt-title">African Collection</h2>
            <p>Payment receipt</p>
          </div>
          <span className={`receipt-status ${paid ? 'is-paid' : 'is-unconfirmed'}`}>
            {paid ? 'PAID' : 'NOT CONFIRMED'}
          </span>
        </header>

        <dl className="receipt-details">
          <div><dt>M-Pesa receipt</dt><dd>{transaction.mpesaReceiptNumber || 'Not issued'}</dd></div>
          <div><dt>Payment date (Africa/Nairobi)</dt><dd>{formatNairobiDate(transactionTime)}</dd></div>
          <div><dt>Customer</dt><dd>{customerName || 'Customer'}</dd></div>
          <div><dt>Phone</dt><dd>{formatPhone(transaction.phoneNumber, maskedPhone)}</dd></div>
          <div><dt>Checkout reference</dt><dd>{transaction.checkoutRequestID || 'Unavailable'}</dd></div>
          {transaction.merchantRequestID && (
            <div><dt>Merchant reference</dt><dd>{transaction.merchantRequestID}</dd></div>
          )}
          {transaction.reconciliationSource === 'statement' && (
            <div><dt>Confirmation source</dt><dd>Reconciled against statement</dd></div>
          )}
        </dl>

        <div className="receipt-items-wrap">
          <table className="receipt-items">
            <thead>
              <tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Subtotal</th></tr>
            </thead>
            <tbody>
              {(transaction.items || []).map((item, index) => (
                <tr key={`${item.productId || item.name}-${index}`}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td>{formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</td>
                </tr>
              ))}
              {(!transaction.items || transaction.items.length === 0) && (
                <tr><td colSpan="4">Item details unavailable</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="receipt-total">
          <span>{paid ? 'Amount paid' : 'Checkout amount'}</span>
          <strong>{formatCurrency(transaction.amount)}</strong>
        </div>
        {!paid && (
          <p className="receipt-warning">
            This payment is not confirmed. Do not treat this page as proof of payment.
          </p>
        )}
        <footer className="receipt-footer">
          Keep the M-Pesa receipt number for payment enquiries.
        </footer>
      </section>
    </div>
  );
}
