import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

// Admin card for Wallet Funding Charges (Flutterwave Checkout + Virtual Account).
// Reads and writes ONLY through the admin-only `wallet-funding-settings` Edge Function.
// The backend owns the real charge calculation and fee snapshots; nothing here
// calculates, deducts or recalculates any charge.
const WALLET_FUNDING_MAX_PERCENT = 20;

const WALLET_FUNDING_METHODS = {
  flutterwave: {
    label: 'Flutterwave Checkout Charge',
    shortLabel: 'Flutterwave',
    enabledKey: 'flutterwave_funding_charge_enabled',
    percentKey: 'flutterwave_funding_charge_percent',
    note: 'When enabled and the percentage is above 0, the backend also applies its minimum charge of ₦50.',
  },
  virtual_account: {
    label: 'Virtual Account Charge',
    shortLabel: 'Virtual Account',
    enabledKey: 'virtual_account_charge_enabled',
    percentKey: 'virtual_account_charge_percent',
    note: 'The backend deducts this percentage from the verified transfer amount before the wallet is credited.',
  },
};

// Returns { value } (a Number) or { error } (a message). Accepts plain decimals
// such as 2.7 or 3.50 (max 2 decimal places, matching the database precision).
function validateWalletFundingPercent(raw) {
  const text = String(raw ?? '').trim();

  if (text === '') {
    return { error: 'Enter a charge percentage.' };
  }

  if (!/^\d+(\.\d+)?$/.test(text)) {
    return {
      error: 'Enter a valid positive number, for example 2.7 or 3.5.',
    };
  }

  if (text.includes('.') && text.split('.')[1].length > 2) {
    return { error: 'Use at most 2 decimal places.' };
  }

  const value = Number(text);

  if (!Number.isFinite(value) || value < 0 || value > WALLET_FUNDING_MAX_PERCENT) {
    return {
      error: `Percentage must be between 0 and ${WALLET_FUNDING_MAX_PERCENT}.`,
    };
  }

  return { value };
}

// Turns a supabase.functions.invoke result into settings, or throws an Error
// carrying the backend's own message when there is one.
async function readWalletFundingSettingsResponse({ data, error }, fallback) {
  if (error) {
    let message = error.message || fallback;

    // Non-2xx responses carry the backend JSON body on error.context.
    if (error.context && typeof error.context.json === 'function') {
      try {
        const details = await error.context.json();
        message = details?.error || message;
      } catch {
        // Keep the original error message.
      }
    }

    throw new Error(message);
  }

  if (!data || data.success !== true) {
    throw new Error(data?.error || fallback);
  }

  if (!data.settings || typeof data.settings !== 'object') {
    throw new Error('The server returned an unexpected response.');
  }

  return data.settings;
}

