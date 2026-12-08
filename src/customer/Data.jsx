import { Capacitor } from '@capacitor/core';
import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import { Fingerprint, Wifi } from 'lucide-react';
import { AsartunLoader } from '../components/AsartunLoader';
import { FormCard, Select } from '../components/ui';
import { ReceiptActions } from '../components/ReceiptActions';
import { useReceipt } from '../lib/receipt';
import { RecentNumbers } from '../components/RecentNumbers';
import { useRecentNumbers } from '../lib/recentNumbers';

  export function Data({
  authorizeTransactionWithPasskey,
  hasBiometricPasskey,
}) {
  const isNativeApp = Capacitor.isNativePlatform();

const isInstalledPWA =
  window.matchMedia(
    '(display-mode: standalone)'
  ).matches ||
  window.navigator.standalone === true;

const useSecureKeypad =
  isNativeApp || isInstalledPWA;
  const networks = [
    'MTN',
    'AIRTEL',
    'GLO',
    '9MOBILE'
  ];

  // Prefix detection is advisory: ported numbers may use a different network.
  const networkPrefixes = {
  MTN: [
    '0803', '0806', '0703', '0706', '0810',
    '0813', '0814', '0816', '0903', '0906',
    '0913', '0916'
  ],
  AIRTEL: [
    '0802', '0808', '0708', '0812',
    '0901', '0902', '0907', '0912', 
    '0701', '0702', '0904'
  ],
  GLO: [
    '0805', '0807', '0811', '0815',
    '0905', '0915', '0705'
  ],
  '9MOBILE': [
    '0809', '0817', '0818', '0908', '0909'
  ]
};


function detectNetwork(value) {
  const digits = value.replace(/\D/g, '');
  const localNumber = digits.startsWith('234')
    ? '0' + digits.slice(3)
    : digits;

  if (localNumber.length < 4) return null;

  const prefix = localNumber.slice(0, 4);

  return (
    Object.keys(networkPrefixes).find(
      key => networkPrefixes[key].includes(prefix)
    ) || null
  );
}
  function detectPhoneNetwork(value) {
    const digits = String(value || '').replace(/\D/g, '');
    const local = digits.startsWith('234') ? '0' + digits.slice(3) : digits;
    if (local.length < 4) return null;
    return Object.keys(networkPrefixes).find(key =>
      networkPrefixes[key].some(prefix => local.startsWith(prefix))
    ) || null;
  }
  const [network, setNetwork] = useState('MTN');
  const [phone, setPhone] = useState('');
  const [networkManuallySelected, setNetworkManuallySelected] = useState(false);
  const [plans, setPlans] = useState([]);
  const [dataType, setDataType] = useState('SME');
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [dataError, setDataError] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);
  const [dataAlert, setDataAlert] = useState(null);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [checkingPurchase, setCheckingPurchase] = useState(false);
  const [purchasePreview, setPurchasePreview] = useState(null);
  const [purchasing, setPurchasing] = useState(false);
  const [purchaseMessage, setPurchaseMessage] = useState('');
  const [purchaseSuccess, setPurchaseSuccess] = useState(null);

  // Receipt image, prepared automatically as soon as the purchase succeeds.
  const receiptTransaction = useMemo(
    () =>
      purchaseSuccess
        ? {
            transaction_type: 'data',
            source: 'order',
            status: 'success',
            network: purchaseSuccess.network,
            phone: purchaseSuccess.phone,
            amount: purchaseSuccess.amount,
            reference: purchaseSuccess.reference,
            created_at: new Date().toISOString(),
          }
        : null,
    [purchaseSuccess]
  );
  const receipt = useReceipt(receiptTransaction);
  // Numbers already bought for on this device; suggested only, never auto-filled.
  const recentNumbers = useRecentNumbers('data');
  const [transactionPin, setTransactionPin] = useState('');
   
const [manualNetworkSelection, setManualNetworkSelection] =
  useState(false);

function handlePhoneChange(value) {
  setPhone(value);
  setPurchasePreview(null);
  setPurchaseMessage('');

  // An goge lambar: ba da damar auto detection.
  if (!value.replace(/\D/g, '')) {
    setManualNetworkSelection(false);
    return;
  }

  // Customer ya riga ya zabi network da kansa.
  if (manualNetworkSelection) return;

  const detected = detectNetwork(value);

  if (detected && detected !== network) {
    setNetwork(detected);
  }
}

