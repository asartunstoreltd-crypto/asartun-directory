import React from 'react'
/**
 * Button Component — Large, accessible, touch-friendly
 * Location: src/components/common/Button.jsx
 */

import { forwardRef } from 'react'

const Button = forwardRef(function Button({
  children,
  variant = 'primary',  // primary, secondary, outline, ghost, danger
  size = 'lg',          // sm, md, lg, xl
  fullWidth = false,
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  type = 'button',
  className = '',
  onClick,
  ...props
}, ref) {
  const { t } = useLanguage()

  // Base styles — large touch targets (min 48px height)
  const baseStyles = `
    inline-flex items-center justify-center font-semibold rounded-xl
    transition-all duration-200 ease-out
    focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/30
    disabled:opacity-50 disabled:cursor-not-allowed
    active:scale-[0.98]
  `

  // Size variants — all large for mobile
  const sizeStyles = {
    sm: 'px-4 py-3 text-base gap-2',
    md: 'px-5 py-3.5 text-lg gap-2.5',
    lg: 'px-6 py-4 text-lg gap-3',       // Default — big!
    xl: 'px-8 py-5 text-xl gap-3.5',     // Extra big for main CTAs
  }

  // Color variants
  const variantStyles = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-500/25',
    secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
    outline: 'border-2 border-primary-600 text-primary-600 hover:bg-primary-50',
    ghost: 'text-primary-600 hover:bg-primary-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-500/25',
    success: 'bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-500/25',
  }

  const widthStyle = fullWidth ? 'w-full' : ''

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${widthStyle} ${className}`}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : leftIcon ? (
        <span className="flex-shrink-0">{leftIcon}</span>
      ) : null}
      <span>{children}</span>
      {rightIcon && !loading && <span className="flex-shrink-0">{rightIcon}</span>}
    </button>
  )
})

Button.displayName = 'Button'

// Need useLanguage
import { useLanguage } from '../../i18n'

export default Button