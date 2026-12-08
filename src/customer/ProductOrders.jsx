import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { AsartunLoader } from '../components/AsartunLoader';

export function ProductOrders({ navigateTo, page, loadWallet }) {
  const [orders, setOrders] = useState([]);
  const [selectedProductOrder, setSelectedProductOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] =
    useState(false);
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] =
    useState('');

  const [form, setForm] = useState({
    productName: '',
    productDescription: '',
    quantity: '1',
    customerNote: ''
  });

  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [paymentInfo, setPaymentInfo] = useState('');
  const [orderItem, setOrderItem] = useState(null);
  const [orderQty, setOrderQty] = useState('1');
  const [orderNote, setOrderNote] = useState('');

  useEffect(() => {
    loadMyProductOrders();
    loadCatalog();
  }, []);

    useEffect(() => {
  if (page === 'product-orders') {
    setSelectedProductOrder(null);
  }
}, [page]);

  async function loadMyProductOrders() {
    try {
      setLoading(true);
      setErrorMessage('');

      const { data, error } = await supabase
        .from('customer_orders')
        .select(`
          id,
          product_name,
          product_description,
          quantity,
          quoted_price,
          deposit_amount,
             payment_method,
payment_reference,
payment_verified_at,
          supplier,
          tracking_reference,
          status,
          expected_arrival_at,
          arrived_at,
          completed_at,
          customer_note,
          catalog_item_id,
          created_at,
          updated_at
        `)
        .order('created_at', {
          ascending: false
        });

      if (error) {
        throw error;
      }

      setOrders(
        Array.isArray(data) ? data : []
      );
    } catch (error) {
      console.error(
        'Load product orders error:',
        error
      );

      setErrorMessage(
        error?.message ||
          'Unable to load your product orders.'
      );
    } finally {
      setLoading(false);
    }
  }
