// src/components/ProtectedRoute.jsx
import { useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';
const PENDING_EMAIL_KEY = 'pending_otp_email';

/** Decode JWT payload WITHOUT verifying signature — client-side sanity check only. */
function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function safeParse(json, fallback = null) {
  if (!json) return fallback;
  try { return JSON.parse(json); } catch { return fallback; }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(PENDING_EMAIL_KEY);
}

function readSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return null;

  const payload = decodeJwtPayload(token);
  const user = safeParse(rawUser);

  if (!payload || typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return null;
  if (!user || typeof user !== 'object') return null;

  // Role comes from the SIGNED token, not editable localStorage
  const effectiveRole = payload.role || user.role;
  if (!effectiveRole) return null;

  return {
    token,
    user: { ...user, role: effectiveRole },
    role: effectiveRole,
    userId: payload.id,
    expiresAt: payload.exp * 1000,
  };
}

export default function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();
  const [session, setSession] = useState(() => readSession());
  const [isCheckingServer, setIsCheckingServer] = useState(false);
  const [serverRejected, setServerRejected] = useState(false);

  useEffect(() => {
    const fresh = readSession();
    if (!fresh) {
      clearAuthSession();
      setSession(null);
      return;
    }
    setSession(fresh);
    setServerRejected(false);
  }, [location.pathname]);

  // Secondary defence: re-verify with the backend
  useEffect(() => {
    if (!session?.token) return;
    let cancelled = false;

    const verify = async () => {
      setIsCheckingServer(true);
      try {
        const res = await fetch(`${BACKEND_URL}/api/auth/me`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${session.token}`,
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        });
        if (cancelled) return;

        if (res.status === 401 || res.status === 403) {
          clearAuthSession();
          setServerRejected(true);
          setSession(null);
          return;
        }

        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.user?.role) {
            const merged = { ...session.user, ...data.user, role: data.user.role };
            localStorage.setItem(USER_KEY, JSON.stringify(merged));
            setSession((prev) => (prev ? { ...prev, user: merged, role: data.user.role } : prev));
          }
        }
      } catch {
        /* transient network failure — keep local session */
      } finally {
        if (!cancelled) setIsCheckingServer(false);
      }
    };

    verify();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const isAuthorized = useMemo(() => {
    if (!session) return false;
    if (!allowedRoles || allowedRoles.length === 0) return true;
    return allowedRoles.includes(session.role);
  }, [session, allowedRoles]);

  if (!session || serverRejected) {
    return <Navigate to="/login" replace state={{ from: location.pathname, reason: 'unauthenticated' }} />;
  }

  if (!isAuthorized) {
    return <Navigate to="/unauthorized" replace state={{ from: location.pathname, requiredRoles: allowedRoles, role: session.role }} />;
  }

  return <Outlet context={{ session, isCheckingServer }} />;
}