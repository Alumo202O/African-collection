import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../apiConfig';

const cardStyle = {
  backgroundColor: '#FFFFFF',
  borderRadius: '24px',
  padding: '40px',
  width: '100%',
  maxWidth: '440px',
  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)',
  border: '1px solid #F3F4F6',
  textAlign: 'center',
  boxSizing: 'border-box',
};

const inputStyle = {
  width: '100%',
  height: '46px',
  padding: '0 14px',
  borderRadius: '10px',
  border: '1px solid #D1D5DB',
  fontSize: '15px',
  boxSizing: 'border-box',
};

const buttonStyle = {
  width: '100%',
  height: '48px',
  background: 'linear-gradient(135deg, #B45309 0%, #7C2D12 100%)',
  color: '#FFFFFF',
  fontSize: '16px',
  fontWeight: '600',
  border: 'none',
  borderRadius: '10px',
  cursor: 'pointer',
};

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('request');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const navigate = useNavigate();

  const requestCode = async (event) => {
    event.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not request a reset code.');

      setStep('reset');
      setStatusMessage(data.message || 'If an account exists for that email, a reset code has been sent.');
    } catch (error) {
      setErrorMessage(error.message || 'Could not connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    if (isLoading) return;
    setErrorMessage('');
    setStatusMessage('');

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
          password,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not reset the password.');

      setStep('complete');
      setStatusMessage(data.message || 'Password reset successfully. You can now sign in.');
      setOtp('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      setErrorMessage(error.message || 'Could not connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  const title = step === 'request'
    ? 'Forgot your password?'
    : step === 'reset'
      ? 'Set a new password'
      : 'Password updated';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', padding: '20px' }}>
      <div style={cardStyle}>
        <h1 style={{ fontSize: '26px', fontWeight: '700', color: '#111827', margin: '0 0 8px' }}>
          {title}
        </h1>
        <p style={{ fontSize: '15px', color: '#6B7280', margin: '0 0 24px' }}>
          {step === 'request' && 'Enter your email and we will send a password reset code.'}
          {step === 'reset' && `Enter the 6-digit code sent to ${email} and choose a new password.`}
          {step === 'complete' && statusMessage}
        </p>

        {errorMessage && (
          <div role="alert" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', borderRadius: '10px', padding: '12px 14px', fontSize: '14px', marginBottom: '18px', textAlign: 'left' }}>
            {errorMessage}
          </div>
        )}
        {statusMessage && step !== 'complete' && (
          <div role="status" style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', color: '#166534', borderRadius: '10px', padding: '12px 14px', fontSize: '14px', marginBottom: '18px', textAlign: 'left' }}>
            {statusMessage}
          </div>
        )}

        {step === 'request' && (
          <form onSubmit={requestCode} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <label htmlFor="reset-email" style={{ textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              Email address
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                disabled={isLoading}
                style={{ ...inputStyle, display: 'block', marginTop: '6px' }}
              />
            </label>
            <button type="submit" disabled={isLoading} style={buttonStyle}>
              {isLoading ? 'Sending code...' : 'Send reset code'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={submitReset} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <label htmlFor="reset-otp" style={{ textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              Email code
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                disabled={isLoading}
                style={{ ...inputStyle, display: 'block', marginTop: '6px', letterSpacing: '4px' }}
              />
            </label>
            <label htmlFor="reset-password" style={{ textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              New password
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
                disabled={isLoading}
                style={{ ...inputStyle, display: 'block', marginTop: '6px' }}
              />
            </label>
            <label htmlFor="reset-confirm-password" style={{ textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              Confirm new password
              <input
                id="reset-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                required
                disabled={isLoading}
                style={{ ...inputStyle, display: 'block', marginTop: '6px' }}
              />
            </label>
            <button type="submit" disabled={isLoading || otp.length !== 6} style={buttonStyle}>
              {isLoading ? 'Updating password...' : 'Reset password'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('request');
                setOtp('');
                setStatusMessage('');
                setErrorMessage('');
              }}
              disabled={isLoading}
              style={{ background: 'none', border: 'none', color: '#B45309', cursor: 'pointer', fontWeight: '600' }}
            >
              Request a new code
            </button>
          </form>
        )}

        {step === 'complete' ? (
          <button type="button" onClick={() => navigate('/login', { replace: true })} style={buttonStyle}>
            Return to sign in
          </button>
        ) : (
          <p style={{ margin: '22px 0 0', fontSize: '14px', color: '#6B7280' }}>
            <Link to="/login" style={{ color: '#B45309', fontWeight: '600', textDecoration: 'none' }}>
              Back to sign in
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
