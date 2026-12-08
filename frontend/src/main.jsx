import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
if (API_BASE) {
  const originalFetch = window.fetch.bind(window)
  window.fetch = (input, init) => {
    if (typeof input === 'string' && input.startsWith('/api')) {
      return originalFetch(`${API_BASE}${input}`, init)
    }
    return originalFetch(input, init)
  }
}

createRoot(document.getElementById('root')).render(
  <App />
)