function handleNetworkChange(value) {
  setManualNetworkSelection(true);
  setNetwork(value);
  setSelectedPlan(null);
  setPurchasePreview(null);
}
  useEffect(() => {
  if (!dataError) return;

  const timer = setTimeout(() => {
    setDataError('');
  }, 4000);

  return () => clearTimeout(timer);
}, [dataError]);
useEffect(() => {
  if (!purchaseMessage) return;

  const timer = setTimeout(() => {
    setPurchaseMessage('');
  }, 4000);

  return () => clearTimeout(timer);
}, [purchaseMessage]);
  useEffect(() => {
    loadDataPlans();
    setSelectedPlan(null);
    setPurchasePreview(null);
    setPurchaseMessage('');
    setTransactionPin('');
    setDataType('SME');
  }, [network]);

 
async function loadDataPlans() {
  setLoadingPlans(true);
  setDataError('');

  try {
    // Only active data providers can supply customer plans.
    const { data: providers, error: providerError } = await supabase
      .from('service_providers')
      .select('id')
      .eq('active', true)
      .eq('supports_data', true);

    if (providerError) throw providerError;

    const activeProviderIds = (providers || []).map(p => p.id);
    if (activeProviderIds.length === 0) {
      setPlans([]);
      return;
    }

    // Read the existing admin family/network switches.
    const { data: controls, error: controlsError } = await supabase
      .from('provider_data_family_controls')
      .select('provider_id, family, network, active')
      .in('provider_id', activeProviderIds);

    if (controlsError) throw controlsError;

    const { data, error } = await supabase
      .from('data_plans')
      .select(`
        id,
        network,
        name,
        family,
        validity,
        selling_price,
        provider_id
      `)
      .eq('active', true)
      .eq('network', network)
      .in('provider_id', activeProviderIds)
      .order('selling_price', { ascending: true });

    if (error) throw error;

    // Database stores e.g. CORPORATE_GIFTING while plans may use spaces.
    const normalizeFamily = value => String(value || 'OTHER')
      .trim().toUpperCase().replace(/\s+/g, '_');
    const normalizeNetwork = value => String(value || '')
      .trim().toUpperCase();

    const availablePlans = (data || []).filter(plan => {
      const family = normalizeFamily(plan.family);
      const planNetwork = normalizeNetwork(plan.network);
      return !(controls || []).some(control =>
        control.provider_id === plan.provider_id &&
        normalizeFamily(control.family) === family &&
        control.active === false &&
        (control.network == null ||
          normalizeNetwork(control.network) === planNetwork)
      );
    });

    setPlans(availablePlans);
  } catch (error) {
    console.error('Load data plans error:', error);
    setDataError(
      'Unable to load available data plans. Please try again.'
    );
    setPlans([]);
  } finally {
    setLoadingPlans(false);
  }
}

  // Separate Corporate Gifting from ordinary Gifting, and SME2 from SME.
  function getPlanType(plan) {
    const name = String(plan.name || '').toUpperCase();
    if (name.includes('CORPORATE') || name.includes('COOPERATE')) return 'CORPORATE';
    if (name.includes('SME2')) return 'SME2';
    if (name.includes('SME')) return 'SME';
    if (name.includes('GIFTING')) return 'GIFTING';
    return 'OTHER';
  }

  const typeOrder = ['SME', 'GIFTING', 'CORPORATE', 'SME2', 'OTHER'];
  const availableTypes = typeOrder.filter(type =>
    plans.some(plan => getPlanType(plan) === type)
  );
  const visibleType = availableTypes.includes(dataType)
    ? dataType
    : availableTypes[0];
  const visiblePlans = plans.filter(plan => getPlanType(plan) === visibleType);
  const typeLabels = {
    SME: 'SME',
    GIFTING: 'Gifting',
    CORPORATE: 'Corporate Gifting',
    SME2: 'SME2',
    OTHER: 'Other'
  };