export function WalletFundingChargesAdminCard() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');

  // Form state is kept per method so the two sections stay independent.
  const [form, setForm] = useState({
    flutterwave: { enabled: true, percent: '' },
    virtual_account: { enabled: true, percent: '' },
  });
  const [fieldErrors, setFieldErrors] = useState({
    flutterwave: '',
    virtual_account: '',
  });
  const [saving, setSaving] = useState({
    flutterwave: false,
    virtual_account: false,
  });
  const [notice, setNotice] = useState(null);

  const applySettingsToMethod = (methodKey, settings) => {
    const method = WALLET_FUNDING_METHODS[methodKey];

    setForm((current) => ({
      ...current,
      [methodKey]: {
        enabled: settings[method.enabledKey] === true,
        percent: String(Number(settings[method.percentKey])),
      },
    }));
  };

  const loadSettings = async () => {
    setLoading(true);
    setLoadError('');

    try {
      const settings = await readWalletFundingSettingsResponse(
        await supabase.functions.invoke('wallet-funding-settings', {
          method: 'GET',
        }),
        'Unable to load wallet funding settings.'
      );

      for (const methodKey of Object.keys(WALLET_FUNDING_METHODS)) {
        const method = WALLET_FUNDING_METHODS[methodKey];

        if (
          typeof settings[method.enabledKey] !== 'boolean' ||
          !Number.isFinite(Number(settings[method.percentKey]))
        ) {
          throw new Error(
            'The server returned incomplete wallet funding settings.'
          );
        }
      }

      for (const methodKey of Object.keys(WALLET_FUNDING_METHODS)) {
        applySettingsToMethod(methodKey, settings);
      }

      setUpdatedAt(settings.updated_at || '');
    } catch (error) {
      setLoadError(
        error?.message || 'Unable to load wallet funding settings.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateMethod = (methodKey, patch) => {
    setForm((current) => ({
      ...current,
      [methodKey]: { ...current[methodKey], ...patch },
    }));
    setFieldErrors((current) => ({ ...current, [methodKey]: '' }));
  };

  const saveMethod = async (methodKey) => {
    if (saving[methodKey]) return;

    const method = WALLET_FUNDING_METHODS[methodKey];
    const validation = validateWalletFundingPercent(form[methodKey].percent);

    if (validation.error) {
      setFieldErrors((current) => ({
        ...current,
        [methodKey]: validation.error,
      }));
      return;
    }

    setSaving((current) => ({ ...current, [methodKey]: true }));
    setFieldErrors((current) => ({ ...current, [methodKey]: '' }));
    setNotice(null);

    try {
      // Only this method's two keys are sent, so the other method is untouched.
      const settings = await readWalletFundingSettingsResponse(
        await supabase.functions.invoke('wallet-funding-settings', {
          method: 'POST',
          body: {
            [method.enabledKey]: form[methodKey].enabled === true,
            [method.percentKey]: validation.value,
          },
        }),
        `Unable to save ${method.shortLabel} charge settings.`
      );

      // Refresh only the section that was saved; the other section keeps
      // whatever the administrator is currently editing.
      applySettingsToMethod(methodKey, settings);
      setUpdatedAt(settings.updated_at || '');
      setNotice({
        type: 'success',
        text: `${method.shortLabel} charge settings saved successfully.`,
      });
    } catch (error) {
      setNotice({
        type: 'error',
        text:
          error?.message ||
          `Unable to save ${method.shortLabel} charge settings.`,
      });
    } finally {
      setSaving((current) => ({ ...current, [methodKey]: false }));
    }
  };

  const sectionStyle = {
    border: '1px solid rgba(11,74,53,0.25)',
    borderRadius: '12px',
    padding: '16px',
    marginTop: '16px',
  };

  const renderSection = (methodKey) => {
    const method = WALLET_FUNDING_METHODS[methodKey];
    const values = form[methodKey];
    const isSaving = saving[methodKey];
    const inputId = `wallet-funding-percent-${methodKey}`;

    return (
      <form
        key={methodKey}
        className="admin-form"
        style={sectionStyle}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          saveMethod(methodKey);
        }}
      >
        <h3>{method.label}</h3>

        <label>
          <input
            type="checkbox"
            checked={values.enabled}
            disabled={isSaving}
            onChange={(e) =>
              updateMethod(methodKey, { enabled: e.target.checked })
            }
          />
          Enable Charge
        </label>

        <label htmlFor={inputId}>
          Charge Percentage (%)
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 2.7"
            value={values.percent}
            disabled={isSaving}
            aria-invalid={fieldErrors[methodKey] ? 'true' : 'false'}
            onChange={(e) =>
              updateMethod(methodKey, { percent: e.target.value })
            }
          />
        </label>

        <small>
          Allowed range: 0 to {WALLET_FUNDING_MAX_PERCENT}%. {method.note}
        </small>

        {fieldErrors[methodKey] && (
          <p role="alert" style={{ color: '#b42318', margin: '8px 0 0' }}>
            {fieldErrors[methodKey]}
          </p>
        )}

        <button type="submit" disabled={isSaving}>
          {isSaving
            ? 'Saving...'
            : `Save ${method.shortLabel} Changes`}
        </button>
      </form>
    );
  };

  return (
    <div className="admin-section">
      <h2>Wallet Funding Charges</h2>

      <p>
        Changes apply to new wallet funding only. Payments that are already
        pending keep the charge they were created with.
      </p>

      {loading ? (
        <p>Loading wallet funding charges...</p>
      ) : loadError ? (
        <div role="alert">
          <p style={{ color: '#b42318' }}>{loadError}</p>
          <button type="button" className="smallbtn" onClick={loadSettings}>
            Try Again
          </button>
        </div>
      ) : (
        <>
          {renderSection('flutterwave')}
          {renderSection('virtual_account')}

          {updatedAt && !Number.isNaN(new Date(updatedAt).getTime()) && (
            <p style={{ marginTop: '12px' }}>
              <small>
                Last updated: {new Date(updatedAt).toLocaleString()}
              </small>
            </p>
          )}
        </>
      )}

      {notice && (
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
            <div style={{ fontSize: '28px', marginBottom: '10px' }}>
              {notice.type === 'success' ? '✓' : '!'}
            </div>

            <h3 style={{ marginBottom: '10px' }}>
              {notice.type === 'success' ? 'Success' : 'Error'}
            </h3>

            <p>{notice.text}</p>

            <button
              type="button"
              className="smallbtn"
              style={{ marginTop: '16px' }}
              onClick={() => setNotice(null)}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
