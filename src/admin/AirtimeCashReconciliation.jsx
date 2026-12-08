import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

// Admin section for Airtime-to-Cash transactions that need attention.
// Add this function to main.jsx and render <AirtimeCashReconciliation /> inside the
// admin dashboard, the same way PaymentGatewayManagement is rendered.
// Uses only names that main.jsx already provides: supabase, useState, useEffect.
// Needs the updated airtime-to-cash Edge Function (list_reconciliation,
// settle_reconciliation and close_reconciliation_failed actions). Every action is
// checked as administrator on the server; nothing here can credit a wallet by itself.

export function AirtimeCashReconciliation() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState('');
  const [message, setMessage] = useState('');
  const [inputs, setInputs] = useState({});

  async function callAirtimeCash(body) {
    const { data, error } = await supabase.functions.invoke('airtime-to-cash', {
      body,
    });

    if (error) {
      let text = error?.message || 'Request failed.';

      try {
        if (error.context) {
          const errorBody = await error.context.json();
          text = errorBody?.error || errorBody?.message || text;
        }
      } catch {
        // keep the generic message
      }

      throw new Error(text);
    }

    // The function answers 202 with an "error" text for cases that stay in reconciliation.
    if (data?.error) {
      throw new Error(data.error);
    }

    return data;
  }

  async function loadRows() {
    setLoading(true);

    try {
      const result = await callAirtimeCash({ action: 'list_reconciliation' });
      setRows(Array.isArray(result?.transactions) ? result.transactions : []);
    } catch (error) {
      setMessage(error?.message || 'Unable to load transactions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRows();
  }, []);

  function setInput(id, field, value) {
    setInputs((current) => ({
      ...current,
      [id]: { ...current[id], [field]: value },
    }));
  }

  async function settle(row) {
    const input = inputs[row.id] || {};

    // A row the provider already confirmed keeps its saved reference and credit.
    const providerReference = row.provider_confirmed
      ? String(row.provider_transaction_id)
      : String(input.reference || '').trim();

    const providerCredit = row.provider_confirmed
      ? Number(row.provider_credit)
      : Number(input.credit);

    setMessage('');

    if (!providerReference) {
      setMessage('Enter the provider reference from the Bilalsadasub receipt.');
      return;
    }

    if (!Number.isFinite(providerCredit) || providerCredit <= 0) {
      setMessage('Enter the cash credited by the provider (from the receipt).');
      return;
    }

    if (Number(row.customer_credit) > providerCredit) {
      setMessage(
        'The customer credit is higher than what the provider credited. Do not settle this one.'
      );
      return;
    }

    const confirmed = window.confirm(
      `Credit ₦${Number(row.customer_credit).toLocaleString()} to the customer?\n\n` +
        `Airtime: ₦${Number(row.amount).toLocaleString()} (${row.network})\n` +
        `Provider credited you: ₦${providerCredit.toLocaleString()}\n` +
        `Provider reference: ${providerReference}\n\n` +
        'Only continue if this receipt belongs to this transaction and the reference is not used by another one. This cannot be undone.'
    );

    if (!confirmed) return;

    setWorking(row.id);

    try {
      const result = await callAirtimeCash({
        action: 'settle_reconciliation',
        transaction_id: row.id,
        provider_transaction_id: providerReference,
        provider_credit: providerCredit,
      });

      setMessage(result?.message || 'Transaction settled.');
      await loadRows();
    } catch (error) {
      setMessage(error?.message || 'Unable to settle this transaction.');
    } finally {
      setWorking('');
    }
  }

  async function closeAsNotConverted(row) {
    setMessage('');

    const reason = window.prompt(
      'Close this transaction as NOT converted? No wallet will be credited.\n\n' +
        'Only do this if you checked the Bilalsadasub dashboard and the airtime was NOT converted.\n\n' +
        'Enter the reason (at least 10 characters):'
    );

    if (reason === null) return;

    if (reason.trim().length < 10) {
      setMessage('The reason must be at least 10 characters. Nothing was changed.');
      return;
    }

    setWorking(row.id);

    try {
      const result = await callAirtimeCash({
        action: 'close_reconciliation_failed',
        transaction_id: row.id,
        reason: reason.trim(),
      });

      setMessage(result?.message || 'Transaction closed.');
      await loadRows();
    } catch (error) {
      setMessage(error?.message || 'Unable to close this transaction.');
    } finally {
      setWorking('');
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Airtime to Cash: needs attention</h3>
          <p>
            Conversions whose result is not confirmed yet. Check each one in the
            Bilalsadasub dashboard before you settle or close it.
          </p>
        </div>

        <button
          type="button"
          className="smallbtn"
          onClick={loadRows}
          disabled={loading || Boolean(working)}
        >
          Refresh
        </button>
      </div>

      {message && (
        <div role="status" className="form-card" style={{ marginBottom: 16 }}>
          {message}
        </div>
      )}

      <div className="form-card">
        {loading ? (
          <p>Loading...</p>
        ) : rows.length === 0 ? (
          <p>Nothing needs attention.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Created</th>
                  <th>Network / Phone</th>
                  <th>Airtime</th>
                  <th>Customer gets</th>
                  <th>Status</th>
                  <th>Provider said</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  const input = inputs[row.id] || {};
                  const busy = working === row.id;

                  return (
                    <tr key={row.id}>
                      <td>{new Date(row.created_at).toLocaleString()}</td>

                      <td>
                        <strong>{row.network}</strong>
                        <div className="muted">{row.phone_masked}</div>
                      </td>

                      <td>₦{Number(row.amount || 0).toLocaleString()}</td>

                      <td>
                        ₦{Number(row.customer_credit || 0).toLocaleString()}
                        <div className="muted" style={{ fontSize: 11 }}>
                          rate {row.customer_rate}%
                        </div>
                      </td>

                      <td>
                        {row.status}
                        {row.provider_confirmed && (
                          <div className="muted" style={{ fontSize: 11 }}>
                            provider confirmed
                          </div>
                        )}
                      </td>

                      <td style={{ maxWidth: 220 }}>
                        <span className="muted" style={{ fontSize: 12 }}>
                          {row.reason || '-'}
                        </span>
                      </td>

                      <td style={{ minWidth: 240 }}>
                        {row.status !== 'reconciliation' ? (
                          <span className="muted" style={{ fontSize: 12 }}>
                            Stuck while processing. It cannot be settled here;
                            ask the developer to check it.
                          </span>
                        ) : (
                          <div>
                            {!row.provider_confirmed && (
                              <div>
                                <label>Provider reference</label>
                                <input
                                  type="text"
                                  value={input.reference || ''}
                                  onChange={(event) =>
                                    setInput(row.id, 'reference', event.target.value)
                                  }
                                  placeholder="From the Bilalsadasub receipt"
                                  disabled={busy}
                                />

                                <label style={{ display: 'block', marginTop: 8 }}>
                                  Cash credited by provider (₦)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  step="0.01"
                                  value={input.credit || ''}
                                  onChange={(event) =>
                                    setInput(row.id, 'credit', event.target.value)
                                  }
                                  placeholder="Example: 320"
                                  disabled={busy}
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              className="smallbtn"
                              style={{ marginTop: 8 }}
                              disabled={busy}
                              onClick={() => settle(row)}
                            >
                              {busy ? 'Working...' : 'Settle (credit customer)'}
                            </button>

                            {!row.provider_confirmed && (
                              <button
                                type="button"
                                className="smallbtn"
                                style={{ marginTop: 8, marginLeft: 8 }}
                                disabled={busy}
                                onClick={() => closeAsNotConverted(row)}
                              >
                                Close: not converted
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="muted" style={{ marginTop: 16 }}>
          Settling credits the customer wallet once with the amount saved on the
          transaction, never with the provider amount. Closing is only allowed for
          transactions the provider never confirmed.
        </p>
      </div>
    </div>
  );
}
