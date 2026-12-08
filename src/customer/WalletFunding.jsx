import React, { useState } from 'react';
import { supabase } from '../supabase';
import { Wallet } from 'lucide-react';

export function WalletFunding({ onBack, onNotice }) {
  const [amount, setAmount] = useState('');
  const [paying, setPaying] = useState(false);
  const [transferReference, setTransferReference] = useState('');
const [transferNote, setTransferNote] = useState('');
const [manualSubmitting, setManualSubmitting] = useState(false);
const [manualSuccess, setManualSuccess] = useState(null);

const [manualIdempotencyKey, setManualIdempotencyKey] = useState(
  () => crypto.randomUUID()
);

  const MINIMUM_FUNDING = 500;
  const MAXIMUM_AUTOMATIC_FUNDING = 20000;
  const MINIMUM_FUNDING_FEE = 50;
  const FUNDING_FEE_PERCENT = 0.03;

  const numericAmount = Number(amount || 0);

  const percentageFee =
    numericAmount > 0
      ? numericAmount * FUNDING_FEE_PERCENT
      : 0;

  const fundingFee =
    numericAmount > 0
      ? Math.max(
          MINIMUM_FUNDING_FEE,
          Math.ceil(percentageFee)
        )
      : 0;

  const totalPayable =
    numericAmount > 0
      ? numericAmount + fundingFee
      : 0;

  const requiresManualFunding =
    numericAmount > MAXIMUM_AUTOMATIC_FUNDING;

  const isBelowMinimum =
    numericAmount > 0 &&
    numericAmount < MINIMUM_FUNDING;

  async function startPayment() {
    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < MINIMUM_FUNDING
    ) {
      onNotice(
        `Please enter an amount of at least ₦${MINIMUM_FUNDING.toLocaleString()}.`
      );
      return;
    }

    if (
      numericAmount >
      MAXIMUM_AUTOMATIC_FUNDING
    ) {
      onNotice(
        `Amounts above ₦${MAXIMUM_AUTOMATIC_FUNDING.toLocaleString()} require Manual Funding.`
      );
      return;
    }

    setPaying(true);
    onNotice('');

    try {
      const { data, error } =
        await supabase.functions.invoke(
          'create-flutterwave-payment',
          {
            body: {
              amount: numericAmount
            }
          }
        );

      if (error) {
        throw new Error(
          error.message ||
          'Unable to start payment.'
        );
      }

      if (data?.manualFundingRequired) {
        throw new Error(
          data?.error ||
          'Please use Manual Funding for this amount.'
        );
      }

      if (
        !data?.success ||
        !data?.checkoutUrl
      ) {
        throw new Error(
          data?.error ||
          'Flutterwave did not return a checkout URL.'
        );
      }

      window.location.href =
        data.checkoutUrl;
    } catch (error) {
      console.error(
        'Wallet funding error:',
        error
      );

      onNotice(
        error.message ||
        'Unable to start payment.'
      );

      setPaying(false);
    }
  }
  async function submitManualFunding() {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount < 25000) {
    onNotice('Manual funding is available from ₦25,000.');
    return;
  }

  if (!transferReference.trim()) {
    onNotice('Please enter your bank transfer reference.');
    return;
  }

  try {
    setManualSubmitting(true);
    setManualSuccess(null);

    const {
      data: sessionData,
      error: sessionError,
    } = await supabase.auth.getSession();

    if (
      sessionError ||
      !sessionData?.session
    ) {
      throw new Error(
        'Your session has expired. Please log in again.'
      );
    }

    const {
      data,
      error,
    } = await supabase.functions.invoke(
      'submit-manual-funding',
      {
        body: {
          amount: numericAmount,
          transfer_reference:
            transferReference.trim(),
          transfer_note:
            transferNote.trim() || null,
          idempotency_key:
            manualIdempotencyKey,
        },
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        data?.error ||
          'Unable to submit manual funding request.'
      );
    }

    setManualSuccess(data.request);

    onNotice(
      'Manual funding request submitted. Waiting for admin approval.'
    );

    setTransferReference('');
    setTransferNote('');

    setManualIdempotencyKey(
      crypto.randomUUID()
    );
  } catch (error) {
    console.error(
      'Manual funding submission error:',
      error
    );

    onNotice(
      error?.message ||
        'Manual funding request failed.'
    );
  } finally {
    setManualSubmitting(false);
  }
}

  return (
    <div className="form-wrap">
      <div className="section-title">
        <Wallet />

        <div>
          <h2>Fund Wallet</h2>

          <p>
            Add money securely through Flutterwave.
          </p>
        </div>
      </div>

      <div className="form-card">
        <label>
          Wallet Amount

          <input
            type="number"
            min={MINIMUM_FUNDING}
            max={MAXIMUM_AUTOMATIC_FUNDING}
            step="100"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value)
            }
            placeholder="Enter amount, e.g. 1000"
            disabled={paying}
          />
        </label>

        <div className="payment-summary">
          <div>
            <small>Amount to fund</small>

            <strong>
              ₦
              {Number(
                numericAmount || 0
              ).toLocaleString()}
            </strong>
          </div>

          <div>
            <small>Funding charge</small>

            <strong>
              ₦
              {Number(
                fundingFee || 0
              ).toLocaleString()}
            </strong>
          </div>

          <div>
            <small>Total payable</small>

            <strong>
              ₦
              {Number(
                totalPayable || 0
              ).toLocaleString()}
            </strong>
          </div>
        </div>

        {isBelowMinimum && (
          <p
            className="form-note"
            style={{ color: 'crimson' }}
          >
            Minimum automatic funding is
            {' '}
            ₦
            {MINIMUM_FUNDING.toLocaleString()}.
          </p>
        )}

       {requiresManualFunding && (
  <div
    className="payment-summary"
    style={{ marginTop: '12px' }}
  >
    <strong>
      Manual Funding Required
    </strong>

    <small>
      Automatic funding is limited to
      {' '}
      ₦
      {MAXIMUM_AUTOMATIC_FUNDING.toLocaleString()}.
      Please use Manual Funding for larger amounts.
    </small>

    <label style={{ marginTop: '12px' }}>
      Transfer Reference

      <input
        type="text"
        value={transferReference}
        onChange={(e) =>
          setTransferReference(e.target.value)
        }
        placeholder="Enter bank transfer reference"
        disabled={manualSubmitting}
      />
    </label>

    <label style={{ marginTop: '10px' }}>
      Transfer Note

      <input
        type="text"
        value={transferNote}
        onChange={(e) =>
          setTransferNote(e.target.value)
        }
        placeholder="Optional note"
        disabled={manualSubmitting}
      />
    </label>

    <button
      type="button"
      className="primary full"
      style={{ marginTop: '12px' }}
      onClick={submitManualFunding}
      disabled={
        manualSubmitting ||
        !transferReference.trim()
      }
    >
      {manualSubmitting
        ? 'Submitting...'
        : 'Submit Manual Funding Request'}
    </button>

    {manualSuccess && (
      <div style={{ marginTop: '12px' }}>
        <strong>
          Funding Request Submitted
        </strong>

        <p>
          Amount: ₦
          {Number(
            manualSuccess.amount
          ).toLocaleString()}
        </p>

        <p>
          Status: {manualSuccess.status}
        </p>

        <p>
          Reference: {manualSuccess.reference}
        </p>
      </div>
    )}
  </div>
)}

        {!requiresManualFunding && (
          <p className="form-note">
            Funding charge is 3% with a
            minimum charge of ₦50.
          </p>
        )}

        <button
          className="primary full"
          onClick={startPayment}
          disabled={
            paying ||
            !numericAmount ||
            isBelowMinimum ||
            requiresManualFunding
          }
        >
          {paying
            ? 'Connecting to Flutterwave...'
            : requiresManualFunding
            ? 'Use Manual Funding'
            : `Pay ₦${Number(
                totalPayable || 0
              ).toLocaleString()}`}
        </button>

        <button
          className="smallbtn"
          style={{
            width: '100%',
            marginTop: '10px'
          }}
          onClick={onBack}
          disabled={paying}
        >
          Back to Dashboard
        </button>

        <p className="form-note">
          You will be redirected to
          Flutterwave to complete your
          payment securely.
        </p>
      </div>
    </div>
  );
}
