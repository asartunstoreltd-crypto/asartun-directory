import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Receipt } from 'lucide-react';
import { getEdgeFunctionErrorMessage } from '../lib/edgeFunctionErrors';

// Which records can be reviewed here: DATA, AIRTIME and NIN/BVN identity requests that are stuck.
// Airtime-to-Cash rows never qualify: their wallet accounting is different (customer is credited,
// never debited) and has its own settle / close actions.
const IDENTITY_RECONCILABLE_STATUSES = ['debited', 'processing', 'reconciliation_required'];

function isReconcilableOrder(order) {
  if (!order || order.is_airtime_cash) return false;

  if (order.is_identity_request) {
    return IDENTITY_RECONCILABLE_STATUSES.includes(order.status);
  }

  const stage = order.response_payload?.stage;

  if (order.order_type === 'data') {
    return order.status === 'processing';
  }

  if (order.order_type === 'airtime') {
    return (
      order.status === 'processing' ||
      (order.status === 'failed' && stage === 'provider_failed_refund_error')
    );
  }

  return false;
}

// Mark as Delivered / Completed is only offered while the service could still be in flight.
// (A failed airtime order whose automatic refund failed can only be refunded.)
function canMarkOrderDelivered(order) {
  if (!isReconcilableOrder(order)) return false;
  return order.is_identity_request ? true : order.status === 'processing';
}

function reconciliationTitle(order) {
  if (order?.is_identity_request) {
    return `${String(order.order_type || 'Identity').toUpperCase()} Verification`;
  }
  return order?.order_type === 'airtime' ? 'Airtime' : 'Data';
}

