import { ArrowRightLeft } from 'lucide-react';
import React from 'react';

 


export function Stat({ title, value, action, actionDisabled = false }) {
  return (
    <div className="stat">
      <small>{title}</small>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}
      >
        <strong>{value}</strong>

        {action && (
          <button
            type="button"
            onClick={action}
            disabled={actionDisabled}
            title="Transfer bonus to main wallet"
            aria-label="Transfer bonus to main wallet"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 8,
              borderRadius: 10,
              cursor: actionDisabled ? 'not-allowed' : 'pointer',
              opacity: actionDisabled ? 0.45 : 1
            }}
          >
            <ArrowRightLeft size={18} />
          </button>
        )}
      </div>
    </div>
  );
}

export function Action({
  icon,
  title,
  text,
  onClick
}) {
  return (
    <button
      className="action"
      onClick={onClick}
    >
      {icon}
      <b>{title}</b>
      <span>{text}</span>
    </button>
  );
}

export function Select({
  label,
  value,
  setValue,
  options
}) {
  return (
    <label>
      {label}

      <select
        value={value}
        onChange={(e) =>
          setValue(e.target.value)
        }
      >
        {options.map((option) => (
          <option key={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FormCard({
  title,
  icon,
  children
}) {
  return (
    <div className="form-wrap">
      <div className="section-title">
        {icon}

        <div>
          <h2>{title}</h2>
          <p>
            Complete the details below.
          </p>
        </div>
      </div>

      <div className="form-card">
        {children}
      </div>
    </div>
  );
}
