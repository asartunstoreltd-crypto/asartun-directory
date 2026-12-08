import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { AsartunLoader } from '../components/AsartunLoader';

export function AirtimeCash({ navigateTo }) {
  const [networks, setNetworks] = useState([]);
  const [loadingNetworks, setLoadingNetworks] = useState(true);

  const [showConvertConfirm, setShowConvertConfirm] = useState(false);

  const [networkId, setNetworkId] = useState('');
  const [phone, setPhone] = useState('');

  const [transactionId, setTransactionId] = useState('');
  const [sessionData, setSessionData] = useState('');

  const [otp, setOtp] = useState('');
  const [airtimeBalance, setAirtimeBalance] = useState(null);

  const [amount, setAmount] = useState('');
  const [sharePin, setSharePin] = useState('');

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Payout rate (percent) set by the administrator, loaded from the server.
  const [customerRate, setCustomerRate] = useState(null);

  const numericAmount = Number(amount);

  const expectedCash =
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    Number.isFinite(Number(customerRate))
      ? Math.round(numericAmount * (Number(customerRate) / 100) * 100) / 100
      : 0;

  // Airtel sends a 4-digit OTP, the other networks 6 digits.
  const selectedNetwork = networks.find(
    (item) => String(item.network_id) === String(networkId)
  );

  const expectedOtpLength =
    String(selectedNetwork?.network || '').toUpperCase() === 'AIRTEL' ? 4 : 6;

  useEffect(() => {
    loadNetworks();
  }, []);

  async function invokeAirtimeCash(body) {
    const { data, error } = await supabase.functions.invoke('airtime-to-cash', {
      body,
    });

    if (error) {
      let message = error?.message || 'Unable to process request.';

      try {
        if (error.context) {
          const errorBody = await error.context.json();

          message = errorBody?.error || errorBody?.message || message;

          const enhancedError = new Error(message);
          enhancedError.data = errorBody;

          throw enhancedError;
        }
      } catch (contextError) {
        if (contextError?.data) {
          throw contextError;
        }
      }

      throw new Error(message);
    }

    if (data?.error) {
      const enhancedError = new Error(data.error);
      enhancedError.data = data;

      throw enhancedError;
    }

    return data;
  }

  async function loadNetworks() {
    try {
      setLoadingNetworks(true);
      setErrorMessage('');

      const result = await invokeAirtimeCash({ action: 'get_rates' });

      const liveNetworks = Array.isArray(result?.networks)
        ? result.networks
        : [];

      const liveRate = Number(result?.customer_rate);

      if (!Number.isFinite(liveRate) || liveRate < 1 || liveRate > 100) {
        throw new Error('Unable to load the current conversion rate.');
      }

      setCustomerRate(liveRate);
      setNetworks(liveNetworks);

      if (liveNetworks.length > 0) {
        setNetworkId(String(liveNetworks[0].network_id));
      }
    } catch (error) {
      console.error('Airtime-to-Cash networks error:', error);

      setErrorMessage(error?.message || 'Unable to load supported networks.');
    } finally {
      setLoadingNetworks(false);
    }
  }

  async function requestOtp(e) {
    e.preventDefault();

    if (loading) return;

    const cleanPhone = phone.replace(/\D/g, '');

    if (!networkId) {
      setErrorMessage('Please select a supported network.');
      return;
    }

    if (cleanPhone.length !== 11 || !cleanPhone.startsWith('0')) {
      setErrorMessage('Enter a valid 11-digit Nigerian phone number.');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await invokeAirtimeCash({
        action: 'request_otp',
        phone: cleanPhone,
        network_id: Number(networkId),
      });

      if (!result?.transaction_id || !result?.session_data) {
        throw new Error('Provider did not return a valid conversion session.');
      }

      setTransactionId(result.transaction_id);

      setSessionData(result.session_data);

      setSuccessMessage(result?.message || 'OTP sent successfully.');

      setStep(2);
    } catch (error) {
      console.error('Airtime-to-Cash OTP request error:', error);

      setErrorMessage(error?.message || 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();

    if (loading) return;

    const cleanOtp = otp.replace(/\D/g, '');

    if (cleanOtp.length !== expectedOtpLength) {
      setErrorMessage(
        `Enter the ${expectedOtpLength}-digit OTP sent to your phone.`
      );
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await invokeAirtimeCash({
        action: 'verify_otp',
        transaction_id: transactionId,
        otp: cleanOtp,
        session_data: sessionData,
      });

      if (!result?.session_data) {
        throw new Error('Provider did not return a valid conversion session.');
      }

      const balance = Number(result?.airtime_balance);

      if (!Number.isFinite(balance) || balance <= 0) {
        throw new Error('Invalid airtime balance returned by provider.');
      }

      setSessionData(result.session_data);

      setAirtimeBalance(balance);

      setSuccessMessage(result?.message || 'OTP verified successfully.');

      setStep(3);
    } catch (error) {
      console.error('Airtime-to-Cash OTP verification error:', error);

      setErrorMessage(error?.message || 'Unable to verify OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function convertAirtime(e) {
    e.preventDefault();

    if (loading) return;

    const conversionAmount = Number(amount);

    if (!Number.isFinite(conversionAmount) || conversionAmount < 50) {
      setErrorMessage('Minimum conversion amount is ₦50.');
      return;
    }

    if (
      airtimeBalance !== null &&
      conversionAmount > Number(airtimeBalance)
    ) {
      setErrorMessage(
        `Maximum available airtime is ₦${Number(
          airtimeBalance
        ).toLocaleString()}.`
      );
      return;
    }

    if (!/^\d{4}$/.test(sharePin)) {
      setErrorMessage('Enter your valid 4-digit Share & Sell PIN.');
      return;
    }

    setShowConvertConfirm(true);
  }

  async function confirmAirtimeConversion() {
    setShowConvertConfirm(false);

    const conversionAmount = Number(amount);

    try {
      setLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await invokeAirtimeCash({
        action: 'convert',
        transaction_id: transactionId,
        amount: conversionAmount,
        share_pin: sharePin,
        session_data: sessionData,
        // The server refuses (before touching the provider) if the rate changed meanwhile.
        expected_customer_rate: customerRate,
      });

      if (result?.reconciliation) {
        setSharePin('');

        setErrorMessage(
          result?.error ||
            'Your conversion is being verified. Do not retry this transaction.'
        );

        setStep(4);
        return;
      }

      if (!result?.success) {
        throw new Error(result?.error || 'Airtime conversion failed.');
      }

      setSharePin('');

      setSuccessMessage(
        result?.message ||
          `Conversion successful. ₦${Number(
            result?.customer_credit || expectedCash
          ).toLocaleString()} has been credited to your ASARTUN Wallet.`
      );

      setStep(4);
    } catch (error) {
      console.error('Airtime-to-Cash conversion error:', error);

      // The administrator changed the rate while this screen was open. Nothing was sent
      // to the provider, so show the new rate and let the customer confirm again.
      if (error?.data?.rate_changed) {
        const newRate = Number(error.data.customer_rate);

        if (Number.isFinite(newRate) && newRate >= 1 && newRate <= 100) {
          setCustomerRate(newRate);
        }

        setErrorMessage(error.message);
        return;
      }

      const reconciliation = error?.data?.reconciliation === true;

      if (reconciliation) {
        setSharePin('');

        setErrorMessage(
          error?.message ||
            'Your conversion is being verified. Do not retry this transaction.'
        );

        setStep(4);
        return;
      }

      setErrorMessage(error?.message || 'Unable to convert airtime.');
    } finally {
      setLoading(false);
    }
  }

  function restartConversion() {
    setTransactionId('');
    setSessionData('');
    setOtp('');
    setAirtimeBalance(null);
    setAmount('');
    setSharePin('');
    setErrorMessage('');
    setSuccessMessage('');
    setStep(1);
  }

  return (
    <div>
      <div className="section-title">
        <div>
          <h2>Airtime to Cash</h2>
          <p>Convert supported airtime to your ASARTUN Wallet</p>
        </div>
      </div>

      <div
        className="form-card"
        style={{
          maxWidth: '620px',
          margin: '0 auto',
        }}
      >
        {errorMessage && (
          <div
            className="notice"
            style={{
              marginBottom: '16px',
            }}
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            style={{
              padding: '12px 14px',
              marginBottom: '16px',
              borderRadius: '12px',
              background: '#eaf7ee',
              border: '1px solid #b7ddc1',
              color: '#174f2a',
              fontWeight: 600,
            }}
          >
            {successMessage}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={requestOtp}>
            <label>Network</label>

            <select
              value={networkId}
              onChange={(e) => setNetworkId(e.target.value)}
              disabled={loadingNetworks || loading}
              required
            >
              {loadingNetworks && <option value="">Loading networks...</option>}

              {!loadingNetworks && networks.length === 0 && (
                <option value="">No network available</option>
              )}

              {networks.map((item) => (
                <option key={item.network_id} value={item.network_id}>
                  {item.network}
                </option>
              ))}
            </select>

            <label>Phone Number</label>

            <input
              type="tel"
              inputMode="numeric"
              placeholder="08012345678"
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))
              }
              disabled={loading}
              required
            />

            <button
              type="submit"
              className="primary"
              disabled={
                loading ||
                loadingNetworks ||
                !networkId ||
                customerRate === null
              }
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verifyOtp}>
            <p>
              Enter the {expectedOtpLength}-digit OTP sent for{' '}
              <strong>{phone}</strong>.
            </p>

            <label>OTP</label>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={`Enter ${expectedOtpLength}-digit OTP`}
              value={otp}
              onChange={(e) =>
                setOtp(
                  e.target.value.replace(/\D/g, '').slice(0, expectedOtpLength)
                )
              }
              disabled={loading}
              required
            />

            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={convertAirtime}>
            <div
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: '#ffffff',
                color: 'var(--asartun-green-dark)',
                marginBottom: '16px',
                border: '1px solid var(--asartun-border)',
              }}
            >
              <small
                style={{
                  color: 'var(--asartun-green-dark)',
                  fontWeight: 600,
                }}
              >
                Available Airtime
              </small>

              <div
                style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  marginTop: '4px',
                  color: 'var(--asartun-green-dark)',
                }}
              >
                ₦{Number(airtimeBalance || 0).toLocaleString()}
              </div>
            </div>

            <label>Airtime Amount</label>

            <input
              type="number"
              min="50"
              max={airtimeBalance || undefined}
              step="1"
              placeholder="1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
              required
            />

            {numericAmount >= 50 && (
              <div
                style={{
                  padding: '16px',
                  margin: '14px 0 18px',
                  borderRadius: '14px',
                  background: 'var(--asartun-green)',
                  color: '#fff',
                }}
              >
                <small style={{ opacity: 0.85 }}>You Will Receive</small>

                <div
                  style={{
                    fontSize: '26px',
                    fontWeight: 800,
                    margin: '4px 0',
                  }}
                >
                  ₦{expectedCash.toLocaleString()}
                </div>

                <small>Rate: {customerRate}%</small>
              </div>
            )}

            <label>Share & Sell PIN</label>

            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              placeholder="4-digit PIN"
              value={sharePin}
              onChange={(e) =>
                setSharePin(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              disabled={loading}
              required
            />

            <p
              style={{
                fontSize: '13px',
                color: '#ffffff',
                opacity: 0.9,
              }}
            >
              Your Share & Sell PIN is used only to complete this conversion and
              is not saved by ASARTUN.
            </p>

            <button
              type="submit"
              className="primary"
              disabled={
                loading ||
                numericAmount < 50 ||
                sharePin.length !== 4 ||
                customerRate === null
              }
            >
              {loading ? 'Converting...' : 'Convert Airtime'}
            </button>
          </form>
        )}

        {step === 4 && (
          <div>
            <button
              type="button"
              className="primary"
              onClick={restartConversion}
            >
              New Conversion
            </button>
          </div>
        )}

        {showConvertConfirm && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              zIndex: 9999,
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '420px',
                background: '#ffffff',
                borderRadius: '18px',
                padding: '24px',
                boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
              }}
            >
              <h3
                style={{
                  marginTop: 0,
                  color: 'var(--asartun-green-dark)',
                }}
              >
                Confirm Airtime Conversion
              </h3>

              <p
                style={{
                  color: 'var(--asartun-green-dark)',
                }}
              >
                Please confirm the transaction details before continuing.
              </p>

              <div
                style={{
                  background: 'var(--asartun-green)',
                  color: '#ffffff',
                  padding: '16px',
                  borderRadius: '14px',
                  margin: '18px 0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <span>Airtime Amount</span>
                  <strong>₦{Number(amount).toLocaleString()}</strong>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <span>You Will Receive</span>
                  <strong>₦{expectedCash.toLocaleString()}</strong>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>Rate</span>
                  <strong>{customerRate}%</strong>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowConvertConfirm(false)}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px solid var(--asartun-green)',
                    background: '#ffffff',
                    color: 'var(--asartun-green-dark)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmAirtimeConversion}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'var(--asartun-green-dark)',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? 'Please wait...' : 'Confirm Conversion'}
                </button>
              </div>
            </div>
          </div>
        )}

        {loading && <AsartunLoader message="Processing your request..." />}
      </div>
    </div>
  );
}
