// src/Auth/OAuthCallback.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../apiConfig';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';
const googleTokenExchanges = new Map();

function exchangeGoogleCode(code) {
  const existingExchange = googleTokenExchanges.get(code);
  if (existingExchange) return existingExchange;

  const exchange = fetch(`${BACKEND_URL}/api/auth/google-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.token || !data?.user) {
      throw new Error(data.message || 'Google sign-in could not be verified.');
    }
    return data;
  });

  googleTokenExchanges.set(code, exchange);
  return exchange;
}

export default function OAuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [code] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('code'));

  useEffect(() => {
    let cancelled = false;

    const finish = async () => {
      try {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
        if (!code) throw new Error('Google sign-in code is missing or expired.');

        const data = await exchangeGoogleCode(code);
        if (cancelled) return;

        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));

        const role = data.user.role;
        if (role === 'admin')       navigate('/admin/dashboard',    { replace: true });
        else if (role === 'vendor') navigate('/vendor/dashboard',   { replace: true });
        else                        navigate('/customer/dashboard', { replace: true });
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Sign-in failed.');
          setTimeout(() => navigate('/login?error=google', { replace: true }), 1800);
        }
      }
    };

    finish();
    return () => { cancelled = true; };
  }, [code, navigate]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
      <div style={{ textAlign: 'center', padding: '20px' }}>
        {error ? (
          <>
            <div style={{ color: '#B91C1C', fontWeight: '600', marginBottom: '12px' }}>{error}</div>
            <div style={{ color: '#6B7280', fontSize: '14px' }}>Redirecting to login…</div>
          </>
        ) : (
          <>
            <div style={{ width: '42px', height: '42px', border: '3px solid #FCD9A0', borderTopColor: '#B45309', borderRadius: '50%', margin: '0 auto 16px auto', animation: 'ac-spin 0.8s linear infinite' }} />
            <style>{`@keyframes ac-spin { to { transform: rotate(360deg); } }`}</style>
            <div style={{ color: '#6B7280', fontSize: '15px' }}>Completing sign-in…</div>
          </>
        )}
      </div>
    </div>
  );
}