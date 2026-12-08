/**
 * If something crashes while a page is drawn, show a friendly message and a
 * reload button instead of a blank white screen.
 * Location: src/components/common/ErrorBoundary.jsx
 *
 * It sits OUTSIDE all providers, so its text is written here in both
 * languages (it cannot depend on anything that might be the thing that broke).
 * It also handles the case where a visitor has an old version open after we
 * published a new one: reloading fixes it.
 */
import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('The app crashed:', error, info?.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          background: '#faf6ee',
          color: '#1f2937',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <div style={{ maxWidth: 380 }}>
          <div style={{ fontSize: 56 }} aria-hidden="true">⚠️</div>
          <h1 style={{ fontSize: 22, margin: '8px 0', color: '#136a35' }}>An samu matsala</h1>
          <p style={{ margin: '6px 0' }}>Ka sake lodi shafin. Idan ya ci gaba, ka sake gwadawa nan da ɗan lokaci.</p>
          <p style={{ margin: '6px 0', fontSize: 14, color: '#4b5563' }}>
            Something went wrong. Please reload the page.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              marginTop: 16,
              padding: '14px 28px',
              background: '#17803f',
              color: '#fff',
              border: 0,
              borderRadius: 12,
              fontSize: 18,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Sake lodi / Reload
          </button>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
