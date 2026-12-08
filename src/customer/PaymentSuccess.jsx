import { Wallet } from 'lucide-react';
import React from 'react';

export function PaymentSuccess({ onHome }) {
  return (
    <div className="form-wrap">
      <div className="section-title">
        <Wallet />

        <div>
          <h2>Payment Verification</h2>
          <p>
            Flutterwave has returned you to ASARTUN.
          </p>
        </div>
      </div>

      <div className="form-card">
        <div className="payment-summary">
          <small>Payment status</small>
          <strong>Verification in progress</strong>
        </div>

        <p className="form-note">
          ASARTUN is verifying your payment securely
          with Flutterwave. Your wallet will be
          updated automatically after verification.
        </p>

        <button
          className="primary full"
          onClick={onHome}
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
