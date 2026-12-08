import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { downloadReceipt } from '../lib/receipt';
import { Receipt } from 'lucide-react';

export function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(true);
  const [transactionError, setTransactionError] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedTransaction, setSelectedTransaction] =
    useState(null);

  useEffect(() => {
    loadTransactions();
  }, []);

  async function downloadIdentityDocument(transaction) {
    try {
      const { data, error } =
        await supabase.functions.invoke(
          'download-identity-document',
          {
            body: {
              request_id: transaction.id
            }
          }
        );

      if (error) {
        throw error;
      }

      if (
        !data?.success ||
        !data?.download_url
      ) {
        throw new Error(
          data?.error ||
          'Unable to prepare document download.'
        );
      }

      window.location.href =
        data.download_url;

    } catch (error) {
      console.error(
        'Identity document download error:',
        error
      );

      alert(
        error.message ||
        'Unable to download document.'
      );
    }
  }

  async function loadTransactions() {
    setTransactionLoading(true);
    setTransactionError('');

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error('You are not logged in.');
      }

      const [
        ordersResult,
        walletResult,
        identityResult,
        airtimeCashResult
      ] = await Promise.all([
        supabase
          .from('orders')
          .select(`
            id,
            order_type,
            network,
            phone,
            amount,
            status,
            reference,
            provider_reference,
            created_at
          `)
          .eq('user_id', user.id),

        supabase
          .from('wallet_transactions')
          .select(`
            id,
            type,
            amount,
            status,
            reference,
            description,
            created_at
          `)
          .eq('user_id', user.id),

        supabase
          .from('identity_requests')
          .select(`
            id,
            user_id,
            service,
            tier,
            product_code,
            amount,
            provider_cost,
            profit,
            provider_code,
            provider_reference,
            status,
            document_path,
            document_name,
            created_at
          `)
          .eq('user_id', user.id),

        supabase
          .from('airtime_cash_transactions')
          .select(`
            id,
            phone,
            network,
            amount,
            customer_rate,
            customer_credit,
            status,
            provider_transaction_id,
            created_at,
            completed_at
          `)
          .eq('user_id', user.id)
      ]);

      if (ordersResult.error) {
        throw ordersResult.error;
      }

      if (walletResult.error) {
        throw walletResult.error;
      }

      if (identityResult.error) {
        throw identityResult.error;
      }

      if (airtimeCashResult.error) {
        throw airtimeCashResult.error;
      }

      const orders = (ordersResult.data || []).map(
        order => ({
          ...order,
          source: 'order',
          transaction_type:
            order.order_type || 'order',
          description: null
        })
      );

      const walletTransactions =
        (walletResult.data || [])
          .filter(transaction => {
            const reference =
              String(transaction.reference || '');

            // Data/Airtime purchase accounting entries
            // are represented by their order receipt instead.
            if (
              reference.startsWith('ASARTUN-DATA-') ||
              reference.startsWith('REFUND-ASARTUN-DATA-') ||
              reference.startsWith('ASARTUN-AIRTIME-') ||
              reference.startsWith('REFUND-ASARTUN-AIRTIME-')
            ) {
              return false;
            }

            // Airtime-to-Cash wallet credits
            // are represented by their main transaction record.
            if (
              reference.toUpperCase().startsWith('AIRTIME-CASH-')
            ) {
              return false;
            }

            return true;
          })
          .map(transaction => ({
            ...transaction,
            source: 'wallet',
            transaction_type:
              transaction.type || 'wallet',
            network: null,
            phone: null,
            provider_reference: null
          }));

      const identityTransactions =
        (identityResult.data || []).map(
          item => ({
            id: item.id,
            source: 'identity',
            transaction_type:
              `${(item.service || 'identity').toUpperCase()} ${
                item.tier || ''
              }`.trim(),
            network:
              item.provider_code || null,
            phone: null,
            amount:
              item.amount || 0,
            status:
              item.status,
            reference:
              item.provider_reference ||
              item.product_code ||
              item.id,
            provider_reference:
              item.provider_reference || null,
            description:
              item.product_code || null,
            document_path:
              item.document_path || null,
            document_name:
              item.document_name || null,
            created_at:
              item.created_at
          })
        );

      // Airtime-to-Cash transactions
      const airtimeCashTransactions =
        (airtimeCashResult.data || []).map(item => {
          const status = String(
            item.status || ''
          ).toLowerCase();

          const isSuccessful = [
            'success',
            'successful',
            'completed'
          ].includes(status);

          return {
            id: item.id,
            source: 'airtime_cash',
            transaction_type: 'Airtime to Cash',
            network: item.network || null,
            phone: item.phone || null,

            amount: isSuccessful
              ? Number(item.customer_credit || 0)
              : Number(item.amount || 0),

            airtime_amount:
              Number(item.amount || 0),

            customer_rate:
              item.customer_rate,

            customer_credit:
              item.customer_credit,

            status: item.status,

            reference:
              `AIRTIME-CASH-${item.id}`,

            provider_reference:
              item.provider_transaction_id || null,

            description:
              'Airtime-to-Cash Conversion',

            created_at:
              item.created_at,

            completed_at:
              item.completed_at
          };
        });

      const combined = [
        ...orders,
        ...walletTransactions,
        ...identityTransactions,
        ...airtimeCashTransactions
      ].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

      setTransactions(combined);

    } catch (error) {
      console.error(
        'Transaction loading error:',
        error
      );

      setTransactionError(
        error.message ||
        'Unable to load transactions.'
      );

    } finally {
      setTransactionLoading(false);
    }
  }

  function formatMoney(amount) {
    return (
      '₦' +
      Number(amount || 0).toLocaleString(
        'en-NG',
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      )
    );
  }

  function formatDate(date) {
    if (!date) return '-';

    return new Date(date).toLocaleString(
      'en-NG',
      {
        dateStyle: 'medium',
        timeStyle: 'short'
      }
    );
  }

  function maskPhone(phone) {
    if (!phone) return '-';

    if (phone.length < 8) {
      return phone;
    }

    return (
      phone.slice(0, 4) +
      '****' +
      phone.slice(-3)
    );
  }

  function displayType(type) {
    if (!type) return 'TRANSACTION';

    return String(type)
      .replace(/_/g, ' ')
      .toUpperCase();
  }

  function downloadTransactionReceipt() {
    if (!selectedTransaction) return;
    downloadReceipt(selectedTransaction).catch(() => alert('Unable to generate receipt.'));
  }

  const filteredTransactions =
    filter === 'all'
      ? transactions
      : transactions.filter(transaction => {
          const status = String(
            transaction.status || ''
          ).toLowerCase();

          if (filter === 'pending') {
            return [
              'pending',
              'otp_pending',
              'otp_sent',
              'otp_verified',
              'reconciliation'
            ].includes(status);
          }

          return status === filter;
        });

  const filters = [
    'all',
    'success',
    'pending',
    'processing',
    'failed',
    'refunded',
    'reversed'
  ];

  return (
    <div>
      <div className="section-title">
        <Receipt />

        <div>
          <h2>Transactions</h2>

          <p>
            View your ASARTUN transactions,
            wallet funding and service orders.
          </p>
        </div>
      </div>

      <div className="transaction-toolbar">
        <div className="transaction-filters">
          {filters.map(status => (
            <button
              key={status}
              className={
                filter === status
                  ? 'smallbtn active-filter'
                  : 'smallbtn'
              }
              onClick={() =>
                setFilter(status)
              }
            >
              {status.charAt(0).toUpperCase() +
                status.slice(1)}
            </button>
          ))}
        </div>

        <button
          className="smallbtn"
          onClick={loadTransactions}
          disabled={transactionLoading}
        >
          {transactionLoading
            ? 'Refreshing...'
            : 'Refresh'}
        </button>
      </div>

      {transactionError && (
        <div className="notice">
          {transactionError}
        </div>
      )}

      {transactionLoading ? (
        <div className="form-card">
          <p>Loading transactions...</p>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="form-card">
          <p>
            No{' '}
            {filter === 'all'
              ? ''
              : filter}{' '}
            transactions found.
          </p>
        </div>
      ) : (
        <div className="transaction-list">
          {filteredTransactions.map(
            transaction => (
              <div
                className="transaction-card"
                key={`${transaction.source}-${transaction.id}`}
                onClick={() => setSelectedTransaction(transaction)}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSelectedTransaction(transaction);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <div className="transaction-top">

                  <div>
                    <strong>
                      {displayType(
                        transaction.transaction_type
                      )}
                    </strong>

                    <small>
                      {transaction.source === 'wallet'
                        ? transaction.description ||
                          'Wallet transaction'
                        : transaction.source === 'airtime_cash'
                          ? transaction.phone || '-'
                          : transaction.network || '-'}
                    </small>
                  </div>

                  <span
                    className={`transaction-status status-${transaction.status?.toLowerCase()}`}
                  >
                    {transaction.status}
                  </span>
                </div>

                <div className="transaction-amount">
                  {transaction.source === 'wallet' &&
                  transaction.type === 'funding'
                    ? '+ '
                    : ''}
                  {formatMoney(
                    transaction.amount
                  )}
                </div>

                <div className="transaction-details">
                  {(
                    transaction.source === 'order' ||
                    transaction.source === 'airtime_cash'
                  ) && (
                    <div>
                      <small>Phone</small>

                      <span>
                        {maskPhone(
                          transaction.phone
                        )}
                      </span>
                    </div>
                  )}

                  {transaction.source === 'identity' &&
                    transaction.status === 'success' &&
                    transaction.document_path && (
                      <button
                        type="button"
                        className="smallbtn"
                        onClick={() =>
                          downloadIdentityDocument(transaction)
                        }
                      >
                        Download Again
                      </button>
                    )}

                  <div>
                    <small>
                      ASARTUN Reference
                    </small>

                    <span>
                      {transaction.reference}
                    </span>
                  </div>

                  {transaction.provider_reference && (
                    <div>
                      <small>
                        Provider Reference
                      </small>

                      <span>
                        {
                          transaction.provider_reference
                        }
                      </span>
                    </div>
                  )}

                  {transaction.source === 'wallet' &&
                    transaction.description && (
                      <div>
                        <small>
                          Description
                        </small>

                        <span>
                          {
                            transaction.description
                          }
                        </span>
                      </div>
                    )}

                  <div>
                    <small>Date</small>

                    <span>
                      {formatDate(
                        transaction.created_at
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {selectedTransaction && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 9999
          }}
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '430px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: '18px',
              padding: '24px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.25)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Receipt Header */}
            <div
              style={{
                textAlign: 'center',
                borderBottom: '1px solid var(--asartun-border)',
                paddingBottom: '16px',
                marginBottom: '18px'
              }}
            >
              <h2
                style={{
                  margin: 0,
                  color: 'var(--asartun-green-dark)'
                }}
              >
                ASARTUN STORE LIMITED
              </h2>

              <p
                style={{
                  margin: '6px 0 0',
                  color: 'var(--asartun-muted)',
                  fontWeight: 600
                }}
              >
                Transaction Receipt
              </p>
            </div>

            {/* Status */}
            <div
              style={{
                textAlign: 'center',
                marginBottom: '20px'
              }}
            >
              <strong
                className={`transaction-status status-${selectedTransaction.status?.toLowerCase()}`}
                style={{
                  display: 'inline-block',
                  padding: '8px 14px'
                }}
              >
                {selectedTransaction.status?.toUpperCase()}
              </strong>
            </div>

            {/* Receipt Details */}
            <div className="transaction-details">
              <div>
                <small>Service</small>
                <span>
                  {displayType(
                    selectedTransaction.transaction_type
                  )}
                </span>
              </div>

              {selectedTransaction.network && (
                <div>
                  <small>Network</small>
                  <span>
                    {selectedTransaction.network}
                  </span>
                </div>
              )}

              {(
                selectedTransaction.source === 'order' ||
                selectedTransaction.source === 'airtime_cash'
              ) &&
                selectedTransaction.phone && (
                  <div>
                    <small>Beneficiary</small>
                    <span style={{ fontWeight: 800 }}>
                      {selectedTransaction.phone}
                    </span>
                  </div>
                )}

              {selectedTransaction.source === 'airtime_cash' && (
                <>
                  <div>
                    <small>Airtime Amount</small>
                    <span>
                      {formatMoney(
                        selectedTransaction.airtime_amount
                      )}
                    </span>
                  </div>

                  <div>
                    <small>Customer Rate</small>
                    <span>
                      {Number(
                        selectedTransaction.customer_rate || 0
                      )}%
                    </span>
                  </div>

                  <div>
                    <small>Amount Credited</small>
                    <span style={{ fontWeight: 800 }}>
                      {selectedTransaction.customer_credit != null
                        ? formatMoney(
                            selectedTransaction.customer_credit
                          )
                        : 'Awaiting completion'}
                    </span>
                  </div>
                </>
              )}

              <div>
                <small>Amount</small>
                <span style={{ fontWeight: 800 }}>
                  {formatMoney(
                    selectedTransaction.amount
                  )}
                </span>
              </div>

              <div>
                <small>Reference</small>
                <span
                  style={{
                    wordBreak: 'break-all'
                  }}
                >
                  {selectedTransaction.reference}
                </span>
              </div>

              <div>
                <small>Date</small>
                <span>
                  {formatDate(
                    selectedTransaction.created_at
                  )}
                </span>
              </div>

              {selectedTransaction.source === 'order' &&
                selectedTransaction.status?.toLowerCase() ===
                  'refunded' && (
                  <div>
                    <small>Refund</small>
                    <span>
                      Returned to ASARTUN Wallet
                    </span>
                  </div>
                )}
            </div>

            <p
              style={{
                textAlign: 'center',
                margin: '22px 0 6px',
                color: 'var(--asartun-muted)',
                fontSize: '13px'
              }}
            >
              Thank you for using ASARTUN.
            </p>

            <div
              style={{
                display: 'flex',
                gap: '10px',
                marginTop: '16px'
              }}
            >
              <button
                type="button"
                className="primary"
                style={{ flex: 1 }}
                onClick={downloadTransactionReceipt}
              >
                Download Receipt
              </button>

              <button
                type="button"
                className="smallbtn"
                style={{ flex: 1 }}
                onClick={() =>
                  setSelectedTransaction(null)
                }
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
