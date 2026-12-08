import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabase';

export function TelegramPinCard() {
  const [hasPin, setHasPin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transactionPin, setTransactionPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [message, setMessage] = useState('');

  const clean = value =>
    String(value || '').replace(/\D/g, '').slice(0, 4);

  async function loadStatus() {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('has_my_telegram_pin');
      if (error) throw error;
      setHasPin(data === true);
    } catch (error) {
      console.error('Telegram PIN status error:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function savePin() {
    setMessage('');

    if (
      transactionPin.length !== 4 ||
      newPin.length !== 4 ||
      confirmPin.length !== 4
    ) {
      setMessage('All PIN fields must contain exactly 4 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setMessage('The PIN confirmation does not match.');
      return;
    }

    try {
      setSaving(true);
      const { data, error } = await supabase.rpc('set_my_telegram_pin', {
        p_transaction_pin: transactionPin,
        p_new_pin: newPin
      });
      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.error || 'Unable to save Telegram PIN.');
      }
      setTransactionPin('');
      setNewPin('');
      setConfirmPin('');
      setHasPin(true);
      setEditing(false);
      setMessage('Your Telegram PIN has been saved.');
    } catch (error) {
      setMessage(error?.message || 'Unable to save Telegram PIN.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form-card" style={{ marginTop: '16px' }}>
      <h3>Telegram PIN</h3>

      <p className="muted">
        A separate 4-digit PIN used only for purchasing data on Telegram. It
        must be different from your Transaction PIN. Daily Telegram purchase
        limit: ₦5,000.
      </p>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : hasPin && !editing ? (
        <>
          <p>✅ Telegram PIN is set.</p>
          <button
            type="button"
            className="smallbtn"
            onClick={() => {
              setMessage('');
              setEditing(true);
            }}
          >
            Change PIN
          </button>
        </>
      ) : (
        <>
          <div className="form-grid">
            <div>
              <label>Your current Transaction PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                value={transactionPin}
                onChange={e => setTransactionPin(clean(e.target.value))}
                disabled={saving}
              />
            </div>
            <div>
              <label>New Telegram PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="new-password"
                value={newPin}
                onChange={e => setNewPin(clean(e.target.value))}
                disabled={saving}
              />
            </div>
            <div>
              <label>Confirm Telegram PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="new-password"
                value={confirmPin}
                onChange={e => setConfirmPin(clean(e.target.value))}
                disabled={saving}
              />
            </div>
          </div>

          <button
            type="button"
            className="primary"
            style={{ marginTop: '15px' }}
            onClick={savePin}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Telegram PIN'}
          </button>

          {editing && (
            <button
              type="button"
              className="smallbtn"
              style={{ marginLeft: '8px' }}
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              Cancel
            </button>
          )}
        </>
      )}

      {message && (
        <p role="status" style={{ marginTop: '10px' }}>
          {message}
        </p>
      )}
    </div>
  );
}