async function payProductOrderWithWallet(
    orderId,
    balanceDue
  ) {
    try {
      const amount = Number(balanceDue);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('No outstanding balance.');
      }

      const pin = window.prompt(
        `Pay ${money(amount)} from your ASARTUN Wallet.\n\nEnter your 4-digit Transaction PIN:`
      );

      if (pin === null) return;

      if (!/^\d{4}$/.test(pin.trim())) {
        throw new Error(
          'Enter a valid 4-digit Transaction PIN.'
        );
      }

      setSubmitting(true);
      setNotice('');
      setErrorMessage('');

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error(
          'Your session has expired. Please login again.'
        );
      }

      const idempotencyKey = crypto.randomUUID();

      const { data: result, error: invokeError } =
        await supabase.functions.invoke(
          'pay-customer-order-wallet',
          {
            body: {
              order_id: orderId,
              amount,
              idempotency_key: idempotencyKey,
              transaction_pin: pin.trim()
            }
          }
        );

      if (invokeError) {
        throw new Error(
          result?.error ||
            invokeError?.message ||
            'Wallet payment failed.'
        );
      }

      if (!result?.success) {
        throw new Error(
          result?.error ||
            'Wallet payment failed.'
        );
      }

      setNotice(
        result?.payment?.fully_paid
          ? 'Wallet payment successful. Order is fully paid.'
          : 'Wallet payment successful.'
      );

      await loadMyProductOrders();
      await loadWallet?.();
    } catch (error) {
      console.error(
        'Product order wallet payment error:',
        error
      );

      setErrorMessage(
        error?.message ||
          'Unable to pay from wallet.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function payProductOrderWithFlutterwave(orderId, balanceDue) {
    try {
      const amount = Number(balanceDue);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('No outstanding balance.');
      }

      const confirmed = window.confirm(
        `Continue to Flutterwave to pay ${money(amount)} for this product order?`
      );

      if (!confirmed) return;

      setSubmitting(true);
      setNotice('');
      setErrorMessage('');

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error(
          'Your session has expired. Please login again.'
        );
      }

      const { data, error } =
        await supabase.functions.invoke(
          'create-product-order-flutterwave-payment',
          {
            body: {
              order_id: orderId,
            },
          }
        );

      if (error) {
        let message =
          error.message ||
          'Unable to start Flutterwave payment.';

        try {
          if (error.context) {
            const body = await error.context.json();
            message = body?.error || body?.message || message;
          }
        } catch {
          // keep the original message
        }

        throw new Error(message);
      }

      if (!data?.success || !data?.checkoutUrl) {
        throw new Error(
          data?.error ||
            'Flutterwave checkout link was not returned.'
        );
      }

      window.location.assign(data.checkoutUrl);
    } catch (error) {
      console.error(
        'Product order Flutterwave payment error:',
        error
      );

      setErrorMessage(
        error?.message ||
          'Unable to start Flutterwave payment.'
      );

      setSubmitting(false);
    }
  }

  async function loadCatalog() {
    try {
      setCatalogLoading(true);
      const [itemsResult, infoResult] = await Promise.all([
        supabase.rpc('list_product_items'),
        supabase.rpc('get_product_order_info')
      ]);
      if (itemsResult.error) throw itemsResult.error;
      if (infoResult.error) throw infoResult.error;
      setCatalogItems(
        Array.isArray(itemsResult.data) ? itemsResult.data : []
      );
      setPaymentInfo(infoResult.data?.payment_info || '');
    } catch (error) {
      console.error('Load catalog error:', error);
      setErrorMessage(error?.message || 'Unable to load products.');
    } finally {
      setCatalogLoading(false);
    }
  }

  async function submitCatalogOrder() {
    if (!orderItem || submitting) return;
    const quantity = Number(orderQty);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      setErrorMessage('Quantity must be between 1 and 100.');
      return;
    }
    try {
      setSubmitting(true);
      setNotice('');
      setErrorMessage('');
      const { error } = await supabase.rpc('create_catalog_order', {
        p_item_id: orderItem.id,
        p_quantity: quantity,
        p_customer_note: orderNote.trim() || null
      });
      if (error) throw error;
      setOrderItem(null);
      setOrderQty('1');
      setOrderNote('');
     setNotice('Your request has been sent. ASARTUN will confirm it shortly.');
await loadMyProductOrders();
navigateTo('product-orders');
    } catch (error) {
      console.error('Submit catalog order error:', error);
      setErrorMessage(error?.message || 'Unable to send your request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitProductRequest(e) {
    e.preventDefault();

    const productName =
      form.productName.trim();

    const quantity = Number(
      form.quantity
    );

    if (!productName) {
      setErrorMessage(
        'Please enter the product you want to order.'
      );
      return;
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      setErrorMessage(
        'Quantity must be at least 1.'
      );
      return;
    }

    try {
      setSubmitting(true);
      setNotice('');
      setErrorMessage('');

      const { error } = await supabase.rpc(
        'create_customer_product_request',
        {
          p_product_name: productName,

          p_product_description:
            form.productDescription.trim() ||
            null,

          p_quantity: quantity,

          p_customer_note:
            form.customerNote.trim() ||
            null
        }
      );

      if (error) {
        throw error;
      }

      setForm({
        productName: '',
        productDescription: '',
        quantity: '1',
        customerNote: ''
      });

      setNotice(
        'Your product request has been submitted successfully.'
      );

      await loadMyProductOrders();
    } catch (error) {
      console.error(
        'Submit product request error:',
        error
      );

      setErrorMessage(
        error?.message ||
          'Unable to submit your product request.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function money(value) {
    if (
      value === null ||
      value === undefined
    ) {
      return '-';
    }

    return `₦${Number(
      value
    ).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function dateTime(value) {
    if (!value) {
      return '-';
    }

    return new Date(
      value
    ).toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  }

  function isPaidAwaitingConfirmation(item) {
    return (
      item?.status === 'quoted' &&
      item?.payment_method === 'flutterwave' &&
      !!item?.payment_verified_at
    );
  }

  function getStatusLabel(status, fromCatalog, paidAwaiting = false) {
    if (paidAwaiting) {
      return 'Processing – Payment Received';
    }

    if (fromCatalog && status === 'quoted') {
      return 'Request Sent';
    }

    const labels = {
      requested: 'Request Submitted',
      quoted: 'Price Quoted',
      confirmed: 'Confirmed',
      ordered: 'Ordered',
      in_transit: 'In Transit',
      arrived: 'Arrived',
      ready_for_pickup:
        'Ready for Pickup',
      completed: 'Completed',
      cancelled: 'Cancelled'
    };

    return labels[status] || status;
  }

  function getStatusClass(status, paidAwaiting = false) {
    if (paidAwaiting) {
      return 'status-processing';
    }

    if (status === 'completed') {
      return 'status-success';
    }

    if (
      [
        'ordered',
        'in_transit',
        'arrived',
        'ready_for_pickup'
      ].includes(status)
    ) {
      return 'status-processing';
    }

    if (
      [
        'requested',
        'quoted',
        'confirmed'
      ].includes(status)
    ) {
      return 'status-pending';
    }

    if (status === 'cancelled') {
      return 'status-failed';
    }

    return '';
  }
  if (
  page === 'product-order-details' &&
  selectedProductOrder
) {
  const item = selectedProductOrder;

  const quoted =
    item.quoted_price !== null &&
    item.quoted_price !== undefined;

  const balance = quoted
    ? Math.max(
        Number(item.quoted_price || 0) -
          Number(item.deposit_amount || 0),
        0
      )
    : null;

  return (
    <>
     

      <div className="section-title">
        <div>
          <h2>Order Details</h2>
          <p>
            View the full details and progress
            of your order.
          </p>
        </div>
      </div>

      <div className="form-card">
        <h3>{item.product_name}</h3>

        <p>
          Quantity: <strong>{item.quantity}</strong>
        </p>

        <p>
          Status:{' '}
          <span
            className={`transaction-status ${getStatusClass(item.status, isPaidAwaitingConfirmation(item))}`}
          >
            {getStatusLabel(item.status, !!item.catalog_item_id, isPaidAwaitingConfirmation(item))}
          </span>
        </p>

        {item.product_description && (
          <p>
            <strong>Description:</strong><br />
            {item.product_description}
          </p>
        )}

        {quoted && (
          <>
            <p>
              Price:{' '}
              <strong>
                {money(item.quoted_price)}
              </strong>
            </p>

            <p>
              Deposit:{' '}
              <strong>
                {money(item.deposit_amount)}
              </strong>
            </p>

            <p>
              Balance:{' '}
              <strong>{money(balance)}</strong>
            </p>

            {isPaidAwaitingConfirmation(item) && (
              <p
                className="muted"
                style={{ marginTop: '10px' }}
              >
                Payment received. ASARTUN will confirm
                your order shortly.
              </p>
            )}

            {balance > 0 &&
              [
                'quoted',
                'confirmed',
                'ordered',
                'in_transit',
                'arrived',
                'ready_for_pickup'
              ].includes(item.status) && (
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginTop: '10px'
                  }}
                >
                  {[
                    'confirmed',
                    'ordered',
                    'in_transit',
                    'arrived',
                    'ready_for_pickup'
                  ].includes(item.status) && (
                    <button
                      type="button"
                      className="smallbtn"
                      disabled={submitting}
                      onClick={() => {
                        const confirmed =
                          window.confirm(
                            `Pay ${money(
                              balance
                            )} from your ASARTUN Wallet?`
                          );

                        if (!confirmed) return;

                        payProductOrderWithWallet(
                          item.id,
                          balance
                        );
                      }}
                    >
                      {submitting
                        ? 'Please wait...'
                        : `Pay ${money(balance)} with Wallet`}
                    </button>
                  )}

                  <button
                    type="button"
                    className="smallbtn"
                    disabled={submitting}
                    onClick={() =>
                      payProductOrderWithFlutterwave(
                        item.id,
                        balance
                      )
                    }
                  >
                    {submitting
                      ? 'Please wait...'
                      : `Pay ${money(balance)} with Flutterwave`}
                  </button>
                </div>
              )}

          </>
          
        )}

        {item.customer_note && (
          <p>
            <strong>Your Note:</strong><br />
            {item.customer_note}
          </p>
        )}

        {item.tracking_reference && (
          <p>
            <strong>Tracking Reference:</strong><br />
            {item.tracking_reference}
          </p>
        )}

        {item.expected_arrival_at && (
          <p>
            <strong>Expected Arrival:</strong><br />
            {new Date(
              item.expected_arrival_at
            ).toLocaleString()}
          </p>
        )}

        <p>
          <strong>Requested:</strong><br />
          {new Date(
            item.created_at
          ).toLocaleString()}
        </p>
            {submitting && (
        <AsartunLoader
          message="Processing payment..."
        />
      )}
      </div>
    </>
  );
}
if (page === 'product-catalog-order') {
  if (!orderItem) {
    return (
      <div className="form-card">
        <h2>Product Order</h2>
        <p>Please select a product from the catalog first.</p>
        <button
          type="button"
          className="smallbtn"
          onClick={() => navigateTo('product-orders')}
        >
          Back to Product Catalog
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="section-title">
        <div>
          <h2>Place Your Order</h2>
          <p>Review your product and submit your request.</p>
        </div>
      </div>

      {errorMessage && (
        <div className="form-card">
          <p>{errorMessage}</p>
        </div>
      )}

      <div className="form-card">
        {orderItem.image_url && (
          <img
            src={orderItem.image_url}
            alt={orderItem.name || 'Product'}
            style={{
              width: '100%',
              maxWidth: '320px',
              height: '220px',
              objectFit: 'contain',
              borderRadius: '10px'
            }}
          />
        )}

        <h3>{orderItem.name}</h3>

        {orderItem.description && (
          <p style={{ whiteSpace: 'pre-wrap' }}>
            {orderItem.description}
          </p>
        )}

        <p>
          Price: <strong>{money(orderItem.price)}</strong>
        </p>

        <label>Quantity</label>
        <input
          type="number"
          min="1"
          max="100"
          step="1"
          value={orderQty}
          onChange={e => setOrderQty(e.target.value)}
          disabled={submitting}
        />

        <p>
          Total:{' '}
          <strong>
            {money(Number(orderItem.price) * (Number(orderQty) || 0))}
          </strong>
        </p>

        <label>Additional Note</label>
        <textarea
          placeholder="Any additional information about your order"
          value={orderNote}
          onChange={e => setOrderNote(e.target.value)}
          disabled={submitting}
        />

        <div
          style={{
            marginTop: '10px',
            padding: '12px',
            borderRadius: '12px',
            background: '#f3f4f6',
            color: '#111827'
          }}
        >
          <strong>Payment Information</strong>
         
<p
  style={{
    whiteSpace: 'pre-wrap',
    marginBottom: 0,
    color: '#15803d',
    visibility: 'visible',
    opacity: 1
  }}
>
  {!paymentInfo?.trim()
  ? 'Payment details will be shared once your request is confirmed.'
  : paymentInfo.trim()}
</p>

        </div>

        <div
          style={{
            display: 'flex',
            gap: '10px',
            marginTop: '14px',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="button"
            className="smallbtn"
            onClick={submitCatalogOrder}
            disabled={submitting}
          >
            {submitting ? 'Sending...' : 'Send Request'}
          </button>

          <button
            type="button"
            className="smallbtn"
            onClick={() => navigateTo('product-orders')}
            disabled={submitting}
          >
            Back to Product Catalog
          </button>
        </div>
      </div>
    </div>
  );
}
  return (
    <div>
      <div className="section-title">
        <div>
          <h2>Product Orders</h2>

          <p>
            Request products through ASARTUN
            and track their progress.
          </p>
        </div>

      </div>

      {notice && (
        <div className="form-card">
          <p>{notice}</p>
        </div>
      )}

      {errorMessage && (
        <div className="form-card">
          <p>{errorMessage}</p>
        </div>
      )}

      <div className="form-card">
        <h3>Available Products</h3>
        <p>
          Choose an item and tap Order Now to see the details and send your
          request.
        </p>
        {catalogLoading ? (
          <p>Loading products...</p>
        ) : catalogItems.length === 0 ? (
          <p>No products are available right now.</p>
        ) : (
          <div
           style={{
  display: 'grid',
  width: '100%',
  maxWidth: '720px',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: '12px',
  alignItems: 'stretch'
}}
          >
            {catalogItems.map(product => (
              <div
                key={product.id}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1px solid #e5e7eb',
                  background: '#ffffff',
                  color: '#123b2a',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.name || 'Product'}
                    loading="lazy"
                    style={{ width: '100%', height: '170px', objectFit: 'contain', borderRadius: '10px', background: '#f9fafb' }}
                    onError={event => { event.currentTarget.style.display = 'none'; }}
                  />
                )}
                <strong>{product.name}</strong>
                <span style={{ fontSize: '18px' }}>{money(product.price)}</span>
                {product.description && (
                  <span style={{ fontSize: '13px', opacity: 0.75 }}>
                    {product.description.length > 80
                      ? `${product.description.slice(0, 80)}...`
                      : product.description}
                  </span>
                )}
                <button
                  type="button"
                  className="smallbtn"
                 onClick={() => {
  setOrderItem(product);
  setOrderQty('1');
  setOrderNote('');
  setErrorMessage('');
  setNotice('');
  navigateTo('product-catalog-order');
}}
                >
                  Order Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {orderItem && (
        <div className="form-card">
          <h3>{orderItem.name}</h3>
          {orderItem.description && (
            <p style={{ whiteSpace: 'pre-wrap' }}>{orderItem.description}</p>
          )}
          <p>
            Price: <strong>{money(orderItem.price)}</strong>
          </p>
          <label>Quantity</label>
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            value={orderQty}
            onChange={e => setOrderQty(e.target.value)}
            disabled={submitting}
          />
          <p>
            Total:{' '}
            <strong>
              {money(Number(orderItem.price) * (Number(orderQty) || 0))}
            </strong>
          </p>
          <label>Additional Note</label>
          <textarea
            placeholder="Any additional information about your order"
            value={orderNote}
            onChange={e => setOrderNote(e.target.value)}
            disabled={submitting}
          />
          <div
            style={{
              marginTop: '10px',
              padding: '12px',
              borderRadius: '12px',
              background: '#f3f4f6',
              color: '#111827'
            }}
          >
            <strong>Payment Information</strong>
          
<p
  style={{
    whiteSpace: 'pre-wrap',
    marginBottom: 0,
    color: '#15803d',
    visibility: 'visible',
    opacity: 1
  }}
>
  {!paymentInfo?.trim()
  ? 'Payment details will be shared once your request is confirmed.'
  : paymentInfo.trim()}
</p>

          </div>
          <div
            style={{
              display: 'flex',
              gap: '10px',
              marginTop: '14px',
              flexWrap: 'wrap'
            }}
          >
            <button
              type="button"
              className="smallbtn"
              onClick={submitCatalogOrder}
              disabled={submitting}
            >
              {submitting ? 'Sending...' : 'Send Request'}
            </button>
            <button
              type="button"
              className="smallbtn"
              onClick={() => setOrderItem(null)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <details style={{ marginTop: '16px' }}>
        <summary style={{ cursor: 'pointer' }}>
          Cannot find what you need? Request a custom item
        </summary>
        <div className="form-card">
        <h3>Order a Product</h3>

        <p>
          Tell us what you need. ASARTUN will
          review your request and provide the
          price before the order is confirmed.
        </p>

        <form
          onSubmit={submitProductRequest}
        >
          <label>Product Name</label>

          <input
            type="text"
            placeholder="Example: 4G WiFi Router"
            value={form.productName}
            onChange={e =>
              setForm(current => ({
                ...current,
                productName:
                  e.target.value
              }))
            }
            disabled={submitting}
          />

          <label>
            Product Description
          </label>

          <textarea
            placeholder="Brand, model, colour, size or other details"
            value={
              form.productDescription
            }
            onChange={e =>
              setForm(current => ({
                ...current,
                productDescription:
                  e.target.value
              }))
            }
            disabled={submitting}
          />

          <label>Quantity</label>

          <input
            type="number"
            min="1"
            step="1"
            value={form.quantity}
            onChange={e =>
              setForm(current => ({
                ...current,
                quantity:
                  e.target.value
              }))
            }
            disabled={submitting}
          />

          <label>
            Additional Note
          </label>

          <textarea
            placeholder="Any additional information about your order"
            value={form.customerNote}
            onChange={e =>
              setForm(current => ({
                ...current,
                customerNote:
                  e.target.value
              }))
            }
            disabled={submitting}
          />

          <button
            type="submit"
            className="smallbtn"
            disabled={submitting}
          >
            {submitting
              ? 'Submitting...'
              : 'Submit Product Request'}
          </button>
        </form>
        </div>
      </details>

      <div
        className="section-title"
        style={{ marginTop: '24px' }}
      >
        <div>
          <h3>My Product Orders</h3>

          <p>
            Follow the progress of your
            product requests.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="form-card">
          <p>Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="form-card">
          <p>
            You have not submitted any
            product orders yet.
          </p>
        </div>
      ) : (
        <div
  style={{
    display: 'grid',
    gap: '12px'
  }}
>
  {orders.map(item => {
    const quoted =
      item.quoted_price !== null &&
      item.quoted_price !== undefined;

    const balance = quoted
      ? Math.max(
          Number(item.quoted_price || 0) -
            Number(item.deposit_amount || 0),
          0
        )
      : null;

    return (
      <div
  key={item.id}
  onClick={() => {
  setSelectedProductOrder(item);
  navigateTo('product-order-details');
}}
  role="button"
tabIndex={0}
style={{
  width: '100%',
  boxSizing: 'border-box',
  padding: '16px',
  borderRadius: '16px',
  border: '1px solid #e5e7eb',
  background: '#ffffff',
  color: '#123b2a',
  textAlign: 'left',
  cursor: 'pointer'
}}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px'
          }}
        >
          <div>
            <h3
              style={{
                margin: '0 0 6px'
              }}
            >
              {item.product_name}
            </h3>

            <span
              style={{
                fontSize: '13px',
                opacity: 0.7
              }}
            >
              Quantity: {item.quantity}
            </span>
          </div>

          <span
            className={`transaction-status ${getStatusClass(item.status, isPaidAwaitingConfirmation(item))}`}
          >
            {getStatusLabel(item.status, !!item.catalog_item_id, isPaidAwaitingConfirmation(item))}
          </span>
        </div>

        {quoted && (
          <div
            style={{
              marginTop: '14px'
            }}
          >
            <strong>
              {money(item.quoted_price)}
            </strong>

            {balance > 0 && (
              <span
                style={{
                  marginLeft: '10px',
                  fontSize: '13px',
                  opacity: 0.7
                }}
              >
                Balance: {money(balance)}
              </span>
            )}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginTop: '14px'
          }}
        >
          <span
            style={{
              fontSize: '12px',
              opacity: 0.65
            }}
          >
            {dateTime(item.created_at)}
          </span>

          <strong
            style={{
              fontSize: '13px'
            }}
          >
            View Order →
          </strong>
        </div>
      </div>
    );
  })}
</div>
      )}
    </div>
  );
}
