import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const PENDING_EMAIL_KEY = 'pending_otp_email';

export default function Register() {
  const [role, setRole] = useState('customer'); // customer | vendor
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeCategory, setStoreCategory] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage('');

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    if (role === 'vendor' && !storeName.trim()) {
      setErrorMessage('Please provide your store name.');
      return;
    }

    setIsLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: normalizedEmail,
          password,
          name: name.trim(),
          role,
          storeName: role === 'vendor' ? storeName.trim() : undefined,
          storeCategory: role === 'vendor' ? storeCategory : undefined,
        }),
      });

      let data = {};
      try { data = await response.json(); } catch { /* non-JSON */ }

      if (response.ok && data.requiresOTP) {
        const otpEmail = data.email || normalizedEmail;
        sessionStorage.setItem(PENDING_EMAIL_KEY, otpEmail);
        navigate('/otp-verification', { replace: true, state: { email: otpEmail } });
        return;
      }

      setErrorMessage(data.message || data.error || 'Registration failed.');
    } catch {
      setErrorMessage('Could not connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputStyle = { width: '100%', height: '46px', paddingLeft: '14px', borderRadius: '10px', border: '1px solid #D1D5DB', fontSize: '15px', outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '6px' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', padding: '20px' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '24px', padding: '40px', width: '100%', maxWidth: '480px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)', border: '1px solid #F3F4F6', textAlign: 'center', boxSizing: 'border-box' }}>

        <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto', color: '#FEF3C7' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-6 9 6v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <path d="M9 21V12h6v9"/>
          </svg>
        </div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>Join African Collection</h2>
        <p style={{ fontSize: '15px', color: '#6B7280', margin: '0 0 24px 0' }}>Shop the finest African fashion or open your store.</p>

        {/* Role selector */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
          {[
            { id: 'customer', label: 'Shop as Customer' },
            { id: 'vendor', label: 'Sell as Vendor' },
          ].map((r) => (
            <button key={r.id} type="button" onClick={() => setRole(r.id)}
              style={{ flex: 1, padding: '14px 10px', borderRadius: '12px', border: role === r.id ? '2px solid #B45309' : '1px solid #E5E7EB', backgroundColor: role === r.id ? '#FEF3C7' : '#FFFFFF', color: role === r.id ? '#7C2D12' : '#374151', fontWeight: '600', fontSize: '14px', cursor: 'pointer', transition: 'all 0.15s ease' }}>
              {r.label}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div role="alert" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', borderRadius: '10px', padding: '12px 14px', fontSize: '14px', marginBottom: '20px', textAlign: 'left' }}>
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ textAlign: 'left' }}>
            <label htmlFor="reg-name" style={labelStyle}>Full Name</label>
            <input id="reg-name" type="text" autoComplete="name" placeholder="Amina Yusuf" value={name} onChange={(e) => setName(e.target.value)} required disabled={isLoading} style={inputStyle} />
          </div>

          <div style={{ textAlign: 'left' }}>
            <label htmlFor="reg-email" style={labelStyle}>Email Address</label>
            <input id="reg-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={isLoading} style={inputStyle} />
          </div>

          {role === 'vendor' && (
            <>
              <div style={{ textAlign: 'left' }}>
                <label htmlFor="reg-store" style={labelStyle}>Store Name</label>
                <input id="reg-store" type="text" placeholder="Nairobi Threads" value={storeName} onChange={(e) => setStoreName(e.target.value)} required disabled={isLoading} style={inputStyle} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <label htmlFor="reg-category" style={labelStyle}>Store Category</label>
                <select id="reg-category" value={storeCategory} onChange={(e) => setStoreCategory(e.target.value)} required disabled={isLoading} style={{ ...inputStyle, paddingRight: '14px' }}>
                  <option value="">Select a category…</option>
                  <option value="clothing">Clothing</option>
                  <option value="shoes">Shoes</option>
                  <option value="accessories">Accessories</option>
                  <option value="watches">Watches</option>
                  <option value="electronics">Electronics</option>
                  <option value="handbags-wallets">Handbags and Wallets</option>
                  <option value="mixed">Mixed</option>
                </select>
                <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#6B7280' }}>
                  Vendor accounts require admin approval before you can list products.
                </p>
              </div>
            </>
          )}

          <div style={{ textAlign: 'left' }}>
            <label htmlFor="reg-pass" style={labelStyle}>Password</label>
            <div style={{ position: 'relative' }}>
              <input id="reg-pass" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isLoading} minLength={8}
                style={{ ...inputStyle, paddingRight: '42px' }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}>
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          <div style={{ textAlign: 'left' }}>
            <label htmlFor="reg-confirm" style={labelStyle}>Confirm Password</label>
            <input id="reg-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Re-enter password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={isLoading} minLength={8} style={inputStyle} />
          </div>

          <button type="submit" disabled={isLoading}
            style={{ width: '100%', height: '48px', background: isLoading ? '#FCD9A0' : 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', color: '#FFFFFF', fontSize: '16px', fontWeight: '600', border: 'none', borderRadius: '10px', cursor: isLoading ? 'not-allowed' : 'pointer', marginTop: '4px' }}>
            {isLoading ? 'Creating account...' : `Create ${role === 'vendor' ? 'Vendor' : 'Customer'} Account`}
          </button>
        </form>

        {/* Google signup (always creates a customer) */}
        <div style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0' }}>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E7EB' }}></div>
            <span style={{ padding: '0 10px', color: '#6B7280', fontSize: '14px' }}>Or</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E7EB' }}></div>
          </div>
          <a href={`${BACKEND_URL}/auth/google`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '48px', backgroundColor: '#FFFFFF', color: '#374151', border: '1px solid #D1D5DB', borderRadius: '10px', fontSize: '16px', fontWeight: '600', textDecoration: 'none', cursor: 'pointer' }}>
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" style={{ width: '20px', marginRight: '10px' }} />
            Continue with Google
          </a>
          <p style={{ marginTop: '10px', fontSize: '12px', color: '#6B7280' }}>
            Google sign-up creates a <strong>customer</strong> account. To sell, register a vendor account with email instead.
          </p>
        </div>

        <p style={{ marginTop: '24px', marginBottom: '0', fontSize: '14px', color: '#6B7280' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#B45309', fontWeight: '600', textDecoration: 'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}