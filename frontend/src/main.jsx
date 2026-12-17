import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios'
import { BACKEND_URL } from './apiConfig'
import './index.css'
import App from './App.jsx'

axios.defaults.baseURL = BACKEND_URL

// Automatically rewrite any hardcoded localhost URLs to your Render URL in production
axios.interceptors.request.use((config) => {
  if (config.url?.startsWith('http://localhost:5000')) {
    config.url = config.url.replace('http://localhost:5000', BACKEND_URL)
  } else if (config.url?.startsWith('http://127.0.0.1:5000')) {
    config.url = config.url.replace('http://127.0.0.1:5000', BACKEND_URL)
  }
  return config
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)