import { useCallback, useEffect, useMemo, useState } from 'react';
import PaymentReceipt from '../../components/PaymentReceipt';
import './AdminFinance.css';

const API_URL = `${import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'}/api`;
const PAGE_SIZE = 10;

const localDateTimeValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

const formatCurrency = (value) => `KSh ${Number(value || 0).toLocaleString('en-KE')}`;

const formatDate = (value) => {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

const request = async (path, options = {}) => {
  const token = localStorage.getItem('jwt_token');
  if (!token) throw new Error('Your session expired. Please sign in again.');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  let data = {};
  try {
    data = await response.json();
  } catch {
    // Keep the HTTP error visible when the server does not return JSON.
  }
  if (!response.ok) throw new Error(data.message || 'The finance request failed.');
  return data;
};

const emptyMovement = () => ({
  type: 'company_withdrawal',
  beneficiaryId: '',
  beneficiaryName: '',
  amount: '',
  method: 'mpesa',
  externalReference: '',
  transactionId: '',
  paidAt: localDateTimeValue(new Date()),
  notes: '',
});

export default function AdminFinance({ onUpdated }) {
  const [finance, setFinance] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [payments, setPayments] = useState([]);
  const [confirmedPayments, setConfirmedPayments] = useState([]);
  const [paymentPagination, setPaymentPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentQuery, setPaymentQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [movements, setMovements] = useState([]);
  const [movementPagination, setMovementPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [movementPage, setMovementPage] = useState(1);
  const [form, setForm] = useState(emptyMovement);
  const [reconciliation, setReconciliation] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingMovement, setSavingMovement] = useState(false);
  const [savingReconciliation, setSavingReconciliation] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadFinance = useCallback(async () => {
    try {
      const [summary, vendorData] = await Promise.all([
        request('/admin/finance'),
        request('/admin/finance/vendors'),
      ]);
      setFinance(summary);
      setVendors(Array.isArray(vendorData.vendors) ? vendorData.vendors : []);
    } catch (loadError) {
      setError(loadError.message || 'Could not load finance summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(paymentQuery.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [paymentQuery]);

  useEffect(() => {
    let cancelled = false;
    const loadPayments = async () => {
      try {
        const params = new URLSearchParams({
          page: String(paymentPage),
          limit: String(PAGE_SIZE),
          status: paymentStatus,
          q: debouncedQuery,
        });
        const data = await request(`/admin/payments?${params}`);
        if (!cancelled) {
          setPayments(Array.isArray(data.transactions) ? data.transactions : []);
          setPaymentPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Could not load payment records.');
      }
    };
    loadPayments();
    return () => { cancelled = true; };
  }, [debouncedQuery, paymentPage, paymentStatus, refreshKey]);

  useEffect(() => {
    let cancelled = false;
    const loadMovements = async () => {
      try {
        const data = await request(`/admin/finance/movements?page=${movementPage}&limit=${PAGE_SIZE}`);
        if (!cancelled) {
          setMovements(Array.isArray(data.movements) ? data.movements : []);
          setMovementPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Could not load transfer records.');
      }
    };
    loadMovements();
    return () => { cancelled = true; };
  }, [movementPage, refreshKey]);

  useEffect(() => {
    let cancelled = false;
    const loadConfirmedPayments = async () => {
      try {
        const data = await request('/admin/payments?page=1&limit=50&status=successful');
        if (!cancelled) {
          setConfirmedPayments((Array.isArray(data.transactions) ? data.transactions : []).filter((payment) => (
            payment.status === 'successful'
            && Number(payment.resultCode) === 0
            && Boolean(payment.mpesaReceiptNumber)
            && Boolean(payment.transactionDate)
          )));
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Could not load confirmed payments.');
      }
    };
    loadConfirmedPayments();
    return () => { cancelled = true; };
  }, [refreshKey]);

  useEffect(() => {
    const timer = window.setTimeout(loadFinance, 0);
    return () => window.clearTimeout(timer);
  }, [loadFinance, refreshKey]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setRefreshKey((key) => key + 1);
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedVendor = useMemo(
    () => vendors.find((vendor) => vendor._id === form.beneficiaryId),
    [form.beneficiaryId, vendors],
  );
  const selectedRefundPayment = useMemo(
    () => confirmedPayments.find((payment) => payment._id === form.transactionId),
    [confirmedPayments, form.transactionId],
  );
  const movementTotals = finance?.movements || {};

  const refreshFinance = () => {
    setError('');
    setRefreshKey((key) => key + 1);
    onUpdated?.();
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveMovement = async (event) => {
    event.preventDefault();
    if (savingMovement) return;
    setSavingMovement(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        paidAt: new Date(form.paidAt).toISOString(),
        ...(form.type === 'vendor_payout' && selectedVendor
          ? { beneficiaryName: selectedVendor.storeName || selectedVendor.name || selectedVendor.email }
          : {}),
      };
      await request('/admin/finance/movements', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setForm(emptyMovement());
      setNotice('Transfer recorded. The finance summary is updating.');
      refreshFinance();
    } catch (saveError) {
      setError(saveError.message || 'Could not record this transfer.');
    } finally {
      setSavingMovement(false);
    }
  };

  const beginReconciliation = (transaction) => {
    setReconciliation({
      transaction,
      receiptNumber: transaction.mpesaReceiptNumber || '',
      amount: String(transaction.amount || ''),
      phoneNumber: transaction.phoneNumber || '',
      transactionDate: localDateTimeValue(transaction.transactionDate),
      statementReference: '',
    });
    setError('');
    setNotice('');
  };

  const saveReconciliation = async (event) => {
    event.preventDefault();
    if (!reconciliation || savingReconciliation) return;
    if (!window.confirm('Confirm that these details match the actual M-Pesa statement. This will mark the payment as successful and include it in gross collections.')) {
      return;
    }
    setSavingReconciliation(true);
    setError('');
    setNotice('');
    try {
      const { transaction, ...fields } = reconciliation;
      await request(`/admin/payments/${encodeURIComponent(transaction.checkoutRequestID)}/reconcile`, {
        method: 'POST',
        body: JSON.stringify({
          ...fields,
          amount: Number(fields.amount),
          transactionDate: new Date(fields.transactionDate).toISOString(),
        }),
      });
      setReconciliation(null);
      setNotice('Payment reconciled against the supplied statement reference.');
      refreshFinance();
    } catch (saveError) {
      setError(saveError.message || 'Could not reconcile this payment.');
    } finally {
      setSavingReconciliation(false);
    }
  };

  return (
    <section className="admin-finance" id="finance" aria-labelledby="finance-title">
      <div className="finance-heading">
        <div>
          <p className="finance-eyebrow">Collections and cash movements</p>
          <h2 id="finance-title">Finance &amp; M-Pesa receipts</h2>
          <p>Only payments confirmed by Safaricom or reconciled against a statement count as collected.</p>
        </div>
        <button type="button" className="finance-refresh" onClick={refreshFinance} disabled={loading}>
          Refresh finance
        </button>
      </div>

      {error && <p className="finance-alert finance-alert-error" role="alert">{error}</p>}
      {notice && <p className="finance-alert finance-alert-success" role="status">{notice}</p>}

      <div className="finance-metrics">
        <article className="finance-metric">
          <span>Gross confirmed collections</span>
          <strong>{loading ? '—' : formatCurrency(finance?.grossCollections)}</strong>
          <small>{Number(finance?.confirmedReceiptCount || 0).toLocaleString()} confirmed receipts</small>
        </article>
        <article className="finance-metric">
          <span>Ledger balance estimate</span>
          <strong>{loading ? '—' : formatCurrency(finance?.ledgerBalanceEstimate)}</strong>
          <small>{finance?.balanceDescription || 'Ledger estimate only.'}</small>
        </article>
        <article className="finance-metric finance-metric-unconfigured">
          <span>Platform earnings</span>
          <strong>Not configured</strong>
          <small>Define the platform/vendor commission before calculating earnings.</small>
        </article>
        <article className="finance-metric">
          <span>Unconfirmed / review</span>
          <strong>{Number(finance?.pendingPayments || 0) + Number(finance?.reviewPayments || 0)}</strong>
          <small>{Number(finance?.reviewPayments || 0)} require manual review</small>
        </article>
      </div>

      <p className="finance-disclaimer">
        This ledger does not initiate a withdrawal or read the live M-Pesa wallet balance.
        Record company transfers, vendor payouts, or refunds here only after the external transfer is completed.
        Vendor payable amounts remain unconfigured until a commission/split rule is set.
      </p>

      <div className="finance-columns">
        <article className="finance-card">
          <div className="finance-card-heading">
            <div>
              <h3>Record completed transfer</h3>
              <p>Make the transfer in M-Pesa/banking first, then record its reference here.</p>
            </div>
          </div>
          <form className="finance-form" onSubmit={saveMovement}>
            <label>
              Movement type
              <select value={form.type} onChange={(event) => {
                const type = event.target.value;
                setForm({ ...emptyMovement(), type });
              }}>
                <option value="company_withdrawal">Company withdrawal</option>
                <option value="vendor_payout">Vendor payout</option>
                <option value="refund">Customer refund</option>
              </select>
            </label>

            {form.type === 'vendor_payout' ? (
              <label>
                Vendor
                <select
                  required
                  value={form.beneficiaryId}
                  onChange={(event) => updateForm('beneficiaryId', event.target.value)}
                >
                  <option value="">Choose a vendor</option>
                  {vendors.map((vendor) => (
                    <option key={vendor._id} value={vendor._id}>
                      {vendor.storeName || vendor.name || vendor.email}
                    </option>
                  ))}
                </select>
              </label>
            ) : form.type === 'refund' ? (
              <>
                <label>
                  Confirmed payment
                  <select
                    required
                    value={form.transactionId}
                    onChange={(event) => {
                      const transactionId = event.target.value;
                      const payment = confirmedPayments.find((item) => item._id === transactionId);
                      setForm((current) => ({
                        ...current,
                        transactionId,
                        beneficiaryName: payment?.userId?.name || payment?.userId?.email || '',
                      }));
                    }}
                  >
                    <option value="">Choose a confirmed payment</option>
                    {confirmedPayments.map((payment) => (
                      <option key={payment._id} value={payment._id}>
                        {payment.mpesaReceiptNumber} — {formatCurrency(payment.amount)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Customer
                  <input value={form.beneficiaryName} readOnly required />
                </label>
              </>
            ) : (
              <label>
                Beneficiary
                <input
                  value={form.beneficiaryName}
                  onChange={(event) => updateForm('beneficiaryName', event.target.value)}
                  maxLength="120"
                  required
                />
              </label>
            )}

            <div className="finance-form-row">
              <label>
                Amount (KSh)
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.amount}
                  onChange={(event) => updateForm('amount', event.target.value)}
                  required
                />
              </label>
              <label>
                Transfer method
                <select value={form.method} onChange={(event) => updateForm('method', event.target.value)}>
                  <option value="mpesa">M-Pesa</option>
                  <option value="bank">Bank</option>
                  <option value="other">Other</option>
                </select>
              </label>
            </div>

            {form.type === 'refund' && selectedRefundPayment && (
              <small className="finance-form-hint">
                Refunds recorded against this payment cannot exceed {formatCurrency(selectedRefundPayment.amount)}.
              </small>
            )}

            <label>
              External M-Pesa / bank reference
              <input
                value={form.externalReference}
                onChange={(event) => updateForm('externalReference', event.target.value)}
                maxLength="100"
                required
              />
            </label>
            <label>
              Transfer date and time
              <input
                type="datetime-local"
                value={form.paidAt}
                onChange={(event) => updateForm('paidAt', event.target.value)}
                required
              />
            </label>
            <label>
              Notes
              <textarea
                value={form.notes}
                onChange={(event) => updateForm('notes', event.target.value)}
                maxLength="500"
                rows="2"
              />
            </label>
            <button type="submit" className="finance-submit" disabled={savingMovement}>
              {savingMovement ? 'Recording...' : 'Record completed transfer'}
            </button>
          </form>
        </article>

        <article className="finance-card finance-movement-card">
          <div className="finance-card-heading">
            <div>
              <h3>Recorded money out</h3>
              <p>Completed transfers entered by an administrator.</p>
            </div>
          </div>
          <div className="finance-outflow-totals">
            <span>Company withdrawals <strong>{formatCurrency(movementTotals.company_withdrawal?.total)}</strong></span>
            <span>Vendor payouts <strong>{formatCurrency(movementTotals.vendor_payout?.total)}</strong></span>
            <span>Refunds <strong>{formatCurrency(movementTotals.refund?.total)}</strong></span>
          </div>
          <div className="finance-table-wrap">
            <table className="finance-table">
              <thead><tr><th>Date</th><th>Type / beneficiary</th><th>Amount</th><th>Reference</th></tr></thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement._id}>
                    <td>{formatDate(movement.paidAt)}</td>
                    <td>
                      <strong>{movement.type.replaceAll('_', ' ')}</strong>
                      <small>{movement.beneficiaryId?.storeName || movement.beneficiaryName}</small>
                    </td>
                    <td>{formatCurrency(movement.amount)}</td>
                    <td>{movement.externalReference}</td>
                  </tr>
                ))}
                {!movements.length && <tr><td colSpan="4">No completed transfers recorded.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="finance-pagination">
            <span>{movementPagination.total} transfer records</span>
            <div>
              <button type="button" onClick={() => setMovementPage((page) => Math.max(1, page - 1))} disabled={movementPage <= 1}>Previous</button>
              <span>{movementPage} / {movementPagination.totalPages || 1}</span>
              <button type="button" onClick={() => setMovementPage((page) => Math.min(movementPagination.totalPages || 1, page + 1))} disabled={movementPage >= (movementPagination.totalPages || 1)}>Next</button>
            </div>
          </div>
        </article>
      </div>

      <article className="finance-card finance-payment-ledger">
        <div className="finance-card-heading finance-ledger-heading">
          <div>
            <h3>M-Pesa payment and receipt ledger</h3>
            <p>Use statement evidence to reconcile old pending payments; do not reconcile unverified payments.</p>
          </div>
          <div className="finance-filters">
            <input
              type="search"
              value={paymentQuery}
              onChange={(event) => {
                setPaymentQuery(event.target.value);
                setPaymentPage(1);
              }}
              placeholder="Search reference, receipt, phone, customer"
              aria-label="Search payments"
            />
            <select
              value={paymentStatus}
              onChange={(event) => {
                setPaymentStatus(event.target.value);
                setPaymentPage(1);
              }}
              aria-label="Filter payments by status"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="successful">Successful</option>
              <option value="review">Needs review</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
        <div className="finance-table-wrap">
          <table className="finance-table finance-receipts-table">
            <thead>
              <tr><th>Payment time</th><th>Customer / phone</th><th>M-Pesa receipt</th><th>Reference</th><th>Amount</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const customerName = payment.userId?.name || payment.userId?.email || 'Customer';
                const needsReconciliation = ['pending', 'review', 'failed'].includes(payment.status)
                  || (payment.status === 'successful' && (
                    Number(payment.resultCode) !== 0
                    || !payment.mpesaReceiptNumber
                    || !payment.transactionDate
                  ));
                return (
                  <tr key={payment._id}>
                    <td>{formatDate(payment.transactionDate || payment.createdAt)}</td>
                    <td>
                      <strong>{customerName}</strong>
                      <small>{payment.phoneNumber ? `${payment.phoneNumber.slice(0, 4)}••••${payment.phoneNumber.slice(-3)}` : 'Phone unavailable'}</small>
                    </td>
                    <td>{payment.mpesaReceiptNumber || '—'}</td>
                    <td className="finance-reference">{payment.checkoutRequestID}</td>
                    <td>{formatCurrency(payment.amount)}</td>
                    <td><span className={`finance-status finance-status-${payment.status}`}>{payment.status}</span></td>
                    <td className="finance-row-actions">
                      {payment.status === 'successful'
                        && Number(payment.resultCode) === 0
                        && payment.mpesaReceiptNumber
                        && payment.transactionDate
                        && (
                        <button type="button" onClick={() => setSelectedReceipt(payment)}>Receipt</button>
                      )}
                      {needsReconciliation && (
                        <button type="button" onClick={() => beginReconciliation(payment)}>Reconcile</button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!payments.length && (
                <tr><td colSpan="7">No payments match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="finance-pagination">
          <span>{paymentPagination.total} payment records</span>
          <div>
            <button type="button" onClick={() => setPaymentPage((page) => Math.max(1, page - 1))} disabled={paymentPage <= 1}>Previous</button>
            <span>{paymentPage} / {paymentPagination.totalPages || 1}</span>
            <button type="button" onClick={() => setPaymentPage((page) => Math.min(paymentPagination.totalPages || 1, page + 1))} disabled={paymentPage >= (paymentPagination.totalPages || 1)}>Next</button>
          </div>
        </div>
      </article>

      {reconciliation && (
        <div className="finance-dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !savingReconciliation) setReconciliation(null);
        }}>
          <form className="finance-dialog" onSubmit={saveReconciliation} aria-labelledby="reconcile-title">
            <h3 id="reconcile-title">Reconcile against M-Pesa statement</h3>
            <p>Only continue after confirming the payment in the actual Safaricom statement.</p>
            <label>
              M-Pesa receipt number
              <input
                value={reconciliation.receiptNumber}
                onChange={(event) => setReconciliation((current) => ({ ...current, receiptNumber: event.target.value }))}
                required
                maxLength="40"
              />
            </label>
            <label>
              Amount (KSh)
              <input
                type="number"
                value={reconciliation.amount}
                onChange={(event) => setReconciliation((current) => ({ ...current, amount: event.target.value }))}
                required
                min="1"
              />
            </label>
            <label>
              Payer phone
              <input
                value={reconciliation.phoneNumber}
                onChange={(event) => setReconciliation((current) => ({ ...current, phoneNumber: event.target.value }))}
                required
              />
            </label>
            <label>
              Actual payment date and time
              <input
                type="datetime-local"
                value={reconciliation.transactionDate}
                onChange={(event) => setReconciliation((current) => ({ ...current, transactionDate: event.target.value }))}
                required
              />
            </label>
            <label>
              Statement row/reference
              <input
                value={reconciliation.statementReference}
                onChange={(event) => setReconciliation((current) => ({ ...current, statementReference: event.target.value }))}
                required
                maxLength="100"
              />
            </label>
            <div className="finance-dialog-actions">
              <button type="button" onClick={() => setReconciliation(null)} disabled={savingReconciliation}>Cancel</button>
              <button type="submit" disabled={savingReconciliation}>
                {savingReconciliation ? 'Saving...' : 'Confirm statement match'}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedReceipt && (
        <PaymentReceipt
          transaction={selectedReceipt}
          customerName={selectedReceipt.userId?.name || selectedReceipt.userId?.email || 'Customer'}
          maskedPhone
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </section>
  );
}
