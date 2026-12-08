import React from 'react';
import { TransactionPinCard } from './settings/TransactionPinCard';
import { TelegramLinkCard } from './settings/TelegramLinkCard';
import { TelegramPinCard } from './settings/TelegramPinCard';

export function SettingsPage({
  registerTransactionPasskey
}) {
  return (
    <div>
      <div className="section-title">
        <div>
          <h2>Settings & Security</h2>
          <p>
            Manage your account security and transaction authorization.
          </p>
        </div>
      </div>
      <div
  className="form-card"
  style={{ marginTop: '16px' }}
>
  <h3>Biometric Payments</h3>

  <p className="muted">
    Set up fingerprint or device passkey to securely
    authorize Data, Airtime, NIN and BVN transactions.
  </p>

  <button
    type="button"
    className="primary"
    onClick={async () => {
      const result =
        await registerTransactionPasskey();

      if (result?.success) {
        window.alert(
          'Biometric payment authorization is ready.'
        );
      } else {
        window.alert(
          result?.error ||
          'Unable to set up biometric payments.'
        );
      }
    }}
  >
    Set Up Biometric Payments
  </button>
</div>

      <TransactionPinCard />
       <TelegramLinkCard />
       <TelegramPinCard />


    </div>
  );
}
