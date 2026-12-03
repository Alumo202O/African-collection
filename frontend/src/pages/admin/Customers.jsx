
import React, { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('jwt_token');

      if (!token) {
        throw new Error('Please log in again. Authentication token not found.');
      }

      const response = await fetch(`${API_URL}/admin/customers`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Unable to load customers.'
        );
      }

      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filteredCustomers = customers.filter((customer) => {
    const name = customer.name || '';
    const email = customer.email || '';

    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      email.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div style={{
      minHeight: '100vh',
      padding: '30px',
      backgroundColor: '#F8FAFC',
      fontFamily: 'Arial, sans-serif',
      color: '#1E293B'
    }}>

      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '25px'
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '28px' }}>
            Customer Management
          </h1>
          <p style={{ color: '#64748B' }}>
            View and manage registered African Collection customers.
          </p>
        </div>

        <button
          onClick={fetchCustomers}
          style={{
            padding: '11px 18px',
            backgroundColor: '#B45309',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          Refresh Customers
        </button>
      </div>

      {/* Statistics */}
      <div style={{
        backgroundColor: '#FFFFFF',
        padding: '22px',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        marginBottom: '25px',
        maxWidth: '280px'
      }}>
        <p style={{ color: '#64748B', margin: '0 0 8px' }}>
          Total Registered Customers
        </p>
        <h2 style={{
          fontSize: '30px',
          color: '#B45309',
          margin: 0
        }}>
          {customers.length}
        </h2>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Search customers by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '450px',
            padding: '13px',
            border: '1px solid #CBD5E1',
            borderRadius: '8px',
            fontSize: '14px',
            boxSizing: 'border-box'
          }}
        />
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: '15px',
          backgroundColor: '#FEF2F2',
          color: '#B91C1C',
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          {error}
        </div>
      )}

      {/* Customer Table */}
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        overflowX: 'auto'
      }}>
        {loading ? (
          <p style={{ padding: '25px' }}>Loading customers...</p>
        ) : (
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: '650px'
          }}>
            <thead>
              <tr style={{
                backgroundColor: '#F1F5F9',
                textAlign: 'left'
              }}>
                <th style={cellStyle}>Customer Name</th>
                <th style={cellStyle}>Email Address</th>
                <th style={cellStyle}>Role</th>
                <th style={cellStyle}>Registration Date</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="4" style={cellStyle}>
                    No customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer._id} style={{
                    borderBottom: '1px solid #E2E8F0'
                  }}>
                    <td style={cellStyle}>
                      {customer.name || 'Not provided'}
                    </td>

                    <td style={cellStyle}>
                      {customer.email || 'Not provided'}
                    </td>

                    <td style={cellStyle}>
                      <span style={{
                        backgroundColor: '#FEF3C7',
                        color: '#92400E',
                        padding: '5px 10px',
                        borderRadius: '20px',
                        fontSize: '12px'
                      }}>
                        {customer.role || 'customer'}
                      </span>
                    </td>

                    <td style={cellStyle}>
                      {customer.createdAt
                        ? new Date(customer.createdAt).toLocaleDateString()
                        : 'Not available'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const cellStyle = {
  padding: '16px',
  fontSize: '14px',
  borderBottom: '1px solid #E2E8F0'
};