async function selectPlan(plan) {
  setSelectedPlan(plan);
  setPurchasePreview(null);
  setPurchaseMessage('');
  setDataError('');
  setTransactionPin('');
  setShowPinModal(false);

  await checkPurchase(plan);
}
  function showDataAlert(
    title,
    message,
    type = 'error'
  ) {
    setDataAlert({
      title,
      message,
      type
    });
  }

 async function checkPurchase(planToPurchase = selectedPlan) {
  if (!planToPurchase) {
      showDataAlert(
        'Select a Data Plan',
        'Please select a data plan.'
      );
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');

    if (
      cleanPhone.length !== 11 ||
      !cleanPhone.startsWith('0')
    ) {
      showDataAlert(
        'Invalid Phone Number',
        'Please enter a valid Nigerian phone number.'
      );
      return;
    }

    setCheckingPurchase(true);
    setDataError('');
    setPurchaseMessage('');
    setPurchasePreview(null);

    const { data, error } = await supabase.rpc(
      'prepare_data_purchase',
      {
       p_plan_id: planToPurchase.id,
        p_phone: cleanPhone
      }
    );

    if (error) {
      console.error(
        'Purchase preparation error:',
        error
      );

      showDataAlert(
        'Unable to Prepare Purchase',
        error.message || 'Unable to prepare this data purchase.'
      );
      setCheckingPurchase(false);
      return;
    }

    const originalPrice = Number(data?.original_price);
    const discountAmount = Number(data?.discount_amount);
    const finalAmount = Number(data?.amount);
    const balanceAfter = Number(data?.balance_after);

    const validPricing =
      data?.ready === true &&
      data?.original_price != null &&
      data?.discount_amount != null &&
      data?.amount != null &&
      data?.balance_after != null &&
      Number.isFinite(originalPrice) &&
      Number.isFinite(discountAmount) &&
      Number.isFinite(finalAmount) &&
      Number.isFinite(balanceAfter) &&
      originalPrice > 0 &&
      discountAmount >= 0 &&
      finalAmount > 0 &&
      Math.abs(
        originalPrice - discountAmount - finalAmount
      ) < 0.001 &&
      balanceAfter >= 0;

    if (!validPricing) {
      showDataAlert(
        'Unable to Confirm Price',
        'The purchase price could not be verified. Please try again.'
      );
      setCheckingPurchase(false);
      return;
    }

    setPurchasePreview({
      ...data,
      original_price: originalPrice,
      discount_amount: discountAmount,
      amount: finalAmount,
      balance_after: balanceAfter,
      idempotency_key: crypto.randomUUID()
    });

    setCheckingPurchase(false);
   
  }
   function handlePurchasePinDigit(digit) {
  if (purchasing) return;

  setTransactionPin(current => {
    if (current.length >= 4) {
      return current;
    }

    return `${current}${digit}`;
  });
}
function handlePurchasePinBackspace() {
  if (purchasing) return;

  setTransactionPin(current =>
    current.slice(0, -1)
  );
}

  async function confirmPurchase(usePinOnly = false) {
    if (!purchasePreview || !selectedPlan) {
      showDataAlert(
        'Purchase Details Missing',
        'Purchase details are missing.'
      );
      return;
    }

    if (purchasing) {
      return;
    }
if (
  usePinOnly &&
  !/^[0-9]{4}$/.test(transactionPin)
) {
  showDataAlert(
    'Transaction PIN Required',
    'Please enter your 4-digit Transaction PIN.'
  );
  return;
}
    

    setPurchasing(true);
    setDataError('');
    setPurchaseMessage('');

    try {
    let biometricAuth = null;
let authorizationToken = null;

if (!usePinOnly) {
  console.log(
    'STARTING DATA BIOMETRIC AUTH'
  );

  biometricAuth =
    await authorizeTransactionWithPasskey(
      'data'
    );

  console.log(
    'DATA BIOMETRIC RESULT:',
    biometricAuth
  );

  authorizationToken =
    biometricAuth?.success
      ? biometricAuth.authorizationToken
      : null;
}
    if (
  !authorizationToken &&
  !/^[0-9]{4}$/.test(transactionPin)
) {
  setTransactionPin('');
  setShowPinModal(true);
  return;
}
      const { data, error } = await supabase.functions.invoke(
  'purchase-data',
  {
    body: {
      plan_id: selectedPlan.id,
      phone: purchasePreview.phone,
      idempotency_key:
        purchasePreview.idempotency_key,

      authorization_token:
        authorizationToken,

      transaction_pin:
        authorizationToken
          ? undefined
          : transactionPin
    }
  }
);

            if (error) {
        console.error(
          'Data purchase error:',
          error
        );

        let errorBody = null;
        let message =
          error.message ||
          'Data purchase failed.';

        try {
          if (error.context) {
            errorBody =
              await error.context.json();

            message =
              errorBody?.message ||
              errorBody?.error ||
              message;
          }
        } catch {
          // Keep original message
        }

        // Transaction PIN is not configured yet.
        if (errorBody?.pin_not_set === true) {
          setTransactionPin('');

          setShowPinModal(false);

          showDataAlert(
            'Transaction PIN Not Set',
            'Go to More > Settings & Security and create your Transaction PIN first.'
          );

          return;
        }

        // Transaction PIN is temporarily locked.
        if (
          errorBody?.pin_locked === true ||
          errorBody?.locked === true
        ) {
          setTransactionPin('');

          setShowPinModal(false);

          showDataAlert(
            'Transaction PIN Locked',
            errorBody?.error ||
              'Transaction PIN is temporarily locked. Please try again later.'
          );

          return;
        }

        // Incorrect Transaction PIN.
        if (errorBody?.pin_required === true) {
          const attemptsRemaining =
            errorBody?.attempts_remaining;

          setTransactionPin('');

          showDataAlert(
            'Incorrect Transaction PIN',
            Number.isInteger(attemptsRemaining)
              ? `The PIN you entered is incorrect. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining.`
              : (errorBody?.error ||
                  'The Transaction PIN you entered is incorrect.')
          );

          return;
        }

        // Provider failed but customer wallet
        // has been refunded successfully.
        if (errorBody?.refunded === true) {
          setShowPinModal(false);

         showDataAlert(
  'Purchase Refunded',
  'Data purchase failed. Your wallet has been refunded successfully. Please check your wallet balance.',
  'warning'
);

          // Important:
          // remove the old idempotency key.
          // Any new attempt must create a fresh preview.
          setPurchasePreview(null);
          setSelectedPlan(null);
          setPhone('');
          setTransactionPin('');

          return;
        }

        // Account blocked/deactivated
        if (errorBody?.restricted === true) {
          setShowPinModal(false);

          showDataAlert(
            'Account Restricted',
            errorBody?.error ||
              'Your account is currently restricted. Please contact ASARTUN Support.'
          );

          return;
        }

        // Refund itself failed:
        // transaction requires admin reconciliation.
        if (
          errorBody?.reconciliation_required ===
          true
        ) {
          setShowPinModal(false);

          showDataAlert(
            'Refund Pending Review',
            'Transaction failed and the wallet refund is awaiting reconciliation. Please do not retry this transaction.'
          );

          return;
        }

        setShowPinModal(false);

        showDataAlert(
          'Data Purchase Failed',
          message
        );
        return;
      }

      console.log(
        'Data purchase response:',
        data
      );

      // SUCCESS
      if (
        data?.success === true &&
        data?.order?.status === 'success'
      ) {
        setShowPinModal(false);
        recentNumbers.remember(purchasePreview?.phone || phone);
        setPurchaseSuccess({
          network:
            data.order?.network ||
            data.network ||
            purchasePreview.network ||
            selectedPlan.network,

          plan:
            data.plan_name ||
            purchasePreview.plan_name ||
            selectedPlan.name,

          phone:
            data.order?.phone ||
            data.phone ||
            purchasePreview.phone,
             
          amount:
            data.order?.amount ??
            data.amount ??
            purchasePreview.amount ??
            selectedPlan.selling_price,

          original_price:
            data.order?.original_price ??
            data.original_price ??
            purchasePreview.original_price,

          discount_amount:
            data.order?.discount_amount ??
            data.discount_amount ??
            purchasePreview.discount_amount,

          reference:
            data.order?.reference ||
            data.reference ||
            data.order_reference ||
            data.transaction_reference ||
            data.order?.provider_reference ||
            data.provider_reference ||
            '-'
        });

        setPurchasePreview(null);
        setSelectedPlan(null);
        setPhone('');
        setTransactionPin('');

        return;
      }

      // UNCERTAIN / PROCESSING
      if (data?.pending === true) {
        setShowPinModal(false);

        showDataAlert(
          'Transaction Processing',
          data.message ||
            'Transaction is still processing. Please do not retry yet.',
          'warning'
        );

        return;
      }

      // REFUNDED
      if (data?.refunded === true) {
        setShowPinModal(false);

       showDataAlert(
  'Purchase Refunded',
  'Data purchase failed. Your wallet has been refunded successfully. Please check your wallet balance.',
  'warning'
);

        setPurchasePreview(null);
        setSelectedPlan(null);
        setPhone('');
        setTransactionPin('');

        return;
      }

      // Anything else must NOT be treated as success
      setShowPinModal(false);

      showDataAlert(
        'Data Purchase Failed',
        data?.message ||
          data?.error ||
          'Data purchase failed.'
      );
   
    } catch (error) {
      console.error(
        'Confirm purchase error:',
        error
      );
      

      setShowPinModal(false);

      showDataAlert(
        'Unable to Complete Purchase',
        error instanceof Error
          ? error.message
          : 'Unable to complete purchase.'
      );
    } finally {
      setPurchasing(false);
    }
  }

  function money(value) {
    return (
      '₦' +
      Number(value || 0).toLocaleString(
        'en-NG',
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      )
    );
  }

  return (
    <>
      {dataAlert && (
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
            aria-labelledby="data-alert-title"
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
                  dataAlert.type === 'warning'
                    ? 'rgba(122, 75, 0, 0.10)'
                    : 'rgba(139, 30, 30, 0.10)'
              }}
            >
              {dataAlert.type === 'warning' ? '!' : '×'}
            </div>

            <h3
              id="data-alert-title"
              style={{ marginBottom: '10px' }}
            >
              {dataAlert.title}
            </h3>

            <p
              style={{
                margin: 0,
                lineHeight: 1.6
              }}
            >
              {dataAlert.message}
            </p>

            <button
              type="button"
              className="primary full"
              style={{ marginTop: '18px' }}
              onClick={() => setDataAlert(null)}
            >
              OK
            </button>
          </div>
        </div>
      )}
{showPinModal && purchasePreview && (
  <div
    className="purchase-modal-backdrop"
    role="presentation"
    style={{ zIndex: 15000 }}
  >
    <div
      className="purchase-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-pin-title"
      style={{
        maxWidth: '380px',
        textAlign: 'center'
      }}
    >
      <h3 id="transaction-pin-title">
        Authorize Purchase
      </h3>

      <p className="muted">
        Enter your 4-digit PIN
      </p>
       {!useSecureKeypad && (
  <input
    type="password"
    inputMode="numeric"
    autoFocus
    maxLength={4}
    value={transactionPin}
    onChange={event => {
      const value = event.target.value
        .replace(/\D/g, '')
        .slice(0, 4);

      setTransactionPin(value);
    }}
    onKeyDown={event => {
      if (
        event.key === 'Enter' &&
        transactionPin.length === 4 &&
        !purchasing
      ) {
        confirmPurchase(true);
      }
    }}
    placeholder="4-digit Transaction PIN"
    style={{
      width: '100%',
      marginTop: '18px',
      textAlign: 'center',
      fontSize: '20px',
      letterSpacing: '8px'
    }}
  />
)}
{useSecureKeypad && (
  <>

      {/* PIN DOTS */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '14px',
          marginTop: '22px',
          marginBottom: '20px'
        }}
      >
        {[0, 1, 2, 3].map(index => (
          <span
            key={index}
            style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              border:
                '2px solid var(--asartun-green)',
              background:
                index < transactionPin.length
                  ? 'var(--asartun-green)'
                  : '#ffffff'
            }}
          />
        ))}
      </div>

      {/* KEYPAD */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(3, minmax(0, 1fr))',
          gap: '10px',
          maxWidth: '290px',
          margin: '0 auto'
        }}
      >
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(
          digit => (
            <button
              key={digit}
              type="button"
              disabled={purchasing}
              onClick={() =>
                handlePurchasePinDigit(
                  String(digit)
                )
              }
              style={{
                height: '54px',
                borderRadius: '15px',
                border:
                  '1px solid var(--asartun-border)',
                background: '#ffffff',
                color:
                  'var(--asartun-green-dark)',
                fontSize: '21px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {digit}
            </button>
          )
        )}

        {/* FINGERPRINT */}
        {hasBiometricPasskey ? (
          <button
            type="button"
            aria-label="Authorize with fingerprint"
            title="Authorize with fingerprint"
            disabled={purchasing}
          onClick={event => {
  event.preventDefault();
  event.stopPropagation();
   confirmPurchase(false);
}}
            style={{
              height: '54px',
              borderRadius: '15px',
              border: 'none',
              background: 'transparent',
              color: 'var(--asartun-green)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <Fingerprint
              size={34}
              strokeWidth={1.8}
            />
          </button>
        ) : (
          <div aria-hidden="true" />
        )}

        {/* ZERO */}
        <button
          type="button"
          disabled={purchasing}
          onClick={() =>
            handlePurchasePinDigit('0')
          }
          style={{
            height: '54px',
            borderRadius: '15px',
            border:
              '1px solid var(--asartun-border)',
            background: '#ffffff',
            color:
              'var(--asartun-green-dark)',
            fontSize: '21px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          0
        </button>

        {/* BACKSPACE */}
        <button
          type="button"
          aria-label="Delete last digit"
          title="Delete last digit"
          disabled={
            purchasing ||
            transactionPin.length === 0
          }
          onClick={handlePurchasePinBackspace}
          style={{
            height: '54px',
            borderRadius: '15px',
            border: 'none',
            background: 'transparent',
            color:
              'var(--asartun-green-dark)',
            fontSize: '27px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          ⌫
        </button>
      </div>
        </>
)}

      {/* ACTIONS */}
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
          disabled={purchasing}
          onClick={() => {
            setShowPinModal(false);
            setTransactionPin('');
          }}
        >
          Cancel
        </button>

       <button
  type="button"
  className="primary"
  style={{ flex: 1 }}
  disabled={
    purchasing ||
    transactionPin.length !== 4
  }
  onClick={() =>
    confirmPurchase(true)
  }
>
  {purchasing
    ? 'Please wait...'
    : 'Authorize'}
</button>
{purchasing && (
  <AsartunLoader message="Processing purchase..." />
)}
      </div>
    </div>
  </div>
)}

      {purchaseSuccess && (
        <div
          className="purchase-modal-backdrop"
          role="presentation"
        >
          <div
            className="purchase-modal purchase-preview"
            role="dialog"
            aria-modal="true"
            aria-labelledby="data-success-title"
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
                fontSize: '26px',
                fontWeight: 700,
                background: 'rgba(11, 74, 53, 0.10)'
              }}
            >
              ✓
            </div>

            <h3
              id="data-success-title"
              style={{ textAlign: 'center' }}
            >
              Data Purchase Successful
            </h3>

            <div className="purchase-row">
              <span>Network</span>
              <strong>{purchaseSuccess.network}</strong>
            </div>

            <div className="purchase-row">
              <span>Plan</span>
              <strong>{purchaseSuccess.plan}</strong>
            </div>

            <div className="purchase-row">
              <span>Phone</span>
              <strong>{purchaseSuccess.phone}</strong>
            </div>

            <div className="purchase-row">
              <span>Amount</span>
              <strong>{money(purchaseSuccess.amount)}</strong>
            </div>

            <div className="purchase-row">
              <span>Reference</span>
              <strong
                style={{
                  overflowWrap: 'anywhere',
                  textAlign: 'right'
                }}
              >
                {purchaseSuccess.reference}
              </strong>
            </div>

            <ReceiptActions receipt={receipt} />

            <button
              type="button"
              className="primary full"
              style={{ marginTop: '16px' }}
              onClick={() => setPurchaseSuccess(null)}
            >
              OK
            </button>
          </div>
        </div>
      )}

      <FormCard
        title="Buy Data"
        icon={<Wifi />}
      >
        
<Select
  label="Network"
  value={network}
  setValue={handleNetworkChange}
  options={networks}
/>

<label>
  Phone Number
  <input
    value={phone}
    onChange={e => {
      const digitsOnly = e.target.value
        .replace(/\D/g, '')
        .slice(0, 11);

      handlePhoneChange(digitsOnly);
    }}
    placeholder="08012345678"
    inputMode="numeric"
    maxLength={11}
    autoComplete="tel"
  />
</label>
<RecentNumbers
  numbers={recentNumbers.numbers}
  current={phone}
  onPick={number => handlePhoneChange(number)}
  onRemove={recentNumbers.forget}
/>

     

      {loadingPlans ? (
        <p>Loading data plans...</p>
      ) : plans.length === 0 ? (
        <div className="notice">
          No active data plans available for {network}.
        </div>
      ) : (
        <div className="plan-groups">
          <div
            role="group"
            aria-label="Select data type"
            style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}
          >
            {availableTypes.map(type => (
              <button
                type="button"
                key={type}
                aria-pressed={visibleType === type}
                onClick={() => {
                  setDataType(type);
                  setSelectedPlan(null);
                  setPurchasePreview(null);
                  setTransactionPin('');
                  setPurchaseMessage('');
                }}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: visibleType === type ? '2px solid #15803d' : '1px solid #d1d5db',
                  background: visibleType === type ? '#dcfce7' : 'transparent',
                  color: visibleType === type ? '#14532d' : 'inherit',
                  fontWeight: visibleType === type ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                {typeLabels[type]}
              </button>
            ))}
          </div>

          <div className="plan-group">
            <h3 className="plan-group-title">{typeLabels[visibleType]}</h3>
            <div className="plan-grid">
              {visiblePlans.map(plan => (
                <button
                  type="button"
                  className={selectedPlan?.id === plan.id ? 'plan selected-plan' : 'plan'}
                  key={plan.id}
                  onClick={() => selectPlan(plan)}
                >
                  <b>{plan.name}</b>
                  <span>{plan.validity}</span>
                  <strong>{money(plan.selling_price)}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      
{purchasePreview && (
  <div className="purchase-modal-backdrop">
    <div className="purchase-modal purchase-preview">
      <h3>
        Confirm Data Purchase
      </h3>

      <div className="purchase-row">
        <span>Network</span>
        <strong>
          {purchasePreview.network}
        </strong>
      </div>

      <div className="purchase-row">
        <span>Plan</span>
        <strong>
          {purchasePreview.plan_name}
        </strong>
      </div>

      <div className="purchase-row">
        <span>Validity</span>
        <strong>
          {purchasePreview.validity}
        </strong>
      </div>

      <div className="purchase-row">
        <span>Phone</span>
        <strong>
          {purchasePreview.phone}
        </strong>
      </div>

     <div className="purchase-row">
  <span>Original Price</span>
  <strong>
    {money(
      purchasePreview.original_price
    )}
  </strong>
</div>

<div className="purchase-row">
  <span>Discount</span>
  <strong>
    -{money(
      purchasePreview.discount_amount
    )}
  </strong>
</div>

<div className="purchase-row">
  <span>Amount</span>
  <strong>
    {money(
      purchasePreview.amount
    )}
  </strong>
</div>

      <div className="purchase-row">
        <span>
          Wallet Balance
        </span>
        <strong>
          {money(
            purchasePreview.wallet_balance
          )}
        </strong>
      </div>

      <div className="purchase-row">
        <span>
          Balance After
        </span>
        <strong>
          {money(
            purchasePreview.balance_after
          )}
        </strong>
      </div>

      {!purchasePreview.provider_configured && (
        <div className="notice">
          This plan is not yet connected
          to a provider. Purchase is
          currently disabled.
        </div>
      )}
      <button
  className="primary full"
  type="button"
  onClick={event => {
    event.preventDefault();
    event.stopPropagation();
    setTransactionPin('');
    setShowPinModal(true);
  }}
  disabled={
    !purchasePreview.provider_configured ||
    purchasing
  }
>
  {purchasing
    ? 'Please wait...'
    : 'Confirm Purchase'}
</button>

    

      <button
        className="smallbtn full"
        type="button"
        style={{
          marginTop: '8px'
        }}
        onClick={() => {
          setPurchasePreview(null);
          setPurchaseMessage('');
          setTransactionPin('');
          setShowPinModal(false);
        }}
        disabled={purchasing}
      >
        Edit Details
      </button>
    </div>
  </div>
)}
  
</FormCard>
    </>
);
}
