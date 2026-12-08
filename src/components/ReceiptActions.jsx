import React, { useState } from 'react';

// Buttons shown on a purchase-success screen. `receipt` comes from useReceipt().
export function ReceiptActions({ receipt }) {
  const [message, setMessage] = useState('');

  if (!receipt) return null;

  if (receipt.error) {
    return <p style={{ textAlign: 'center', fontSize: '13px' }}>{receipt.error}</p>;
  }

  async function handleShare() {
    setMessage('');
    try {
      const result = await receipt.share();
      if (result === 'downloaded') setMessage('Receipt saved to your device.');
    } catch {
      setMessage('Could not share the receipt. Try Save Image.');
    }
  }

  return (
    <div style={{ marginTop: '14px' }}>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button
          type="button"
          className="smallbtn"
          style={{ flex: 1 }}
          disabled={!receipt.ready}
          onClick={handleShare}
        >
          {receipt.ready ? 'Share Receipt' : 'Preparing receipt...'}
        </button>
        <button
          type="button"
          className="smallbtn"
          style={{ flex: 1 }}
          disabled={!receipt.ready}
          onClick={() => {
            receipt.download();
            setMessage('Receipt saved to your device.');
          }}
        >
          Save Image
        </button>
      </div>
      {message && (
        <p role="status" style={{ textAlign: 'center', fontSize: '13px', margin: '8px 0 0' }}>
          {message}
        </p>
      )}
    </div>
  );
}
