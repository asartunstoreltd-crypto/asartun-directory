import { Capacitor } from '@capacitor/core';
import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { FormCard } from '../components/ui';

         
 export function IdentityService({
  type,
  onSuccess
}) {
  const isNativeApp = Capacitor.isNativePlatform();
  const isInstalledPWA =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  const useSecureKeypad = isNativeApp || isInstalledPWA;

  const isNin = type === 'nin';

  const tiers = isNin
    ? [
        { value: 'premium', label: 'Premium Slip' },
        { value: 'standard', label: 'Standard Slip' },
        { value: 'regular', label: 'Regular Slip' },
        { value: 'vnin', label: 'VNIN Slip' },
        { value: 'basic', label: 'Basic Slip' }
      ]
    : [
        { value: 'premium', label: 'Premium Slip' },
        { value: 'standard', label: 'Standard Slip' }
      ];

  const [tier, setTier] = useState('premium');
  const [identifier, setIdentifier] = useState('');
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);

  const [prices, setPrices] = useState({});
  const [pricesLoading, setPricesLoading] = useState(true);

  const [transactionPin, setTransactionPin] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [identityAlert, setIdentityAlert] = useState(null);

  const productCode = `${type}\_${tier}`;

  const currentPrice =
    Number(prices[productCode] || 0);

  useEffect(() => {
    loadIdentityPrices();
  }, [type]);

  useEffect(() => {
    setTier('premium');
    setIdentifier('');
    setResult(null);
    setTransactionPin('');
    setShowPinModal(false);
    setPendingRequest(null);
    setIdentityAlert(null);
  }, [type]);

  function showIdentityAlert(
    title,
    message,
    alertType = 'error'
  ) {
    setIdentityAlert({
      title,
      message,
      type: alertType
    });
  }

  async function loadIdentityPrices() {
    try {
      setPricesLoading(true);

      const codes = tiers.map(
        item => `${type}\_${item.value}`
      );

      const { data, error } = await supabase
        .from('service_products')
        .select(
          'code, selling_price, active'
        )
        .in('code', codes);

      if (error) {
        throw error;
      }

      const priceMap = {};

      (data || []).forEach(item => {
        if (item.active !== false) {
          priceMap[item.code] =
            Number(item.selling_price || 0);
        }
      });

      setPrices(priceMap);
    } catch (error) {
      console.error(
        'Identity price loading error:',
        error
      );

      showIdentityAlert(
        'Unable to Load Prices',
        'Unable to load current service prices.'
      );
    } finally {
      setPricesLoading(false);
    }
  }

  function downloadPdf() {
    const base64 =
      result?.data?.pdf_base64;

    if (!base64) {
      showIdentityAlert(
        'PDF Unavailable',
        'PDF was not returned by provider.'
      );
      return;
    }

    try {
      const cleanBase64 =
        base64.includes(',')
          ? base64.split(',').pop()
          : base64;

      const binary =
        atob(cleanBase64);

      const bytes =
        new Uint8Array(binary.length);

      for (
        let i = 0;
        i < binary.length;
        i++
      ) {
        bytes[i] =
          binary.charCodeAt(i);
      }

      const blob = new Blob(
        [bytes],
        {
          type: 'application/pdf'
        }
      );

      const url =
        URL.createObjectURL(blob);

      const link =
        document.createElement('a');

      link.href = url;

      link.download =
        `${isNin ? 'NIN' : 'BVN'}-${tier}-slip.pdf`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

    } catch (error) {
      console.error(
        'PDF download error:',
        error
      );

      showIdentityAlert(
        'Download Failed',
        'Unable to download PDF.'
      );
    }
  }

  async function prepareIdentityRequest() {
    setResult(null);

    const cleanIdentifier =
      identifier.replace(/\D/g, '');

    if (cleanIdentifier.length !== 11) {
      showIdentityAlert(
        `Invalid ${isNin ? 'NIN' : 'BVN'}`,
        `${
          isNin ? 'NIN' : 'BVN'
        } must be exactly 11 digits.`
      );
      return;
    }

    setProcessing(true);

    try {
      const { data: product, error: priceError } =
        await supabase
          .from('service_products')
          .select(
            'code, selling_price, active'
          )
          .eq('code', productCode)
          .maybeSingle();

      if (priceError) {
        throw priceError;
      }

      if (!product || product.active === false) {
        showIdentityAlert(
          'Service Unavailable',
          'This service is currently unavailable.'
        );
        return;
      }

      const latestPrice =
        Number(
          product.selling_price || 0
        );

      if (
        !Number.isFinite(latestPrice) ||
        latestPrice <= 0
      ) {
        showIdentityAlert(
          'Invalid Service Price',
          'The current service price is invalid.'
        );
        return;
      }

      setPrices(prev => ({
        ...prev,
        [productCode]: latestPrice
      }));

      setPendingRequest({
        identifier: cleanIdentifier,
        price: latestPrice,
        idempotencyKey:
          crypto.randomUUID()
      });

      setTransactionPin('');
      setShowPinModal(true);

    } catch (error) {
      console.error(
        'Identity preparation error:',
        error
      );

      showIdentityAlert(
        'Unable to Prepare Request',
        error?.message ||
          'Unable to prepare this verification request.'
      );
    } finally {
      setProcessing(false);
    }
  }

  async function verifyIdentity() {
    if (!pendingRequest) {
      showIdentityAlert(
        'Request Missing',
        'Verification request details are missing.'
      );
      return;
    }



    if (processing) {
      return;
    }

    setProcessing(true);
    setResult(null);

    try {
      const { data, error } =
        await supabase.functions.invoke(
          'verify-identity-slip',
          {
            body: {
              service: type,
              tier,
              identifier:
                pendingRequest.identifier,
              idempotency_key:
                pendingRequest.idempotencyKey,
              transaction_pin:
                transactionPin
            }
          }
        );

      if (error) {
        let errorBody = null;
        let errorMessage =
          error.message ||
          'Unable to complete verification.';

        try {
          if (error.context) {
            errorBody =
              await error.context.json();

            errorMessage =
              errorBody?.error ||
              errorBody?.message ||
              errorMessage;
          }
        } catch {
          // Keep original error message.
        }

        if (errorBody?.pin_not_set === true) {
          setShowPinModal(false);
          setTransactionPin('');

          showIdentityAlert(
            'Transaction PIN Not Set',
            'Go to More > Settings & Security and create your Transaction PIN first.'
          );
          return;
        }

        if (
          errorBody?.pin_locked === true ||
          errorBody?.locked === true
        ) {
          setShowPinModal(false);
          setTransactionPin('');

          showIdentityAlert(
            'Transaction PIN Locked',
            errorMessage ||
              'Transaction PIN is temporarily locked. Please try again later.'
          );
          return;
        }

        if (errorBody?.pin_required === true) {
          const attemptsRemaining =
            errorBody?.attempts_remaining;

          setTransactionPin('');

          showIdentityAlert(
            'Incorrect Transaction PIN',
            Number.isInteger(attemptsRemaining)
              ? `The PIN you entered is incorrect. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining.`
              : (errorMessage ||
                  'The Transaction PIN you entered is incorrect.')
          );
          return;
        }

        if (errorBody?.refunded === true) {
          setShowPinModal(false);
          setTransactionPin('');
          setPendingRequest(null);

          showIdentityAlert(
            'Verification Refunded',
            errorMessage ||
              'Verification failed and your wallet has been refunded.',
            'warning'
          );
          return;
        }

        if (errorBody?.restricted === true) {
          setShowPinModal(false);
          setTransactionPin('');

          showIdentityAlert(
            'Account Restricted',
            errorMessage ||
              'Your account is currently restricted. Please contact ASARTUN Support.'
          );
          return;
        }

        if (
          errorBody?.pending === true ||
          errorBody?.reconciliation_required === true
        ) {
          setShowPinModal(false);
          setTransactionPin('');

          showIdentityAlert(
            'Verification Processing',
            errorMessage ||
              'This verification is awaiting provider confirmation. Please do not retry yet.',
            'warning'
          );
          return;
        }

        setShowPinModal(false);
        setTransactionPin('');

        showIdentityAlert(
          'Verification Failed',
          errorMessage
        );
        return;
      }

      if (data?.pending === true) {
        setShowPinModal(false);
        setTransactionPin('');

        showIdentityAlert(
          'Verification Processing',
          data?.error ||
            data?.message ||
            'This verification is still processing. Please do not retry yet.',
          'warning'
        );
        return;
      }

      if (data?.refunded === true) {
        setShowPinModal(false);
        setTransactionPin('');
        setPendingRequest(null);

        showIdentityAlert(
          'Verification Refunded',
          data?.error ||
            data?.message ||
            'Verification failed and your wallet has been refunded.',
          'warning'
        );
        return;
      }

      if (!data?.success) {
        setShowPinModal(false);
        setTransactionPin('');

        showIdentityAlert(
          'Verification Failed',
          data?.error ||
            data?.message ||
            'Verification failed.'
        );
        return;
      }

      setShowPinModal(false);
      setTransactionPin('');
      setPendingRequest(null);

      setResult(data);

      showIdentityAlert(
        'Verification Successful',
        `${
          isNin ? 'NIN' : 'BVN'
        } verification completed successfully.`,
        'success'
      );

      if (onSuccess) {
        await onSuccess();
      }

      await loadIdentityPrices();

    } catch (error) {
      console.error(
        'Identity verification error:',
        error
      );

      setShowPinModal(false);
      setTransactionPin('');

      showIdentityAlert(
        'Unable to Complete Verification',
        error?.message ||
          'Unable to complete verification.'
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <>
      {identityAlert && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 20000,
            background: 'rgba(0, 0, 0, 0.48)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div
            className="form-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="identity-alert-title"
            style={{
              width: '100%',
              maxWidth: '420px',
              margin: 0,
              textAlign: 'center'
            }}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                margin: '0 auto 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: 700,
                background:
                  identityAlert.type === 'success'
                    ? 'rgba(11, 74, 53, 0.10)'
                    : identityAlert.type === 'warning'
                      ? 'rgba(122, 75, 0, 0.10)'
                      : 'rgba(139, 30, 30, 0.10)'
              }}
            >
              {identityAlert.type === 'success'
                ? '✓'
                : identityAlert.type === 'warning'
                  ? '!'
                  : '×'}
            </div>

            <h3 id="identity-alert-title">
              {identityAlert.title}
            </h3>

            <p
              style={{
                margin: 0,
                lineHeight: 1.6
              }}
            >
              {identityAlert.message}
            </p>

            <button
              type="button"
              className="primary full"
              style={{
                marginTop: '18px'
              }}
              onClick={() =>
                setIdentityAlert(null)
              }
            >
              OK
            </button>
          </div>
        </div>
      )}

      {showPinModal && pendingRequest && (
        <div
          className="purchase-modal-backdrop"
          role="presentation"
          style={{ zIndex: 15000 }}
        >
          <div
            className="purchase-modal purchase-preview"
            role="dialog"
            aria-modal="true"
            aria-labelledby="identity-pin-title"
            style={{
              maxWidth: '390px',
              textAlign: 'center'
            }}
          >
            <h3 id="identity-pin-title">
              Confirm {isNin ? 'NIN' : 'BVN'} Verification
            </h3>

            <div className="purchase-row">
              <span>Slip Type</span>
              <strong>
                {
                  tiers.find(
                    item => item.value === tier
                  )?.label
                }
              </strong>
            </div>

            <div className="purchase-row">
              <span>
                {isNin ? 'NIN' : 'BVN'}
              </span>

              <strong>
                {pendingRequest.identifier}
              </strong>
            </div>

            <div className="purchase-row">
              <span>Amount</span>

              <strong>
                ₦
                {pendingRequest.price.toLocaleString(
                  'en-NG'
                )}
              </strong>
            </div>

            {!useSecureKeypad && (
              <label style={{ display: 'block', marginTop: '16px', textAlign: 'left' }}>
                Transaction PIN
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={transactionPin}
                  onChange={e => {
                    setTransactionPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  }}
                  placeholder="••••"
                  autoFocus
                  disabled={processing}
                  style={{
                    textAlign: 'center',
                    fontSize: '24px',
                    letterSpacing: '10px',
                    marginTop: '6px'
                  }}
                />
              </label>
            )}
            {useSecureKeypad && (
              <>
                <p className="muted" style={{ marginTop: '16px' }}>
                  Enter your 4-digit Transaction PIN
                </p>
                <div style={{
                  display: 'flex', justifyContent: 'center', gap: '14px',
                  marginTop: '22px', marginBottom: '20px'
                }}>
                  {[0, 1, 2, 3].map(index => (
                    <span key={index} style={{
                      width: '13px', height: '13px', borderRadius: '50%',
                      border: '2px solid var(--asartun-green)',
                      background: index < transactionPin.length
                        ? 'var(--asartun-green)' : '#ffffff'
                    }} />
                  ))}
                </div>
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '10px', maxWidth: '290px', margin: '0 auto 20px'
                }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((digit, index) => (
                    <button
                      key={index}
                      type="button"
                      disabled={processing || digit === ''}
                      onClick={() => {
                        if (digit === '⌫') {
                          setTransactionPin(current => current.slice(0, -1));
                        } else {
                          setTransactionPin(current => (current + String(digit)).slice(0, 4));
                        }
                      }}
                      style={{
                        height: '54px', borderRadius: '15px',
                        border: '1px solid var(--asartun-border)',
                        background: '#ffffff', color: 'var(--asartun-green-dark)',
                        fontSize: '21px', fontWeight: 700,
                        cursor: digit === '' ? 'default' : 'pointer'
                      }}
                    >
                      {digit}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div
              style={{
                display: 'flex',
                gap: '10px',
                marginTop: '20px'
              }}
            >
              <button
                type="button"
                className="smallbtn"
                style={{ flex: 1 }}
                disabled={processing}
                onClick={() => {
                  setShowPinModal(false);
                  setTransactionPin('');
                  setPendingRequest(null);
                }}
              >
                Cancel
              </button>


 <button
                type="button"
                className="primary"
                style={{ flex: 1 }}
                disabled={
                  processing ||
                  transactionPin.length !== 4
                }
                onClick={verifyIdentity}
              >
                {processing
                  ? 'please wait...'
                  : 'Authorize'}
              </button>

            </div>
            
          </div>
        </div>
      )}

      <FormCard
        title={
          isNin
            ? 'NIN Services'
            : 'BVN Services'
        }
      >
        <label>
          Slip Type

          <select
            value={tier}
            onChange={e => {
              setTier(e.target.value);
              setResult(null);
              setPendingRequest(null);
              setShowPinModal(false);
              setTransactionPin('');
            }}
            disabled={pricesLoading || processing}
          >
            {tiers.map(item => {
              const code =
                `${type}\_${item.value}`;

              const price =
                Number(
                  prices[code] || 0
                );

              return (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                  {price > 0
                    ? ` - ₦${price.toLocaleString(
                        'en-NG'
                      )}`
                    : ''}
                </option>
              );
            })}
          </select>
        </label>

        <label>
          {isNin
            ? 'NIN Number'
            : 'BVN Number'}

          <input
            type="text"
            inputMode="numeric"
            maxLength={11}
            value={identifier}
            onChange={e => {
              setIdentifier(
                e.target.value.replace(
                  /\D/g,
                  ''
                )
              );

              setResult(null);
              setPendingRequest(null);
              setShowPinModal(false);
              setTransactionPin('');
            }}
            placeholder={`Enter 11-digit ${
              isNin ? 'NIN' : 'BVN'
            }`}
            disabled={processing}
          />
        </label>

        {currentPrice > 0 && (
          <p>
            Price:{' '}
            <strong>
              ₦
              {currentPrice.toLocaleString(
                'en-NG'
              )}
            </strong>
          </p>
        )}

        <button
          className="primary full"
          type="button"
          onClick={prepareIdentityRequest}
          disabled={
            processing ||
            pricesLoading ||
            currentPrice <= 0
          }
        >
          {processing
            ? 'Checking...'
            : `Verify ${
                isNin ? 'NIN' : 'BVN'
              }`}
        </button>

        {result?.data && (
          <div className="purchase-preview">
            <h3>
              Verification Successful
            </h3>

            <p>
              Your verification was completed
              successfully.
            </p>

            {result?.data?.pdf_base64 ? (
              <button
                type="button"
                className="primary full"
                onClick={downloadPdf}
                style={{
                  marginTop: '12px'
                }}
              >
                Download PDF Slip
              </button>
            ) : (
              <p className="muted">
                PDF was not returned by provider.
              </p>
            )}
          </div>
        )}
      </FormCard>
    </>
  );
}
