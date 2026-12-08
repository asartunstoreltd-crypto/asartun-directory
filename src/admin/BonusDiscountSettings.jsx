import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function BonusDiscountSettings() {
  const [settings, setSettings] = useState({
    referral_bonus_amount: '20',
    minimum_bonus_transfer: '100',
    maximum_customer_discount: '10',
    discount_enabled: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const loadSettings = async () => {
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase
      .from('admin_settings')
      .select('setting_key, setting_value')
      .in('setting_key', [
        'referral_bonus_amount',
        'minimum_bonus_transfer',
        'maximum_customer_discount',
        'discount_enabled',
      ]);

    if (error) {
      setMessage(error.message);
    } else {
      const values = {};

      for (const item of data || []) {
        values[item.setting_key] = item.setting_value;
      }

      setSettings({
        referral_bonus_amount: String(
          values.referral_bonus_amount ?? 20
        ),
        minimum_bonus_transfer: String(
          values.minimum_bonus_transfer ?? 100
        ),
        maximum_customer_discount: String(
          values.maximum_customer_discount ?? 10
        ),
        discount_enabled: values.discount_enabled === true,
      });
    }

    setLoading(false);
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const saveSettings = async (e) => {
    e.preventDefault();

    const numericKeys = [
      'referral_bonus_amount',
      'minimum_bonus_transfer',
      'maximum_customer_discount',
    ];

    for (const key of numericKeys) {
      const value = Number(settings[key]);

      if (
        settings[key].trim() === '' ||
        !Number.isFinite(value) ||
        value < 0 ||
        (key === 'minimum_bonus_transfer' && value <= 0) ||
        Math.round(value * 100) !== value * 100
      ) {
        setMessage(`Invalid value for ${key}`);
        return;
      }
    }

    setSaving(true);
    setMessage('');

    const updates = {
      referral_bonus_amount: Number(
        settings.referral_bonus_amount
      ),
      minimum_bonus_transfer: Number(
        settings.minimum_bonus_transfer
      ),
      maximum_customer_discount: Number(
        settings.maximum_customer_discount
      ),
      discount_enabled: settings.discount_enabled,
    };

    try {
      for (const [key, value] of Object.entries(updates)) {
        const { data, error } = await supabase
          .from('admin_settings')
          .update({
            setting_value: value,
            updated_at: new Date().toISOString(),
          })
          .eq('setting_key', key)
          .select('setting_key');

        if (error) throw error;

        if (!data || data.length !== 1) {
          throw new Error(`Setting not updated: ${key}`);
        }
      }

      setMessage('Settings saved successfully.');
    } catch (error) {
      setMessage(error.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading bonus and discount settings...</p>;
  }

  return (
    <div className="admin-section">
      <h2>Bonus & Discount Settings</h2>

      <form onSubmit={saveSettings} className="admin-form">
        <label>
          Referral Bonus (₦)
          <input
            type="number"
            min="0"
            step="0.01"
            value={settings.referral_bonus_amount}
            onChange={(e) =>
              setSettings({
                ...settings,
                referral_bonus_amount: e.target.value,
              })
            }
          />
        </label>

        <label>
          Minimum Bonus Transfer (₦)
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={settings.minimum_bonus_transfer}
            onChange={(e) =>
              setSettings({
                ...settings,
                minimum_bonus_transfer: e.target.value,
              })
            }
          />
        </label>

        <label>
          Maximum Customer Discount (₦)
          <input
            type="number"
            min="0"
            step="0.01"
            value={settings.maximum_customer_discount}
            onChange={(e) =>
              setSettings({
                ...settings,
                maximum_customer_discount: e.target.value,
              })
            }
          />
        </label>

        <label>
          <input
            type="checkbox"
            checked={settings.discount_enabled}
            onChange={(e) =>
              setSettings({
                ...settings,
                discount_enabled: e.target.checked,
              })
            }
          />
          Enable Customer Discount
        </label>

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    
{message && (
  <div
    role="presentation"
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      pointerEvents: 'none',
    }}
  >
    <div
      role="status"
      aria-live="polite"
      className="form-card"
      style={{
        width: '100%',
        maxWidth: '420px',
        margin: 0,
        padding: '24px',
        textAlign: 'center',
        boxShadow: '0 12px 36px rgba(0,0,0,0.24)',
        border: '1px solid rgba(11,74,53,0.25)',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          fontSize: '28px',
          marginBottom: '10px',
        }}
      >
        {message === 'Settings saved successfully.' ? '✓' : '!'}
      </div>

      <h3 style={{ marginBottom: '10px' }}>
        {message === 'Settings saved successfully.'
          ? 'Success'
          : 'Notice'}
      </h3>

      <p>{message}</p>

      <button
        type="button"
        className="smallbtn"
        style={{ marginTop: '16px' }}
        onClick={() => setMessage('')}
      >
        OK
      </button>
    </div>
  </div>
)}
      
    </div>
  );
}
