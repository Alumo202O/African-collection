import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../apiConfig';

const API_URL = `${BACKEND_URL}/api`;
const cellStyle = {
  padding: '14px 16px',
  fontSize: '13px',
  borderBottom: '1px solid #E2E8F0',
  textAlign: 'left',
};

const adminNavStyle = {
  padding: '7px 10px',
  color: '#64748B',
  background: '#FFFFFF',
  border: '1px solid #E8EDF3',
  borderRadius: '7px',
  fontSize: '11px',
  fontWeight: 700,
  textDecoration: 'none',
};

export default function AdminCustomers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyCustomer, setBusyCustomer] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  const fetchCustomers = useCallback(async () => {
    try {
      const token = localStorage.getItem('jwt_token');
      if (!token) throw new Error('Your session expired. Please sign in again.');

      const response = await fetch(`${API_URL}/admin/customers?limit=500`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('user_data');
        navigate('/login', { replace: true });
        return;
      }
      if (response.status === 403) {
        navigate('/unauthorized', { replace: true });
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to load customers.');
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
      setTotalCustomers(Number(data.totalCustomers ?? data.customers?.length ?? 0));
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const timer = window.setTimeout(fetchCustomers, 0);
    return () => window.clearTimeout(timer);
  }, [fetchCustomers]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter((customer) =>
      `${customer.name || ''} ${customer.email || ''} ${customer.phone || ''}`
        .toLowerCase()
        .includes(term),
    );
  }, [customers, search]);

  const toggleCustomerStatus = async (customer) => {
    const isActive = customer.isActive !== false;
    const action = isActive ? 'suspend' : 'reactivate';
    if (!window.confirm(`${action[0].toUpperCase()}${action.slice(1)} ${customer.name || customer.email}?`)) return;

    setBusyCustomer(customer._id);
    setError('');
    setNotice('');
    try {
      const token = localStorage.getItem('jwt_token');
      if (!token) throw new Error('Your session expired. Please sign in again.');
      const response = await fetch(`${API_URL}/admin/customers/${customer._id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: !isActive }),
      });
      if (response.status === 401) {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('user_data');
        navigate('/login', { replace: true });
        return;
      }
      if (response.status === 403) {
        navigate('/unauthorized', { replace: true });
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Could not ${action} customer.`);

      setCustomers((current) => current.map((item) =>
        item._id === customer._id ? data.customer : item,
      ));
      setNotice(`${customer.name || customer.email} was ${isActive ? 'suspended' : 'reactivated'}.`);
    } catch (requestError) {
      setError(requestError.message || 'Could not update customer status.');
    } finally {
      setBusyCustomer('');
    }
  };

  return (
    <main style={{
      minHeight: '100vh',
      padding: '30px clamp(16px, 4vw, 42px)',
      backgroundColor: '#F8FAFC',
      fontFamily: 'Inter, Arial, sans-serif',
      color: '#1E293B',
    }}>
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '25px',
      }}>
        <div>
          <p style={{ margin: '0 0 5px', color: '#A77B2D', fontSize: '10px', fontWeight: 800, letterSpacing: '1px' }}>ADMINISTRATION</p>
          <h1 style={{ margin: 0, fontSize: '28px', color: '#101C2C' }}>Customer Management</h1>
          <p style={{ color: '#64748B', margin: '7px 0 0' }}>View customer accounts and manage access.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setError('');
            fetchCustomers();
          }}
          disabled={loading}
          style={{
            padding: '11px 18px',
            backgroundColor: '#A77B2D',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'wait' : 'pointer',
            fontWeight: '600',
          }}
        >
          {loading ? 'Refreshing...' : 'Refresh Customers'}
        </button>
      </header>
      <nav aria-label="Admin pages" style={{ display: 'flex', gap: '8px', margin: '-8px 0 18px' }}>
        <Link to="/admin/dashboard" style={adminNavStyle}>Dashboard</Link>
        <Link to="/admin/products" style={adminNavStyle}>Products</Link>
        <Link to="/admin/customers" aria-current="page" style={{ ...adminNavStyle, color: '#101C2C', background: '#F5E6C5' }}>Customers</Link>
      </nav>

      {error && <p role="alert" style={messageStyle('error')}>{error}</p>}
      {notice && <p role="status" style={messageStyle('success')}>{notice}</p>}

      <section style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '18px',
        backgroundColor: '#FFFFFF',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        marginBottom: '20px',
      }}>
        <div style={{ minWidth: '180px' }}>
          <p style={{ color: '#64748B', margin: '0 0 5px', fontSize: '12px' }}>Total Registered Customers</p>
          <strong style={{ fontSize: '28px', color: '#A77B2D' }}>{totalCustomers.toLocaleString()}</strong>
        </div>
        <label style={{ flex: '1 1 270px' }}>
          <input
            type="search"
            aria-label="Search customers"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              fontSize: '13px',
              boxSizing: 'border-box',
            }}
          />
        </label>
      </section>

      <section style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        overflowX: 'auto',
      }}>
        {loading ? (
          <p style={{ padding: '25px', color: '#64748B' }}>Loading customers...</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
            <thead>
              <tr style={{ backgroundColor: '#F1F5F9', textAlign: 'left' }}>
                <th style={cellStyle}>Customer</th>
                <th style={cellStyle}>Email Address</th>
                <th style={cellStyle}>Phone</th>
                <th style={cellStyle}>Joined</th>
                <th style={cellStyle}>Account</th>
                <th style={cellStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr><td colSpan="6" style={{ ...cellStyle, textAlign: 'center', color: '#64748B' }}>No customers found.</td></tr>
              ) : filteredCustomers.map((customer) => {
                const isActive = customer.isActive !== false;
                return (
                  <tr key={customer._id}>
                    <td style={{ ...cellStyle, fontWeight: 600 }}>{customer.name || 'Not provided'}</td>
                    <td style={cellStyle}>{customer.email || 'Not provided'}</td>
                    <td style={cellStyle}>{customer.phone || '—'}</td>
                    <td style={cellStyle}>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : '—'}</td>
                    <td style={cellStyle}>
                      <span style={{
                        backgroundColor: isActive ? '#DCFCE7' : '#FEE2E2',
                        color: isActive ? '#166534' : '#991B1B',
                        padding: '5px 9px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}>
                        {isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td style={cellStyle}>
                      <button
                        type="button"
                        onClick={() => toggleCustomerStatus(customer)}
                        disabled={busyCustomer === customer._id}
                        style={{
                          padding: '7px 10px',
                          color: isActive ? '#991B1B' : '#166534',
                          background: isActive ? '#FEF2F2' : '#DCFCE7',
                          border: 0,
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: busyCustomer === customer._id ? 'wait' : 'pointer',
                        }}
                      >
                        {busyCustomer === customer._id ? 'Saving...' : isActive ? 'Suspend' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

function messageStyle(tone) {
  return {
    margin: '0 0 14px',
    padding: '12px 14px',
    color: tone === 'error' ? '#991B1B' : '#166534',
    background: tone === 'error' ? '#FEF2F2' : '#DCFCE7',
    borderRadius: '8px',
    fontSize: '13px',
  };
}
