import { Capacitor } from '@capacitor/core';
import React, { useMemo, useState } from 'react';
import { supabase } from '../supabase';
import { Phone } from 'lucide-react';
import { AsartunLoader } from '../components/AsartunLoader';
import { FormCard, Select } from '../components/ui';
import { ReceiptActions } from '../components/ReceiptActions';
import { useReceipt } from '../lib/receipt';

export function Airtime() {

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



  const [network, setNetwork] = useState('MTN');

  const [phone, setPhone] = useState('');

  const [amount, setAmount] = useState();

  const [preview, setPreview] = useState(null);

  const [loadingPreview, setLoadingPreview] = useState(false);

  const [purchasing, setPurchasing] = useState(false);

  const [transactionPin, setTransactionPin] = useState('');

  const [showPinModal, setShowPinModal] = useState(false);

  const [airtimeAlert, setAirtimeAlert] = useState(null);

  const [purchaseSuccess, setPurchaseSuccess] = useState(null);

  // Receipt image, prepared automatically as soon as the purchase succeeds.
  const receiptTransaction = useMemo(
    () =>
      purchaseSuccess
        ? {
            transaction_type: 'airtime',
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



  function showAirtimeAlert(

    title,

    message,

    type = 'error'

  ) {

    setAirtimeAlert({

      title,

      message,

      type

    });

  }



  async function preparePurchase() {

    setPreview(null);

    setPurchaseSuccess(null);



    const cleanPhone =

      phone.replace(/\D/g, '');



    if (

      cleanPhone.length !== 11 ||

      !cleanPhone.startsWith('0')

    ) {

      showAirtimeAlert(

        'Invalid Phone Number',

        'Please enter a valid 11-digit Nigerian phone number.'

      );

      return;

    }



    const numericAmount =

      Number(amount);



    if (

      !Number.isFinite(numericAmount) ||

      numericAmount < 50

    ) {

      showAirtimeAlert(

        'Invalid Airtime Amount',

        'Minimum airtime purchase is ₦50.'

      );

      return;

    }



    setLoadingPreview(true);



    try {

      const { data, error } = await supabase.rpc(

        'prepare_airtime_purchase',

        {

          p_network: network,

          p_phone: cleanPhone,

          p_amount: numericAmount

        }

      );



      if (error) {

        throw error;

      }



      setPreview({

        ...data,

        idempotency_key:

          crypto.randomUUID()

      });

    } catch (error) {

      console.error(

        'Airtime preview error:',

        error

      );



      showAirtimeAlert(

        'Unable to Prepare Purchase',

        error?.message ||

          'Unable to prepare airtime purchase.'

      );

    } finally {

      setLoadingPreview(false);

    }

  }







  async function confirmPurchase(usePinOnly = false) {

    if (!preview) {

      showAirtimeAlert(

        'Purchase Details Missing',

        'Airtime purchase details are missing.'

      );

      return;

    }



    if (purchasing) {

      return;

    }



    if (!/^[0-9]{4}$/.test(transactionPin)) {

      showAirtimeAlert(

        'Transaction PIN Required',

        'Please enter your 4-digit Transaction PIN.'

      );

      return;

    }



    setPurchasing(true);



    try {

      const { data, error } =

        await supabase.functions.invoke(

          'purchase-airtime',

          {

            body: {

              network:

                preview.network || network,

              phone:

                preview.phone ||

                phone.replace(/\D/g, ''),

              airtime_value:

                Number(

                  preview.airtime_value ?? amount

                ),

              amount:

                Number(

                  preview.customer_pay ??

                  preview.amount

                ),

              idempotency_key:

                preview.idempotency_key,

              transaction_pin:

                transactionPin

            }

          }

        );



      if (error) {

        let errorBody = null;

        let message =

          error.message ||

          'Airtime purchase failed.';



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

          // Keep original message.

        }



        if (errorBody?.pin_not_set === true) {

          setShowPinModal(false);

          setTransactionPin('');



          showAirtimeAlert(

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



          showAirtimeAlert(

            'Transaction PIN Locked',

            message ||

              'Transaction PIN is temporarily locked. Please try again later.'

          );

          return;

        }



        if (errorBody?.pin_required === true) {

          const attemptsRemaining =

            errorBody?.attempts_remaining;



          setTransactionPin('');



          showAirtimeAlert(

            'Incorrect Transaction PIN',

            Number.isInteger(attemptsRemaining)

              ? `The PIN you entered is incorrect. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining.`

              : (message ||

                  'The Transaction PIN you entered is incorrect.')

          );

          return;

        }



        if (errorBody?.refunded === true) {

          setShowPinModal(false);

          setTransactionPin('');

          setPreview(null);



          showAirtimeAlert(

            'Purchase Refunded',

            `Airtime purchase failed. Your wallet has been refunded ${formatMoney(

              preview?.amount ?? amount

            )}.`,

            'warning'

          );

          return;

        }



        if (errorBody?.restricted === true) {

          setShowPinModal(false);

          setTransactionPin('');



          showAirtimeAlert(

            'Account Restricted',

            message ||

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



          showAirtimeAlert(

            'Transaction Processing',

            message ||

              'Transaction is awaiting confirmation. Please do not retry yet.',

            'warning'

          );

          return;

        }



        setShowPinModal(false);

        setTransactionPin('');



        showAirtimeAlert(

          'Airtime Purchase Failed',

          message

        );

        return;

      }



      if (data?.pending === true) {

        setShowPinModal(false);

        setTransactionPin('');



        showAirtimeAlert(

          'Transaction Processing',

          data?.message ||

            'Transaction is still processing. Please do not retry yet.',

          'warning'

        );

        return;

      }



      if (data?.refunded === true) {

        setShowPinModal(false);

        setTransactionPin('');

        setPreview(null);



        showAirtimeAlert(

          'Purchase Refunded',

          `Airtime purchase failed. Your wallet has been refunded ${formatMoney(

            preview?.amount ?? amount

          )}.`,

          'warning'

        );

        return;

      }



      if (

        data?.success === true &&

        data?.order?.status === 'success'

      ) {

        setShowPinModal(false);

        setTransactionPin('');



        setPurchaseSuccess({

          network:

            data.order?.network ||

            preview.network ||

            network,

          phone:

            data.order?.phone ||

            preview.phone ||

            phone,

          amount:

            data.order?.amount ??

            preview.customer_pay ??

            preview.amount ??

            amount,

          airtime_value:

            data.airtime_value ??

            preview.airtime_value ??

            amount,

          reference:

            data.order?.reference ||

            data.reference ||

            data.order?.provider_reference ||

            '-'

        });



        setPreview(null);

        setPhone('');

        setAmount(500);



        return;

      }



      setShowPinModal(false);

      setTransactionPin('');



      showAirtimeAlert(

        'Airtime Purchase Failed',

        data?.message ||

          data?.error ||

          'Airtime purchase failed.'

      );

    } catch (error) {

      console.error(

        'Airtime purchase error:',

        error

      );



      setShowPinModal(false);

      setTransactionPin('');



      showAirtimeAlert(

        'Unable to Complete Purchase',

        error?.message ||

          'Unable to complete airtime purchase.'

      );

    } finally {

      setPurchasing(false);

    }

  }



  function formatMoney(value) {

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



  function handleNetworkChange(value) {

    setNetwork(value);

    setPreview(null);

    setShowPinModal(false);

    setTransactionPin('');

  }



  function handlePhoneChange(event) {
    const cleanPhone = event.target.value
      .replace(/\D/g, '')
      .slice(0, 11);

    setPhone(cleanPhone);

    if (cleanPhone.length >= 4) {
      const prefix = cleanPhone.slice(0, 4);
      const detectedNetwork = Object.keys(networkPrefixes).find(
        name => networkPrefixes[name].includes(prefix)
      );
      if (detectedNetwork) {
        setNetwork(detectedNetwork);
      }
    }

    setPreview(null);
    setShowPinModal(false);
    setTransactionPin('');
  }



  function handleAmountChange(event) {

    setAmount(event.target.value);

    setPreview(null);

    setShowPinModal(false);

    setTransactionPin('');

  }



  return (

    <>

      {airtimeAlert && (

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

            aria-labelledby="airtime-alert-title"

            style={{

              width: '100%',

              maxWidth: '420px',

              maxHeight: 'calc(100dvh - 32px)',

              overflowY: 'auto',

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

                  airtimeAlert.type === 'success'

                    ? 'rgba(11, 74, 53, 0.10)'

                    : airtimeAlert.type === 'warning'

                      ? 'rgba(122, 75, 0, 0.10)'

                      : 'rgba(139, 30, 30, 0.10)'

              }}

            >

              {airtimeAlert.type === 'success'

                ? '✓'

                : airtimeAlert.type === 'warning'

                  ? '!'

                  : '×'}

            </div>



            <h3 id="airtime-alert-title">

              {airtimeAlert.title}

            </h3>



            <p

              style={{

                margin: 0,

                lineHeight: 1.6

              }}

            >

              {airtimeAlert.message}

            </p>



            <button

              type="button"

              className="primary full"

              style={{ marginTop: '18px' }}

              onClick={() =>

                setAirtimeAlert(null)

              }

            >

              OK

            </button>

          </div>

        </div>

      )}



      {purchaseSuccess && (

        <div

          className="purchase-modal-backdrop"

          role="presentation"

          style={{

            position: 'fixed',

            inset: 0,

            zIndex: 16000,

            display: 'flex',

            alignItems: 'center',

            justifyContent: 'center',

            padding: '16px'

          }}

        >

          <div

            className="purchase-modal purchase-preview"

            role="dialog"

            aria-modal="true"

            aria-labelledby="airtime-success-title"

            style={{

              width: '100%',

              maxWidth: '420px',

              maxHeight: 'calc(100dvh - 32px)',

              overflowY: 'auto',

              margin: 0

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

                fontSize: '26px',

                fontWeight: 700,

                background: 'rgba(11, 74, 53, 0.10)'

              }}

            >

              ✓

            </div>



            <h3

              id="airtime-success-title"

              style={{ textAlign: 'center' }}

            >

              Airtime Purchase Successful

            </h3>



            <div className="purchase-row">

              <span>Network</span>

              <strong>{purchaseSuccess.network}</strong>

            </div>



            <div className="purchase-row">

              <span>Phone</span>

              <strong>{purchaseSuccess.phone}</strong>

            </div>



            <div className="purchase-row">

              <span>Airtime Value</span>

              <strong>

                {formatMoney(

                  purchaseSuccess.airtime_value ??

                  purchaseSuccess.amount

                )}

              </strong>

            </div>



            <div className="purchase-row">

              <span>You Paid</span>

              <strong>

                {formatMoney(

                  purchaseSuccess.amount

                )}

              </strong>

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

              onClick={() =>

                setPurchaseSuccess(null)

              }

            >

              OK

            </button>

          </div>

        </div>

      )}



      {showPinModal && preview && (

        <div

          className="purchase-modal-backdrop"

          role="presentation"

          style={{

            position: 'fixed',

            inset: 0,

            zIndex: 15000,

            display: 'flex',

            alignItems: 'center',

            justifyContent: 'center',

            padding: '16px'

          }}

        >

          <div

            className="purchase-modal purchase-preview"

            role="dialog"

            aria-modal="true"

            aria-labelledby="airtime-pin-title"

            style={{

              width: '100%',

              maxWidth: '390px',

              maxHeight: 'calc(100dvh - 32px)',

              overflowY: 'auto',

              margin: 0,

              textAlign: 'center'

            }}

          >

            <h3 id="airtime-pin-title">

              Enter Transaction PIN

            </h3>



            <div className="purchase-row">

              <span>Network</span>

              <strong>

                {preview.network}

              </strong>

            </div>



            <div className="purchase-row">

              <span>Phone</span>

              <strong>

                {preview.phone}

              </strong>

            </div>



            <div className="purchase-row">

              <span>Airtime Value</span>

              <strong>

                {formatMoney(

                  preview.airtime_value ?? amount

                )}

              </strong>

            </div>



            <div className="purchase-row">

              <span>You Pay</span>

              <strong>

                {formatMoney(

                  preview.customer_pay ??

                  preview.amount

                )}

              </strong>

            </div>



            <div className="purchase-row">

              <span>You Save</span>

              <strong>

                {formatMoney(

                  preview.customer_savings ?? 0

                )}

              </strong>

            </div>

            {!useSecureKeypad && (

  <input

    type="password"

    inputMode="numeric"

    autoComplete="off"

    maxLength={4}

    value={transactionPin}

   onChange={e => {
      setTransactionPin(
        e.target.value.replace(/\D/g, '').slice(0, 4)
      );
    }}
    placeholder="4-digit Transaction PIN"

    autoFocus

    disabled={purchasing}

    style={{

      width: '100%',

      textAlign: 'center',

      fontSize: '20px',

      letterSpacing: '8px',

      marginTop: '18px'

    }}

  />

)}

{useSecureKeypad && (

  <>



           {/* AIRTIME TRANSACTION PIN DOTS */}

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

        border: '2px solid var(--asartun-green)',

        background:

          index < transactionPin.length

            ? 'var(--asartun-green)'

            : '#ffffff'

      }}

    />

  ))}

</div>

{/* AIRTIME SECURE PIN KEYPAD */}

<div

  style={{

    display: 'grid',

    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',

    gap: '10px',

    maxWidth: '290px',

    margin: '0 auto 20px'

  }}

>

  {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(

    (digit, index) => (

      <button

        key={index}

        type="button"

        disabled={purchasing || digit === ''}

        onClick={() => {

          if (digit === '⌫') {

            setTransactionPin(current => current.slice(0, -1));

          } else {

            setTransactionPin(current =>

              (current + String(digit)).slice(0, 4)

            );

          }

        }}

        style={{

          height: '54px',

          borderRadius: '15px',

          border: '1px solid var(--asartun-border)',

          background: '#ffffff',

          color: 'var(--asartun-green-dark)',

          fontSize: '21px',

          fontWeight: 700,

          cursor: digit === '' ? 'default' : 'pointer'

        }}

      >

                {digit}

      </button>

    )

  )}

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

                onClick={confirmPurchase}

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



      <FormCard

        title="Buy Airtime"

        icon={<Phone />}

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

            type="tel"

            inputMode="numeric"

            placeholder="08012345678"

            value={phone}

            onChange={handlePhoneChange}

            maxLength={11}

          />

        </label>



        <label>

          Amount

          <input

            type="number"

            min="50"

            value={amount}

            onChange={handleAmountChange}

            placeholder="500"

          />

        </label>



        {!preview && (

          <button

            className="primary full"

            type="button"

            onClick={preparePurchase}

            disabled={loadingPreview}

          >

            {loadingPreview

              ? 'Checking...'

              : 'Continue'}

          </button>

        )}



        {preview && (

          <div

            role="presentation"

            style={{

              position: 'fixed',

              inset: 0,

              zIndex: 14000,

              background: 'rgba(0, 0, 0, 0.48)',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'center',

              padding: '16px'

            }}

          >

            <div

              className="purchase-modal purchase-preview"

              role="dialog"

              aria-modal="true"

              aria-labelledby="airtime-preview-title"

              style={{

                width: '100%',

                maxWidth: '420px',

                maxHeight: 'calc(100dvh - 32px)',

                overflowY: 'auto',

                margin: 0

              }}

            >

              <h3

                id="airtime-preview-title"

                style={{ textAlign: 'center' }}

              >

                Confirm Airtime Purchase

              </h3>



              <div className="purchase-row">

                <span>Network</span>

                <strong>

                  {preview.network}

                </strong>

              </div>



              <div className="purchase-row">

                <span>Phone</span>

                <strong>

                  {preview.phone}

                </strong>

              </div>



              <div className="purchase-row">

                <span>Airtime Value</span>

                <strong>

                  {formatMoney(

                    preview.airtime_value ?? amount

                  )}

                </strong>

              </div>



              <div className="purchase-row">

                <span>You Pay</span>

                <strong>

                  {formatMoney(

                    preview.customer_pay ??

                    preview.amount

                  )}

                </strong>

              </div>



              <div className="purchase-row">

                <span>You Save</span>

                <strong>

                  {formatMoney(

                    preview.customer_savings ?? 0

                  )}

                </strong>

              </div>



              <div className="purchase-row">

                <span>Wallet Balance</span>

                <strong>

                  {formatMoney(

                    preview.wallet_balance

                  )}

                </strong>

              </div>



              <div className="purchase-row">

                <span>Balance After</span>

                <strong>

                  {formatMoney(

                    preview.balance_after

                  )}

                </strong>

              </div>



            {!preview.provider_configured && (

              <div

                className="notice"

                style={{ marginTop: '12px' }}

              >

                Airtime provider is not yet

                configured for this network.

              </div>

            )}



            <button

              className="primary full"

              type="button"

              style={{ marginTop: '12px' }}

              disabled={

                !preview.provider_configured ||

                purchasing

              }

              onClick={() => {

                setTransactionPin('');

                setShowPinModal(true);

              }}

            >

              Confirm Purchase

            </button>



            <button

              className="smallbtn full"

              type="button"

              style={{ marginTop: '8px' }}

              disabled={purchasing}

              onClick={() => {

                setPreview(null);

                setShowPinModal(false);

                setTransactionPin('');

              }}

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
