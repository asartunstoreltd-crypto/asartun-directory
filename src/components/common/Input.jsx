import React from 'react'
/**
 * Input Component — Large, accessible form inputs
 * Location: src/components/common/Input.jsx
 */

import { forwardRef, useId } from 'react'

const Input = forwardRef(function Input({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  className = '',
  fullWidth = true,
  ...props
}, ref) {
  const { t } = useLanguage()
  const generatedId = useId()
  const id = props.id || generatedId
  const errorId = `${id}-error`
  const helperId = `${id}-helper`

  const widthStyle = fullWidth ? 'w-full' : ''

  return (
    <div className={`${widthStyle} ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-2">
          {label}
          {props.required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={`
            w-full rounded-xl border-2 bg-white
            pl-12 pr-4 py-4 text-lg
            placeholder:text-gray-400
            transition-colors duration-200
            focus:outline-none focus:ring-4 focus:ring-primary-500/30
            ${leftIcon ? 'pl-12' : 'pl-4'}
            ${rightIcon ? 'pr-12' : 'pr-4'}
            ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-gray-200 focus:border-primary-500'}
            ${props.disabled ? 'bg-gray-50 cursor-not-allowed' : ''}
          `}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          {...props}
        />
        {rightIcon && (
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-gray-400">
            {rightIcon}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-red-600 flex items-center gap-1" role="alert">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="mt-2 text-sm text-gray-500">{helperText}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'

import { useLanguage } from '../../i18n'

export default Input