import { useCallback, useEffect, useRef, useState } from 'react';
import { IconX } from '../../icons/Icons';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const TOKEN_KEY = 'jwt_token';
const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=120&q=70';

function getId(product) {
  return product._id || product.id;
}

function getName(product) {
  return product.title || product.name || 'African Collection item';
}

export default function PaymentModal({ items, onClose, onPaid, initialPhone = '', addresses = [] }) {
  const [phone, setPhone] = useState(initialPhone);
  const [selectedAddressId, setSelectedAddressId] = useState(
    () => addresses.find((address) => address.isDefault)?.id || addresses[0]?.id || '',
  );
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [checkoutRequestId, setCheckoutRequestId] = useState('');
  const [serverTotal, setServerTotal] = useState(null);
  const [payment, setPayment] = useState(null);
  const pollCount = useRef(0);
  const reportedPayment = useRef(false);
  const total = items.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0);

  const updatePaymentStatus = useCallback(async () => {
    if (!checkoutRequestId) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setMessage('Your session expired. Sign in again to check the payment.');
      setStatus('failed');
      return;
    }

    try {
      const response = await fetch(
        `${BACKEND_URL}/api/mpesa/status/${encodeURIComponent(checkoutRequestId)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not check payment status.');

      const transaction = data.transaction;
      const confirmed = transaction.status === 'successful'
        && Number(transaction.resultCode) === 0
        && Boolean(transaction.mpesaReceiptNumber)
        && Boolean(transaction.transactionDate);
      if (confirmed) {
        setPayment(transaction);
        setMessage(`Payment received — receipt ${transaction.mpesaReceiptNumber}`);
        setStatus('successful');
        if (!reportedPayment.current) {
          reportedPayment.current = true;
          onPaid(transaction);
        }
      } else if (transaction.status === 'successful' || transaction.status === 'review') {
        setMessage('Payment details need manual review. Please contact support before trying again.');
        setStatus('review');
      } else if (transaction.status === 'failed') {
        setMessage(transaction.resultDesc || 'M-Pesa did not complete this payment.');
        setStatus('failed');
      } else {
        setMessage('Waiting for you to approve the M-Pesa prompt on your phone.');
      }
    } catch (error) {
      setMessage(error.message || 'Could not check payment status.');
    }
  }, [checkoutRequestId, onPaid]);

  useEffect(() => {
    if (status !== 'pending' || !checkoutRequestId) return undefined;
    let timer;
    let cancelled = false;
    const poll = async () => {
      if (cancelled) return;
      if (pollCount.current >= 36) {
        setMessage('Still waiting for confirmation. You can check again or close this window and view your payment history later.');
        return;
      }
      pollCount.current += 1;
      await updatePaymentStatus();
      if (!cancelled && pollCount.current < 36 && status === 'pending') {
        timer = setTimeout(poll, 5000);
      }
    };
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [checkoutRequestId, status, updatePaymentStatus]);

  const startPayment = async (event) => {
    event.preventDefault();
    if (status === 'submitting') return;
    setStatus('submitting');
    setMessage('');
    setServerTotal(null);
    reportedPayment.current = false;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setMessage('Please sign in again before paying.');
      setStatus('failed');
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/mpesa/stkpush`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone,
          ...(selectedAddressId ? { addressId: selectedAddressId } : {}),
          items: items.map((item) => ({
            productId: getId(item),
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not start M-Pesa payment.');
      setServerTotal(data.amount);
      setCheckoutRequestId(data.checkoutRequestID);
      pollCount.current = 0;
      setMessage(data.message || 'Payment prompt sent. Approve it on your phone.');
      setStatus('pending');
    } catch (error) {
      setMessage(error.message || 'Could not start M-Pesa payment.');
      setStatus('failed');
    }
  };

  return (
    <div className="payment-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && status !== 'submitting') onClose();
    }}>
      <section className="payment-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-title">
        <button
          className="payment-close"
          type="button"
          aria-label="Close payment"
          onClick={onClose}
          disabled={status === 'submitting'}
        >
          <IconX size={19} />
        </button>
        <span className="payment-mark">M-PESA</span>
        {status === 'successful' && (
          <div className="payment-confirmation-check" role="img" aria-label="Payment confirmed">
            ✓
          </div>
        )}
        <h2 id="payment-title">
          {status === 'successful' ? 'Payment complete' : status === 'review' ? 'Payment under review' : 'Pay with M-Pesa'}
        </h2>
        <p className="payment-subtitle">Review your items and enter the phone number for the payment prompt.</p>

        <ul className="payment-item-list">
          {items.map((item) => {
            const image = Array.isArray(item.images) ? item.images[0] : item.images;
            return (
              <li key={getId(item)}>
                <img src={image || DEFAULT_PRODUCT_IMAGE} alt="" />
                <span>{getName(item)} × {item.quantity}</span>
                <strong>KSh {(Number(item.price || 0) * item.quantity).toLocaleString('en-KE')}</strong>
              </li>
            );
          })}
        </ul>
        <div className="payment-total"><span>Total</span><strong>KSh {Number(serverTotal ?? total).toLocaleString('en-KE')}</strong></div>

        {status !== 'successful' && status !== 'review' && (
          <form onSubmit={startPayment} className="payment-form">
              {addresses.length > 0 && (
                <>
                  <label htmlFor="checkout-address">Delivery address (optional)</label>
                  <select
                    id="checkout-address"
                    value={selectedAddressId}
                    onChange={(event) => setSelectedAddressId(event.target.value)}
                    disabled={status === 'submitting' || status === 'pending'}
                  >
                    <option value="">No delivery address</option>
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {address.fullName} — {address.addressLine}, {address.city}
                      </option>
                    ))}
                  </select>
                </>
              )}
            <label htmlFor="mpesa-phone">M-Pesa phone number</label>
            <input
              id="mpesa-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="0712 345 678"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
              disabled={status === 'submitting' || status === 'pending'}
            />
            <button type="submit" disabled={status === 'submitting' || status === 'pending'}>
              {status === 'submitting' ? 'Connecting to M-Pesa...' : status === 'pending' ? 'Waiting for approval...' : 'Send payment prompt'}
            </button>
          </form>
        )}

        {message && <p className={`payment-message payment-${status}`} role={status === 'failed' ? 'alert' : 'status'}>{message}</p>}
        {status === 'pending' && (
          <button type="button" className="payment-check-button" onClick={updatePaymentStatus}>Check payment status</button>
        )}
        {status === 'review' && (
          <p className="payment-review-note">Your payment has not been added to confirmed income while it is being checked.</p>
        )}
        {status === 'successful' && payment?.mpesaReceiptNumber && (
          <p className="payment-receipt">M-Pesa receipt: <strong>{payment.mpesaReceiptNumber}</strong></p>
        )}
        <p className="payment-sandbox-note">M-Pesa prompts are sent by the configured Safaricom environment.</p>
      </section>
    </div>
  );
}
