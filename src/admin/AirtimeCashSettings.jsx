import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function AirtimeCashSettings() {
  const [currentRate, setCurrentRate] =
    useState(null);

  const [newRate, setNewRate] =
    useState('');

  const [enabled, setEnabled] =
    useState(true);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [toggling, setToggling] =
    useState(false);

  const [message, setMessage] =
    useState('');

  const [error, setError] =
    useState('');

  async function loadSettings() {
    setLoading(true);
    setError('');

    try {
      const { data, error: fetchError } =
        await supabase
          .from('admin_settings')
          .select(
            'setting_key, setting_value'
          )
          .in('setting_key', [
            'airtime_cash_customer_rate',
            'airtime_cash_enabled'
          ]);

      if (fetchError) {
        throw fetchError;
      }

      const rateSetting =
        data?.find(
          item =>
            item.setting_key ===
            'airtime_cash_customer_rate'
        );

      const enabledSetting =
        data?.find(
          item =>
            item.setting_key ===
            'airtime_cash_enabled'
        );

      const rate = Number(
        rateSetting?.setting_value?.rate
      );

      if (!Number.isFinite(rate)) {
        throw new Error(
          'Invalid Airtime-to-Cash rate.'
        );
      }

      setCurrentRate(rate);
      setNewRate(String(rate));

      setEnabled(
        enabledSetting?.setting_value
          ?.enabled !== false
      );
    } catch (err) {
      console.error(
        'Load Airtime-to-Cash settings:',
        err
      );

      setError(
        err?.message ||
          'Unable to load Airtime-to-Cash settings.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function updateRate() {
    setMessage('');
    setError('');

    const rate = Number(newRate);

    if (
      !Number.isFinite(rate) ||
      rate < 1 ||
      rate > 100
    ) {
      setError(
        'Rate must be between 1% and 100%.'
      );
      return;
    }

    setSaving(true);

    try {
      const { data, error: rpcError } =
        await supabase.rpc(
          'admin_set_airtime_cash_customer_rate',
          {
            p_rate: rate
          }
        );

      if (rpcError) {
        throw rpcError;
      }

      const savedRate = Number(
        data?.rate ?? rate
      );

      setCurrentRate(savedRate);
      setNewRate(String(savedRate));

      setMessage(
        `Customer rate updated to ${savedRate}%.`
      );
    } catch (err) {
      console.error(
        'Update Airtime-to-Cash rate:',
        err
      );

      setError(
        err?.message ||
          'Unable to update rate.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleService() {
    setMessage('');
    setError('');
    setToggling(true);

    const nextEnabled = !enabled;

    try {
      const { data, error: rpcError } =
        await supabase.rpc(
          'admin_set_airtime_cash_enabled',
          {
            p_enabled: nextEnabled
          }
        );

      if (rpcError) {
        throw rpcError;
      }

      const savedEnabled =
        typeof data?.enabled === 'boolean'
          ? data.enabled
          : nextEnabled;

      setEnabled(savedEnabled);

      setMessage(
        savedEnabled
          ? 'Airtime to Cash enabled successfully.'
          : 'Airtime to Cash disabled successfully.'
      );
    } catch (err) {
      console.error(
        'Toggle Airtime-to-Cash:',
        err
      );

      setError(
        err?.message ||
          'Unable to update service status.'
      );
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Airtime to Cash</h3>

          <p>
            Manage service availability and the
            percentage credited to customers
            after airtime conversion.
          </p>
        </div>
      </div>

      <div className="form-card">
        {loading ? (
          <p>
            Loading Airtime-to-Cash settings...
          </p>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent:
                  'space-between',
                alignItems: 'center',
                gap: '16px',
                flexWrap: 'wrap',
                marginBottom: '22px'
              }}
            >
              <div>
                <strong>
                  Service Status
                </strong>

                <p
                  style={{
                    margin:
                      '5px 0 0 0'
                  }}
                >
                  {enabled
                    ? 'Airtime to Cash is currently available.'
                    : 'Airtime to Cash is currently unavailable.'}
                </p>
              </div>

              <button
                type="button"
                className={
                  enabled
                    ? 'smallbtn'
                    : 'primary'
                }
                onClick={toggleService}
                disabled={toggling}
              >
                {toggling
                  ? 'Updating...'
                  : enabled
                    ? 'Disable Service'
                    : 'Enable Service'}
              </button>
            </div>

            <hr
              style={{
                margin: '20px 0'
              }}
            />

            <p>
              Current Customer Rate:{' '}
              <strong>
                {currentRate}%
              </strong>
            </p>

            <label>
              New Customer Rate (%)
            </label>

            <input
              type="number"
              min="1"
              max="100"
              step="0.01"
              value={newRate}
              onChange={e =>
                setNewRate(
                  e.target.value
                )
              }
              disabled={saving}
            />

            <button
              type="button"
              className="smallbtn"
              style={{
                marginTop: '14px'
              }}
              onClick={updateRate}
              disabled={saving}
            >
              {saving
                ? 'Updating...'
                : 'Update Rate'}
            </button>

            {message && (
              <p
                style={{
                  marginTop: '12px'
                }}
              >
                {message}
              </p>
            )}

            {error && (
              <p
                style={{
                  marginTop: '12px'
                }}
              >
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
