
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Login from './Auth/Login';
import Register from './Auth/Register';
import ForgotPassword from './Auth/ForgotPassword';
import OtpVerification from './Auth/OtpVerification';
import OAuthCallback from './Auth/OAuthCallback';
import Landing from './pages/Landing';
import About from './pages/About';

import AdminDashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/Products';
import AdminCustomers from './pages/admin/Customers';

import VendorDashboard from './pages/vendor/Dashboard';
import CustomerDashboard from './pages/customer/Dashboard';
import CustomerCategories from './pages/customer/Categories';

import ProtectedRoute from './components/ProtectedRoute';

import './App.css';

function Unauthorized() {
  return (
    <div style={{
      textAlign: 'center',
      marginTop: '100px',
      fontFamily: "'Inter', sans-serif"
    }}>
      <h1 style={{ color: '#B45309', fontSize: '36px' }}>
        403 — Access Denied
      </h1>

      <p style={{ color: '#64748b' }}>
        Your account role does not have permission to view this page.
      </p>

      <button
        onClick={() => window.history.back()}
        style={{
          marginTop: '20px',
          padding: '10px 20px',
          cursor: 'pointer',
          backgroundColor: '#B45309',
          color: '#fff',
          border: 'none',
          borderRadius: '8px'
        }}
      >
        Go Back
      </button>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>

        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/otp-verification" element={<OtpVerification />} />
        <Route path="/oauth/callback" element={<OAuthCallback />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/customers" element={<AdminCustomers />} />
        </Route>

        {/* Vendor Routes */}
        <Route element={<ProtectedRoute allowedRoles={['vendor', 'admin']} />}>
          <Route path="/vendor/dashboard" element={<VendorDashboard />} />
        </Route>

        {/* Customer Routes */}
        <Route element={<ProtectedRoute allowedRoles={['customer', 'vendor', 'admin']} />}>
          <Route path="/customer/dashboard" element={<CustomerDashboard />} />
          <Route path="/customer/categories" element={<CustomerCategories />} />
        </Route>

        {/* Legacy Routes */}
        <Route path="/dashboard" element={<Navigate to="/customer/dashboard" replace />} />
        <Route path="/student/*" element={<Navigate to="/customer/dashboard" replace />} />
        <Route path="/instructor/*" element={<Navigate to="/customer/dashboard" replace />} />

        {/* 404 */}
        <Route
          path="*"
          element={
            <div style={{ textAlign: 'center', marginTop: '100px' }}>
              <h1>404 — Page Not Found</h1>
            </div>
          }
        />

      </Routes>
    </Router>
  );
}

export default App;
