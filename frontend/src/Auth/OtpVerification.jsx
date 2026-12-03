import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const PENDING_EMAIL_KEY = 'pending_otp_email';
const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';

export default function OtpVerification() {
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const inputRef = useRef(null);

  const email = location.state?.email || sessionStorage.getItem(PENDING_EMAIL_KEY) || null;

  useEffect(() => {
    if (!email) {
      navigate('/login', { replace: true });
      return;
    }
    sessionStorage.setItem(PENDING_EMAIL_KEY, email);
    inputRef.current?.focus();
  }, [email, navigate]);

  /** THE ONLY PLACE THAT DECIDES WHERE THE USER LANDS AFTER OTP */
  const redirectByRole = (role) => {
    if (role === 'admin')        navigate('/admin/dashboard',    { replace: true });
    else if (role === 'vendor')  navigate('/vendor/dashboard',   { replace: true });
    else                         navigate('/customer/dashboard', { replace: true });
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (isLoading || otp.length !== 6) return;
    setIsLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, otp }),
      });

      let data = {};
      try { data = await response.json(); } catch { /* non-JSON */ }

      if (response.ok && data.token && data.user) {
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        sessionStorage.removeItem(PENDING_EMAIL_KEY);

        redirectByRole(data.user.role);
        return;
      }

      alert(`Verification failed: ${data.error || data.message || 'Invalid code'}`);
      setOtp('');
      inputRef.current?.focus();
    } catch {
      alert('Could not connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!email) return null;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', padding: '20px' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '24px', padding: '40px', width: '100%', maxWidth: '440px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)', border: '1px solid #F3F4F6', textAlign: 'center', boxSizing: 'border-box' }}>

        <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto', color: '#FEF3C7', fontSize: '24px' }}>
          🔐
        </div>

        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#111827', margin: '0 0 8px 0' }}>Enter 2FA Code</h2>
        <p style={{ fontSize: '15px', color: '#6B7280', margin: '0 0 28px 0' }}>
          We sent a 6-digit code to <br /><strong>{email}</strong>
        </p>

        <form onSubmit={handleVerifyOTP} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            maxLength="6"
            required
            disabled={isLoading}
            style={{ width: '100%', height: '46px', textAlign: 'center', letterSpacing: '4px', borderRadius: '10px', border: '1px solid #D1D5DB', fontSize: '18px', outline: 'none', boxSizing: 'border-box' }}
          />
          <button
            type="submit"
            disabled={isLoading || otp.length !== 6}
            style={{ width: '100%', height: '48px', background: isLoading || otp.length !== 6 ? '#FCD9A0' : 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)', color: '#FFFFFF', fontSize: '16px', fontWeight: '600', border: 'none', borderRadius: '10px', cursor: isLoading || otp.length !== 6 ? 'not-allowed' : 'pointer' }}
          >
            {isLoading ? 'Verifying...' : 'Verify Code'}
          </button>
        </form>

        <p style={{ marginTop: '24px', marginBottom: '0', fontSize: '14px', color: '#6B7280' }}>
          Didn't receive it or want to use a different account?{' '}
          <Link to="/login" style={{ color: '#B45309', fontWeight: '600', textDecoration: 'none' }}>Back to Login</Link>
        </p>
      </div>
    </div>
  );
}