export function AdminOrdersManagement({ navigateTo }) {

  const [orders, setOrders] = useState([]);

  const [identityRequests, setIdentityRequests] = useState([]);

  const [airtimeCashTransactions, setAirtimeCashTransactions] = useState([]);



  const [loadingOrders, setLoadingOrders] = useState(true);

  const [ordersError, setOrdersError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedAdminOrder, setSelectedAdminOrder] =
    useState(null);



  // Reconciliation states

  const [reconcileOrder, setReconcileOrder] = useState(null);

  const [reconcileReason, setReconcileReason] = useState('');

  const [reconciling, setReconciling] = useState(false);

  const [reconcileMessage, setReconcileMessage] = useState('');

  const [reconcileProviderRef, setReconcileProviderRef] = useState('');

  // 'refund' | 'delivered' | null: in-app confirmation (window.confirm can silently return
  // false in some browsers / WebViews, which made the buttons appear to do nothing).
  const [reconcileConfirm, setReconcileConfirm] = useState(null);

  // Synchronous guard against double clicks (state updates are not instant).
  const reconcileLockRef = React.useRef(false);



  useEffect(() => {

    loadOrders();

  }, []);

  useEffect(() => {

  if (!reconcileMessage) return;



  const timer = setTimeout(() => {

    setReconcileMessage('');

  }, 5000);



  return () => clearTimeout(timer);

}, [reconcileMessage]);



  async function loadOrders() {

    setLoadingOrders(true);

    setOrdersError('');



    try {

    const cols = `
  id, user_id, order_type, network, phone, amount, cost_price, profit,
  status, reference, provider_reference, response_payload,
  main_wallet_debit, bonus_wallet_debit, created_at, updated_at
`;

const [latest, processing, airtimeCash] = await Promise.all([
  supabase.from('orders').select(cols)
    .order('created_at', { ascending: false }).limit(100),
  // All stuck orders, however old, so they can always be reconciled.
  supabase.from('orders').select(cols)
    .eq('status', 'processing')
    .order('created_at', { ascending: false }),
  // Airtime-to-Cash transactions for admin monitoring.
  supabase.from('airtime_cash_transactions').select(`
    id,
    user_id,
    phone,
    network,
    amount,
    provider_credit,
    customer_rate,
    customer_credit,
    profit,
    status,
    provider_transaction_id,
    created_at,
    completed_at
  `).order('created_at', { ascending: false }).limit(100)
]);

if (latest.error) throw latest.error;
if (processing.error) throw processing.error;
if (airtimeCash.error) throw airtimeCash.error;

setAirtimeCashTransactions(airtimeCash.data || []);

const merged = new Map();
[...(processing.data || []), ...(latest.data || [])]
  .forEach(order => merged.set(order.id, order));

setOrders(
  [...merged.values()].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  )
);

    } catch (error) {

      console.error(

        'Admin orders loading error:',

        error

      );



      setOrdersError(

        error?.message ||

        'Unable to load orders.'

      );

    }

    try {

  const { data, error } = await supabase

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

      provider_message,

      response_code,

      status,

      created_at,

      updated_at

    `)

    .order('created_at', {

      ascending: false

    })

    .limit(100);



  if (error) throw error;



  setIdentityRequests(data || []);

} catch (error) {

  console.error(

    'Admin identity requests loading error:',

    error

  );



  setIdentityRequests([]);

}

    finally {

      setLoadingOrders(false);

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



    if (phone.length < 8) return phone;



    return (

      phone.slice(0, 4) +

      '****' +

      phone.slice(-3)

    );

  }



  function openReconciliation(order) {

    if (!isReconcilableOrder(order)) {
      setReconcileMessage(
        'Only processing data or airtime orders can be reconciled here.'
      );

      return;

    }



    setReconcileOrder(order);

    setReconcileReason('');

    setReconcileMessage('');

  }



  function closeReconciliation() {
    if (reconciling) return;

    setReconcileConfirm(null);



    setReconcileOrder(null);

    setReconcileReason('');
    setReconcileProviderRef('');

    setReconcileMessage('');

  }



  function requestConfirmation(kind) {
    if (reconciling || reconcileLockRef.current || !reconcileOrder) return;

    if (reconcileReason.trim().length < 10) {
      setReconcileMessage(
        'Please enter a clear reason of at least 10 characters.'
      );
      return;
    }

    setReconcileMessage('');
    setReconcileConfirm(kind);
  }

  async function confirmDelivered() {
    if (!reconcileOrder || reconcileLockRef.current) return;

    const cleanReason = reconcileReason.trim();

    if (cleanReason.length < 10) {
      setReconcileMessage(
        'Please enter a clear reason of at least 10 characters.'
      );
      return;
    }

    setReconcileConfirm(null);
    reconcileLockRef.current = true;

    setReconciling(true);
    setReconcileMessage('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'admin-confirm-data-delivery',
        {
          body: {
            order_id: reconcileOrder.id,
            reason: cleanReason,
            provider_reference: reconcileProviderRef.trim()
          }
        }
      );

      if (error) {
        console.error('Mark as delivered function error:', error);
        throw error;
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'The order could not be marked as delivered.'
        );
      }

      setReconcileMessage(
        data?.already_completed
          ? 'This order was already successful. Nothing was changed.'
          : 'Order marked as delivered. No refund was made.'
      );

      await loadOrders();

      setTimeout(() => {
        setReconcileOrder(null);
        setReconcileReason('');
        setReconcileProviderRef('');
        setReconcileMessage('');
      }, 1800);
    } catch (error) {
      console.error('Mark as delivered error:', error);

      setReconcileMessage(
        await getEdgeFunctionErrorMessage(
          error,
          'The order could not be marked as delivered.'
        )
      );
    } finally {
      reconcileLockRef.current = false;
      setReconciling(false);
    }
  }

  async function confirmRefund() {
    if (!reconcileOrder || reconcileLockRef.current) return;



    const cleanReason = reconcileReason.trim();



    if (cleanReason.length < 10) {

      setReconcileMessage(

        'Please enter a clear reason of at least 10 characters.'

      );

      return;

    }



    setReconcileConfirm(null);
    reconcileLockRef.current = true;



    setReconciling(true);

    setReconcileMessage('');



    try {

      const { data, error } =

        await supabase.functions.invoke(

          'admin-reconcile-data',

          {

            body: {

              order_id: reconcileOrder.id,

              reason: cleanReason

            }

          }

        );



      if (error) {

        console.error(

          'Reconciliation function error:',

          error

        );



        throw error;

      }



      if (!data?.success) {

        throw new Error(

          data?.error ||

          'Reconciliation could not be completed.'

        );

      }



      const result = data?.result || {};



      if (result?.already_refunded) {

        setReconcileMessage(

          'This transaction had already been refunded.'

        );

      } else {

        setReconcileMessage(

          `Refund completed successfully: ${formatMoney(

            result?.refunded_amount ||

            reconcileOrder.amount

          )}`

        );

      }



      await loadOrders();



      setTimeout(() => {

        setReconcileOrder(null);

        setReconcileReason('');

        setReconcileMessage('');

      }, 1800);

    } catch (error) {

      console.error(

        'Admin reconciliation error:',

        error

      );



      setReconcileMessage(
        await getEdgeFunctionErrorMessage(
          error,
          'Refund could not be completed.'
        )
      );

    } finally {
      reconcileLockRef.current = false;
      setReconciling(false);
    }

  }

const allOrders = [
  // Display only. purchase-airtime debits the main wallet through debit_wallet() but does not
  // fill main_wallet_debit, so show the amount paid. The refund itself is computed by the
  // database from the wallet ledger, never from this value.
  ...orders.map(order =>
    order.order_type === 'airtime' &&
    !Number(order.main_wallet_debit) &&
    !Number(order.bonus_wallet_debit)
      ? { ...order, main_wallet_debit: order.amount }
      : order
  ),
  ...identityRequests.map(request => ({
    ...request,

    order_type:
      request.service ||
      'identity',

    network: request.tier || 'Identity Service',

    cost_price:
      request.provider_cost ?? 0,

    profit:
      request.profit ?? 0,

    main_wallet_debit:
      request.amount ?? 0,

    bonus_wallet_debit: 0,

    reference:
      request.reference ||
      request.provider_reference ||
      request.id,

    is_identity_request: true
  })),
  ...airtimeCashTransactions.map(transaction => ({
    ...transaction,
    order_type: 'airtime_to_cash',
    cost_price: transaction.provider_credit ?? 0,
    main_wallet_debit: transaction.customer_credit ?? 0,
    bonus_wallet_debit: 0,
    reference: `AIRTIME-CASH-${transaction.id}`,
    provider_reference: transaction.provider_transaction_id || null,
    is_airtime_cash: true
  }))
];

const filteredOrders =
  statusFilter === 'all'
    ? allOrders
    : allOrders.filter(
        order => {
          const status = String(order.status || '').toLowerCase();

          if (statusFilter === 'pending') {
            return ['pending', 'otp_pending', 'otp_sent', 'otp_verified'].includes(status);
          }

          if (statusFilter === 'processing') {
            return ['processing', 'reconciliation', 'reconciliation_required', 'debited'].includes(status);
          }

          return status === statusFilter;
        }
      );



 return (
  <div className="form-card">

   

    <div className="section-title">

        <Receipt />



        <div>

          <h2>Orders Management</h2>

          <p>

            Monitor customer service orders.

          </p>

        </div>

      </div>



      <div className="transaction-toolbar">

        <div className="transaction-filters">

          {[

            'all',

            'pending',

            'processing',

            'success',

            'failed',

            'refunded',

            'reversed'

          ].map(status => (

            <button

              key={status}

              type="button"

              className={

                statusFilter === status

                  ? 'smallbtn active-filter'

                  : 'smallbtn'

              }

              onClick={() =>

                setStatusFilter(status)

              }

            >

              {status.charAt(0).toUpperCase() +

                status.slice(1)}

            </button>

          ))}

        </div>



        <button

          type="button"

          className="smallbtn"

          onClick={loadOrders}

          disabled={loadingOrders}

        >

          {loadingOrders

            ? 'Refreshing...'

            : 'Refresh'}

        </button>

      </div>



      {ordersError && (

        <div className="notice">

          {ordersError}

        </div>

      )}



      {loadingOrders ? (

        <p>Loading orders...</p>

      ) : filteredOrders.length === 0 ? (

        <div className="notice">

          No{' '}

          {statusFilter === 'all'

            ? ''

            : statusFilter}{' '}

          orders found.

        </div>

      ) : (

        <div className="transaction-list">

          {filteredOrders.map(order => (

            <div
              className="transaction-card"
              key={order.id}
              onClick={() => setSelectedAdminOrder(order)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setSelectedAdminOrder(order);
                }
              }}
              style={{ cursor: 'pointer' }}
            >

              <div className="transaction-top">

                <div>

                  <strong>

                    {order.order_type

                      ?.toUpperCase()}

                  </strong>



                  <small>

                    {order.network || '-'}

                  </small>

                </div>



                <span

                  className={`transaction-status status-${order.status?.toLowerCase()}`}

                >

                  {order.status}

                </span>

              </div>



              <div className="transaction-amount">
                {formatMoney(order.amount)}
                {order.is_airtime_cash && (
                  <small style={{ display: 'block', fontSize: '12px', fontWeight: 500 }}>
                    Airtime Amount
                  </small>
                )}
              </div>



              <div className="transaction-details">

                <div>

                  <small>Phone</small>

                  <span>

                    {maskPhone(order.phone)}

                  </span>

                </div>



                <div>

                  <small>{order.is_airtime_cash ? 'Provider Credit' : 'Cost Price'}</small>

                  <span>

                    {formatMoney(

                      order.cost_price

                    )}

                  </span>

                </div>



                <div>

                  <small>Profit</small>

                  <span>

                    {formatMoney(

                      order.profit

                    )}

                  </span>

                </div>



                <div>

                  <small>{order.is_airtime_cash ? 'Customer Wallet Credit' : 'Main Wallet Debit'}</small>

                  <span>

                    {formatMoney(

                      order.main_wallet_debit

                    )}

                  </span>

                </div>



                <div>

                  <small>Bonus Wallet Debit</small>

                  <span>

                    {formatMoney(

                      order.bonus_wallet_debit

                    )}

                  </span>

                </div>



                {order.is_airtime_cash && (
                  <>
                    <div>
                      <small>Customer Rate</small>
                      <span>{order.customer_rate ?? '-'}%</span>
                    </div>
                    <div>
                      <small>Customer User ID</small>
                      <span style={{ wordBreak: 'break-all' }}>{order.user_id || '-'}</span>
                    </div>
                  </>
                )}

                <div>

                  <small>Reference</small>

                  <span>

                    {order.reference}

                  </span>

                </div>



                {order.provider_reference && (

                  <div>

                    <small>

                      Provider Reference

                    </small>

                    <span>

                      {order.provider_reference}

                    </span>

                  </div>

                )}



                <div>

                  <small>Date</small>

                  <span>

                    {formatDate(

                      order.created_at

                    )}

                  </span>

                </div>

              </div>



              {isReconcilableOrder(order) && (

                  <div

                    style={{

                      marginTop: '16px'

                    }}

                  >

                    <button

                      type="button"

                      className="smallbtn"

                      onClick={e => {
                        e.stopPropagation();
                        openReconciliation(order);
                      }}

                    >

                      Review / Reconcile

                    </button>

                  </div>

                )}

            </div>

          ))}

        </div>

      )}



      {selectedAdminOrder && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => setSelectedAdminOrder(null)}
        >
          <div
            className="form-card"
            style={{
              width: '100%',
              maxWidth: '560px',
              maxHeight: '90vh',
              overflowY: 'auto',
              margin: 0
            }}
            onClick={e => e.stopPropagation()}
          >
            <h2>Order Details</h2>

            <div
              className="transaction-details"
              style={{ marginTop: '18px' }}
            >
              <div>
                <small>Service</small>
                <span>
                  {selectedAdminOrder.order_type?.toUpperCase() || '-'}
                </span>
              </div>

              <div>
                <small>Status</small>
                <span>
                  {selectedAdminOrder.status?.toUpperCase() || '-'}
                </span>
              </div>

             <div>
  <small>
    {selectedAdminOrder.is_identity_request
      ? 'Tier'
      : 'Network'}
  </small>

  <span>
    {selectedAdminOrder.network || '-'}
  </span>
</div>

              <div>
                <small>Beneficiary</small>
                <span style={{ fontWeight: 800 }}>
                  {selectedAdminOrder.phone || '-'}
                </span>
              </div>

              <div>
                <small>{selectedAdminOrder.is_airtime_cash ? 'Airtime Amount' : 'Customer Paid'}</small>
                <span>{formatMoney(selectedAdminOrder.amount)}</span>
              </div>

              <div>
                <small>{selectedAdminOrder.is_airtime_cash ? 'Provider Credit' : 'Cost Price'}</small>
                <span>{formatMoney(selectedAdminOrder.cost_price)}</span>
              </div>

              <div>
                <small>Profit</small>
                <span>{formatMoney(selectedAdminOrder.profit)}</span>
              </div>

              {selectedAdminOrder.is_airtime_cash && (
                <>
                  <div>
                    <small>Customer Rate</small>
                    <span>{selectedAdminOrder.customer_rate ?? '-'}%</span>
                  </div>
                  <div>
                    <small>Customer User ID</small>
                    <span style={{ wordBreak: 'break-all' }}>
                      {selectedAdminOrder.user_id || '-'}
                    </span>
                  </div>
                  <div>
                    <small>Completed At</small>
                    <span>{formatDate(selectedAdminOrder.completed_at)}</span>
                  </div>
                </>
              )}

              <div>
                <small>{selectedAdminOrder.is_airtime_cash ? 'Customer Wallet Credit' : 'Main Wallet Debit'}</small>
                <span>
                  {formatMoney(selectedAdminOrder.main_wallet_debit)}
                </span>
              </div>

              <div>
                <small>Bonus Wallet Debit</small>
                <span>
                  {formatMoney(selectedAdminOrder.bonus_wallet_debit)}
                </span>
              </div>

              <div>
                <small>ASARTUN Reference</small>
                <span style={{ wordBreak: 'break-all' }}>
                  {selectedAdminOrder.reference || '-'}
                </span>
              </div>

              {selectedAdminOrder.provider_reference && (
                <div>
                  <small>Provider Reference</small>
                  <span style={{ wordBreak: 'break-all' }}>
                    {selectedAdminOrder.provider_reference}
                  </span>
                </div>
              )}

              <div>
                <small>Date</small>
                <span>{formatDate(selectedAdminOrder.created_at)}</span>
              </div>
            </div>

            <button
              type="button"
              className="smallbtn"
              style={{ width: '100%', marginTop: '18px' }}
              onClick={() => setSelectedAdminOrder(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {reconcileOrder && (

        <div

          role="presentation"

          style={{

            position: 'fixed',

            inset: 0,

            zIndex: 9999,

            background:

              'rgba(0, 0, 0, 0.55)',

            display: 'flex',

            alignItems: 'center',

            justifyContent: 'center',

            padding: '20px'

          }}

        >

          <div

            className="form-card"

            style={{

              width: '100%',

              maxWidth: '560px',

              maxHeight: '90vh',

              overflowY: 'auto',

              margin: 0

            }}

          >

            <h2>
              {reconciliationTitle(reconcileOrder)} Reconciliation
            </h2>



            <p>

              Confirm the provider's final

              transaction status before issuing

              any refund.

            </p>



            <div

              className="transaction-details"

              style={{

                marginTop: '18px'

              }}

            >

              <div>

                <small>Network</small>

                <span>

                  {reconcileOrder.network || '-'}

                </span>

              </div>



              <div>

                <small>Phone</small>

                <span>

                  {maskPhone(

                    reconcileOrder.phone

                  )}

                </span>

              </div>



              <div>

                <small>Customer Paid</small>

                <span>

                  {formatMoney(

                    reconcileOrder.amount

                  )}

                </span>

              </div>



              <div>

                <small>Main Wallet Debit</small>

                <span>

                  {formatMoney(

                    reconcileOrder.main_wallet_debit

                  )}

                </span>

              </div>



              <div>

                <small>Bonus Wallet Debit</small>

                <span>

                  {formatMoney(

                    reconcileOrder.bonus_wallet_debit

                  )}

                </span>

              </div>



              <div>

                <small>Reference</small>

                <span>

                  {reconcileOrder.reference}

                </span>

              </div>
              {reconcileOrder.provider_message && (
                <div>
                  <small>Provider Message</small>
                  <span>{reconcileOrder.provider_message}</span>
                </div>
              )}



              {reconcileOrder.provider_reference && (

                <div>

                  <small>

                    Provider Reference

                  </small>

                  <span>

                    {

                      reconcileOrder.provider_reference

                    }

                  </span>

                </div>

              )}

            </div>



            {reconcileOrder.response_payload && (

              <details

                style={{

                  marginTop: '18px'

                }}

              >

                <summary>

                  Provider Response

                </summary>



                <pre

                  style={{

                    whiteSpace: 'pre-wrap',

                    wordBreak: 'break-word',

                    fontSize: '12px',

                    marginTop: '10px'

                  }}

                >

                  {JSON.stringify(

                    reconcileOrder.response_payload,

                    null,

                    2

                  )}

                </pre>

              </details>

            )}



            <div

              className="notice"

              style={{

                marginTop: '18px'

              }}

            >

              Do not refund while the provider

              still shows Pending or Processing.

              Continue only after final failure

              has been confirmed.

            </div>



            <div

              className="form-group"

              style={{

                marginTop: '18px'

              }}

            >

              <label>

                Reconciliation Reason

              </label>



              <textarea

                rows="4"

                value={reconcileReason}

                disabled={reconciling}

                onChange={event =>

                  setReconcileReason(

                    event.target.value

                  )

                }

                placeholder="Example: Provider dashboard confirmed final failure and vendor balance was refunded."

              />

            </div>
            <div style={{ marginTop: 12 }}>
              <label>
                Provider Reference (optional, used only by Mark as Delivered)
              </label>
              <input
                type="text"
                value={reconcileProviderRef}
                disabled={reconciling}
                onChange={event =>
                  setReconcileProviderRef(event.target.value)
                }
                placeholder="Leave empty to use the order reference"
              />
              <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                If the customer already received the data, use Mark as
                Delivered. Never refund an order that was delivered.
              </p>
            </div>



            {reconcileMessage && (
              <div className="notice">
                {reconcileMessage}
              </div>
            )}
            {reconcileConfirm && (
              <div
                className="notice"
                role="alertdialog"
                aria-live="assertive"
                style={{ marginTop: '12px' }}
              >
                <p style={{ margin: '0 0 10px' }}>
                  {reconcileConfirm === 'refund'
                    ? `Refund ${formatMoney(reconcileOrder.amount)} to the customer for order ${reconcileOrder.reference}? Only continue after confirming FINAL FAILURE from the provider. The server reads the refund amount from the wallet ledger.`
                    : `Mark order ${reconcileOrder.reference} as DELIVERED? The customer will NOT be refunded. Only continue after confirming in the provider dashboard that it was delivered.`}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="primary"
                    disabled={reconciling}
                    onClick={
                      reconcileConfirm === 'refund'
                        ? confirmRefund
                        : confirmDelivered
                    }
                  >
                    {reconciling
                      ? 'Processing...'
                      : reconcileConfirm === 'refund'
                        ? 'Yes, refund customer'
                        : 'Yes, mark as delivered'}
                  </button>
                  <button
                    type="button"
                    className="smallbtn"
                    disabled={reconciling}
                    onClick={() => setReconcileConfirm(null)}
                  >
                    Back
                  </button>
                </div>
              </div>
            )}



            <div

              style={{

                display: 'flex',

                gap: '10px',

                marginTop: '18px',

                flexWrap: 'wrap'

              }}

            >

              <button

                type="button"

                className="primary"

                disabled={

                  reconciling ||

                  reconcileReason.trim().length <

                    10

                }

                onClick={() => requestConfirmation('refund')}

              >

                {reconciling

                  ? 'Processing Refund...'

                  : `Confirm Refund ${formatMoney(

                      reconcileOrder.amount

                    )}`}

              </button>



              {canMarkOrderDelivered(reconcileOrder) && (
<button
                type="button"
                className="smallbtn"
                disabled={
                  reconciling ||
                  reconcileReason.trim().length < 10
                }
                onClick={() => requestConfirmation('delivered')}
              >
                {reconciling ? 'Processing...' : 'Mark as Delivered (No Refund)'}
              </button>
              )}
              <button

                type="button"

                className="smallbtn"

                disabled={reconciling}

                onClick={closeReconciliation}

              >

                Cancel

              </button>

            </div>

          </div>

        </div>

      )}

    </div>

  );

}
