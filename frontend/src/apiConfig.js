const defaultBackendUrl = 'http://localhost:5000';
const configuredBackendUrl = import.meta.env.VITE_BACKEND_URL || import.meta.env.VITE_API_URL;
const backendUrl = import.meta.env.PROD
  ? configuredBackendUrl || 'https://african-collection-2.onrender.com'
  : configuredBackendUrl || defaultBackendUrl;

export const BACKEND_URL = backendUrl.replace(/\/+$/, '');
