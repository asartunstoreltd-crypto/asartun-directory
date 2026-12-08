import React from 'react';

// Tap-to-use suggestions under a phone field. Never fills the field by itself.
export function RecentNumbers({ numbers, current, onPick, onRemove }) {
  const visible = (numbers || []).filter(number => number !== current);

  if (visible.length === 0) return null;

  return (
    <div style={{ margin: '6px 0 14px' }}>
      <small>Recent numbers: tap one to use it</small>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
        {visible.map(number => (
          <span
            key={number}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              border: '1px solid rgba(11, 74, 53, 0.35)',
              borderRadius: '999px',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              className="smallbtn"
              style={{ border: 'none', borderRadius: 0 }}
              onClick={() => onPick(number)}
            >
              {number}
            </button>
            <button
              type="button"
              aria-label={`Remove ${number} from recent numbers`}
              style={{ border: 'none', background: 'transparent', padding: '0 10px', cursor: 'pointer' }}
              onClick={() => onRemove(number)}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
