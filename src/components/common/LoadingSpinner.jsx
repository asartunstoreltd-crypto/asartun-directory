import React from 'react'
/**
 * Loading Spinner — Consistent loading indicator
 * Location: src/components/common/LoadingSpinner.jsx
 */

function LoadingSpinner({ size = 'lg', className = '', text }) {
  const sizeClasses = {
    sm: 'h-6 w-6 border-3',
    md: 'h-8 w-8 border-3',
    lg: 'h-12 w-12 border-4',      // Default
    xl: 'h-16 w-16 border-4',
  }

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div
        className={`${sizeClasses[size]} rounded-full border-primary-200 border-t-primary-600 animate-spin`}
        role="status"
        aria-label="Loading"
      />
      {text && <p className="text-gray-600 text-center">{text}</p>}
    </div>
  )
}

export default LoadingSpinner