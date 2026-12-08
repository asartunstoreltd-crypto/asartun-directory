import React from 'react'
/**
 * Card Component — Consistent card styling
 * Location: src/components/common/Card.jsx
 */

import { forwardRef } from 'react'

const Card = forwardRef(function Card({
  children,
  className = '',
  hover = false,
  padding = 'p-4',
  shadow = 'shadow-sm',
  border = 'border border-gray-200',
  onClick,
  ...props
}, ref) {
  const hoverStyles = hover
    ? 'transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer'
    : ''

  return (
    <div
      ref={ref}
      className={`bg-white rounded-2xl ${border} ${shadow} ${padding} ${hoverStyles} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  )
})

Card.displayName = 'Card'

export default Card