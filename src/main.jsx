/**
 * App Entry Point — Bootstraps React with all providers
 * Location: src/main.jsx
 */

import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { LanguageProvider } from './i18n'
import { AuthProvider } from './contexts/AuthContext'
import ErrorBoundary from './components/common/ErrorBoundary'
import App from './App'
import './index.css'

// Create root and render
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* Shows a friendly message instead of a blank screen if something crashes */}
    <ErrorBoundary>
      {/* BrowserRouter handles URL routing */}
      <BrowserRouter>
        {/* LanguageProvider must wrap AuthProvider so language is ready early */}
        <LanguageProvider>
          {/* AuthProvider manages login state */}
          <AuthProvider>
            {/* Your main App component */}
            <App />
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)

// Make the site installable on the phone (only in the real, built site)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker could not start:', err)
    })
  })
}
