import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { AsartunLoader } from '../../components/AsartunLoader';

export function TransactionPinCard() {
  const [hasPin, setHasPin] = useState(false);
  const [loadingPin, setLoadingPin] = useState(true);

  // Set PIN
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Change PIN
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');

  // Reset PIN
  const [resetMode, setResetMode] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [resetPin, setResetPin] = useState('');
  const [confirmResetPin, setConfirmResetPin] = useState('');
  const [resetCooldown, setResetCooldown] = useState(0);

  const [savingPin, setSavingPin] = useState(false);
  const [pinMessage, setPinMessage] = useState('');
   useEffect(() => {
  if (!pinMessage) return;

  const timer = setTimeout(() => {
    setPinMessage('');
  }, 5000);

  return () => clearTimeout(timer);
}, [pinMessage]);
  useEffect(() => {
    loadPinStatus();
  }, []);

  // Countdown before another OTP can be requested.
  useEffect(() => {
    if (resetCooldown <= 0) return;

    const timer = setTimeout(() => {
      setResetCooldown(seconds => Math.max(0, seconds - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [resetCooldown]);

  function cleanPin(value) {
    return String(value || '')
      .replace(/\D/g, '')
      .slice(0, 4);
  }

  function cleanOtp(value) {
    return String(value || '')
      .replace(/\D/g, '')
      .slice(0, 6);
  }

  async function loadPinStatus() {
    setLoadingPin(true);
    setPinMessage('');

    try {
      const { data, error } = await supabase.rpc(
        'has_transaction_pin'
      );

      if (error) throw error;

      setHasPin(data === true);
    } catch (error) {
      console.error('Transaction PIN status error:', error);

      setPinMessage(
        error?.message ||
        'Unable to load transaction PIN status.'
      );
    } finally {
      setLoadingPin(false);
    }
  }

  async function setTransactionPin() {
    if (pin.length !== 4) {
      setPinMessage(
        'Transaction PIN must be exactly 4 digits.'
      );
      return;
    }

    if (pin !== confirmPin) {
      setPinMessage('PIN confirmation does not match.');
      return;
    }

    try {
      setSavingPin(true);
      setPinMessage('');

      const { data, error } = await supabase.rpc(
        'set_transaction_pin',
        { p_pin: pin }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(
          data?.error || 'Unable to set transaction PIN.'
        );
      }

      setHasPin(true);
      setPin('');
      setConfirmPin('');

      setPinMessage(
        'Transaction PIN created successfully.'
      );
    } catch (error) {
      console.error('Set transaction PIN error:', error);

      setPinMessage(
        error?.message || 'Unable to set transaction PIN.'
      );
    } finally {
      setSavingPin(false);
    }
  }

  async function changeTransactionPin() {
    if (
      currentPin.length !== 4 ||
      newPin.length !== 4 ||
      confirmNewPin.length !== 4
    ) {
      setPinMessage(
        'All PIN fields must contain exactly 4 digits.'
      );
      return;
    }

    if (newPin !== confirmNewPin) {
      setPinMessage(
        'New PIN confirmation does not match.'
      );
      return;
    }

    if (currentPin === newPin) {
      setPinMessage(
        'New PIN must be different from current PIN.'
      );
      return;
    }

    try {
      setSavingPin(true);
      setPinMessage('');

      const { data, error } = await supabase.rpc(
        'change_transaction_pin',
        {
          p_current_pin: currentPin,
          p_new_pin: newPin
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(
          data?.error ||
          'Unable to change transaction PIN.'
        );
      }

      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');

      setPinMessage(
        'Transaction PIN changed successfully.'
      );
    } catch (error) {
      console.error('Change transaction PIN error:', error);

      setPinMessage(
        error?.message ||
        'Unable to change transaction PIN.'
      );
    } finally {
      setSavingPin(false);
    }
  }

  // Handle successful and unsuccessful Edge Function responses.
  async function callResetFunction(body) {
    const { data, error } = await supabase.functions.invoke(
      'reset-transaction-pin',
      { body }
    );

    if (error) {
      let message =
        error.message || 'Unable to process PIN reset.';

      // Supabase places non-2xx response details here.
      if (
        error.context &&
        typeof error.context.json === 'function'
      ) {
        try {
          const details = await error.context.json();

          message =
            details?.error || message;
        } catch {
          // Keep the original error message.
        }
      }

      throw new Error(message);
    }

    if (!data?.success) {
      throw new Error(
        data?.error || 'PIN reset request failed.'
      );
    }

    return data;
  }

  function openResetMode() {
    setResetMode(true);
    setPinMessage('');

    setResetOtp('');
    setResetPin('');
    setConfirmResetPin('');
  }

  function closeResetMode() {
    setResetMode(false);
    setOtpRequested(false);

    setResetOtp('');
    setResetPin('');
    setConfirmResetPin('');

    setPinMessage('');
  }

  async function requestResetOtp() {
    if (savingPin || resetCooldown > 0) return;

    try {
      setSavingPin(true);
      setPinMessage('');

      await callResetFunction({
        action: 'request-otp'
      });

      setOtpRequested(true);

      // A new OTP invalidates the previous one.
      setResetOtp('');

      setResetCooldown(60);

      setPinMessage(
        'A 6-digit verification code has been sent to your account email. It expires in 5 minutes.'
      );
    } catch (error) {
      setPinMessage(
        error?.message ||
        'Unable to send verification code.'
      );
    } finally {
      setSavingPin(false);
    }
  }

  async function completePinReset() {
    if (resetOtp.length !== 6) {
      setPinMessage(
        'Enter the 6-digit verification code.'
      );
      return;
    }

    if (
      resetPin.length !== 4 ||
      confirmResetPin.length !== 4
    ) {
      setPinMessage(
        'New PIN must contain exactly 4 digits.'
      );
      return;
    }

    if (resetPin !== confirmResetPin) {
      setPinMessage(
        'New PIN confirmation does not match.'
      );
      return;
    }

    try {
      setSavingPin(true);
      setPinMessage('');

      await callResetFunction({
        action: 'complete-reset',
        otp: resetOtp,
        new_pin: resetPin
      });

      // Clear sensitive fields after a successful reset.
      setResetOtp('');
      setResetPin('');
      setConfirmResetPin('');

      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');

      setResetMode(false);
      setOtpRequested(false);

      setPinMessage(
        'Transaction PIN reset successfully. You can now use your new PIN.'
      );
    } catch (error) {
      setPinMessage(
        error?.message ||
        'Unable to reset Transaction PIN.'
      );
    } finally {
      setSavingPin(false);
    }
  }

  if (loadingPin) {
    return (
      <div className="form-card">
        <p>Loading transaction PIN...</p>
      </div>
    );
  }

  return (
    <div className="form-card">
      <h3>Transaction PIN</h3>

      <p className="muted">
        Your 4-digit PIN will be used to authorize
        sensitive transactions.
      </p>

      {!hasPin ? (
        <>
          <div className="form-grid">
            <div>
              <label>New PIN</label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="new-password"
                value={pin}
                onChange={e =>
                  setPin(cleanPin(e.target.value))
                }
                placeholder="4-digit PIN"
                disabled={savingPin}
              />
            </div>

            <div>
              <label>Confirm PIN</label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="new-password"
                value={confirmPin}
                onChange={e =>
                  setConfirmPin(cleanPin(e.target.value))
                }
                placeholder="Confirm PIN"
                disabled={savingPin}
              />
            </div>
          </div>

          <button
            type="button"
            className="primary"
            style={{ marginTop: '15px' }}
            onClick={setTransactionPin}
            disabled={
              savingPin ||
              pin.length !== 4 ||
              confirmPin.length !== 4
            }
          >
            {savingPin
              ? 'Saving...'
              : 'Set Transaction PIN'}
          </button>
        </>
      ) : resetMode ? (
        <>
          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'rgba(59, 130, 246, 0.08)',
              marginTop: '12px',
              marginBottom: '16px'
            }}
          >
            <strong>Reset Transaction PIN</strong>

            <p
              className="muted"
              style={{ marginTop: '8px' }}
            >
              We will send a verification code to
              your registered email address.
            </p>
          </div>

          <button
            type="button"
            className="primary"
            onClick={requestResetOtp}
            disabled={
              savingPin ||
              resetCooldown > 0
            }
          >
            {savingPin
              ? 'Please wait...'
              : resetCooldown > 0
                ? `Resend code in ${resetCooldown}s`
                : otpRequested
                  ? 'Resend verification code'
                  : 'Send verification code'}
          </button>
        

          {otpRequested && (
            <>
              <div
                className="form-grid"
                style={{ marginTop: '18px' }}
              >
                <div>
                  <label>Verification Code</label>

                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    value={resetOtp}
                    onChange={e =>
                      setResetOtp(
                        cleanOtp(e.target.value)
                      )
                    }
                    placeholder="6-digit OTP"
                    disabled={savingPin}
                  />
                </div>

                <div>
                  <label>New PIN</label>

                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    autoComplete="new-password"
                    value={resetPin}
                    onChange={e =>
                      setResetPin(
                        cleanPin(e.target.value)
                      )
                    }
                    placeholder="New 4-digit PIN"
                    disabled={savingPin}
                  />
                </div>

                <div>
                  <label>Confirm New PIN</label>

                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    autoComplete="new-password"
                    value={confirmResetPin}
                    onChange={e =>
                      setConfirmResetPin(
                        cleanPin(e.target.value)
                      )
                    }
                    placeholder="Confirm new PIN"
                    disabled={savingPin}
                  />
                </div>
              </div>

            <button
  type="button"
  className="primary"
  style={{ marginTop: '15px' }}
  onClick={completePinReset}
  disabled={
    savingPin ||
    resetOtp.length !== 6 ||
    resetPin.length !== 4 ||
    confirmResetPin.length !== 4
  }
>
  {savingPin
    ? 'Verifying...'
    : 'Verify OTP & Reset PIN'}
</button>

{savingPin && (
  <AsartunLoader message="Verifying OTP and resetting PIN..." />
)}
            </>
          )}

          <button
            type="button"
            onClick={closeResetMode}
            disabled={savingPin}
            style={{
              display: 'block',
              margin: '15px auto 0',
              background: 'transparent',
              border: 'none',
              cursor: savingPin
                ? 'not-allowed'
                : 'pointer',
              textDecoration: 'underline'
            }}
          >
            Cancel
          </button>
        </>
      ) : (
        <>
          <div className="form-grid">
            <div>
              <label>Current PIN</label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="current-password"
                value={currentPin}
                onChange={e =>
                  setCurrentPin(
                    cleanPin(e.target.value)
                  )
                }
                placeholder="Current PIN"
                disabled={savingPin}
              />
            </div>

            <div>
              <label>New PIN</label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="new-password"
                value={newPin}
                onChange={e =>
                  setNewPin(
                    cleanPin(e.target.value)
                  )
                }
                placeholder="New PIN"
                disabled={savingPin}
              />
            </div>

            <div>
              <label>Confirm New PIN</label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="new-password"
                value={confirmNewPin}
                onChange={e =>
                  setConfirmNewPin(
                    cleanPin(e.target.value)
                  )
                }
                placeholder="Confirm new PIN"
                disabled={savingPin}
              />
            </div>
          </div>

          <button
            type="button"
            className="primary"
            style={{ marginTop: '15px' }}
            onClick={changeTransactionPin}
            disabled={
              savingPin ||
              currentPin.length !== 4 ||
              newPin.length !== 4 ||
              confirmNewPin.length !== 4
            }
          >
            {savingPin
              ? 'Saving...'
              : 'Change Transaction PIN'}
          </button>

          <button
            type="button"
            onClick={openResetMode}
            disabled={savingPin}
            style={{
              display: 'block',
              margin: '15px auto 0',
              background: 'transparent',
              border: 'none',
              cursor: savingPin
                ? 'not-allowed'
                : 'pointer',
              textDecoration: 'underline'
            }}
          >
            Forgot Transaction PIN?
          </button>
        </>
      )}
     {pinMessage && (
  <div
    className="notice"
    role="status"
    style={{
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
      margin: '15px auto 0',
      padding: '12px',
      textAlign: 'center',
      overflowWrap: 'anywhere',
      whiteSpace: 'normal'
    }}
  >
    {pinMessage}
  </div>
)}
      
    </div>
  );
}
