import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
      height: '100vh', backgroundColor: '#111827', color: 'white', textAlign: 'center'
    }}>
      <h1 style={{ fontSize: '48px', color: '#D97706', marginBottom: '10px' }}>403 — Access Denied</h1>
      <p style={{ fontSize: '18px', color: '#9CA3AF', marginBottom: '30px' }}>
        Your account role does not have permission to view this page.
      </p>
      <button 
        onClick={() => navigate(-1)} 
        style={{
          padding: '12px 24px', backgroundColor: '#D97706', color: 'white', 
          border: 'none', borderRadius: '8px', fontSize: '16px', cursor: 'pointer'
        }}
      >
        Go Back
      </button>
    </div>
  );
}