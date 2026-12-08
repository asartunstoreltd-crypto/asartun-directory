import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Stat } from '../components/ui';
import { UnverifiedCustomersPanel } from './UnverifiedCustomersPanel';

export function CustomerActivityMonitor() {
  const [customers, setCustomers] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function loadCustomers() {
  try {
    setLoading(true);
    setErrorMessage('');

    const { data: allData, error: allError } =
      await supabase
        .from('customer_activity')
        .select('*')
        .order('last_transaction_at', {
          ascending: false,
          nullsFirst: false
        });

    if (allError) throw allError;

    const fullList = allData || [];

    setAllCustomers(fullList);

    if (filter === 'all') {
      setCustomers(fullList);
    } else {
      setCustomers(
        fullList.filter(
          item =>
            item.activity_status === filter
        )
      );
    }

  } catch (error) {
    console.error(
      'Customer activity error:',
      error
    );

    setErrorMessage(
      error?.message ||
        'Unable to load customer activity.'
    );

    setCustomers([]);
    setAllCustomers([]);
  } finally {
    setLoading(false);
  }
}

  useEffect(() => {
    loadCustomers();
  }, [filter]);

 const activeCount =
  allCustomers.filter(
    item => item.activity_status === 'active'
  ).length;

const coolingCount =
  allCustomers.filter(
    item => item.activity_status === 'cooling'
  ).length;

const inactiveCount =
  allCustomers.filter(
    item => item.activity_status === 'inactive'
  ).length;

const neverPurchasedCount =
  allCustomers.filter(
    item =>
      item.activity_status ===
      'never_purchased'
  ).length;
  const topByProfit = [...allCustomers]
  .filter(
    item => Number(item.successful_orders || 0) > 0
  )
  .sort(
    (a, b) =>
      Number(b.total_profit || 0) -
      Number(a.total_profit || 0)
  )
  .slice(0, 5);

const topBySpending = [...allCustomers]
  .filter(
    item => Number(item.successful_orders || 0) > 0
  )
  .sort(
    (a, b) =>
      Number(b.total_spent || 0) -
      Number(a.total_spent || 0)
  )
  .slice(0, 5);

const topByTransactions = [...allCustomers]
  .filter(
    item => Number(item.successful_orders || 0) > 0
  )
  .sort(
    (a, b) =>
      Number(b.successful_orders || 0) -
      Number(a.successful_orders || 0)
  )
  .slice(0, 5);

  function whatsappLink(phone) {
    let number = String(phone || '')
      .replace(/\D/g, '');

    if (number.startsWith('0')) {
      number = `234${number.slice(1)}`;
    }

    return number
      ? `https://wa.me/${number}`
      : null;
  }

  function activityLabel(status) {
    if (status === 'never_purchased') {
      return 'Never Purchased';
    }

    if (!status) return '-';

    return (
      status.charAt(0).toUpperCase() +
      status.slice(1)
    );
  
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Customer Activity Monitor</h3>

          <p>
            Track customer purchases,
            retention and inactive users.
          </p>
        </div>

        <button
          type="button"
          className="smallbtn"
          onClick={loadCustomers}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div
        className="stats admin-stats"
        style={{ marginBottom: '20px' }}
      >
        <Stat
          title="Active"
          value={activeCount.toLocaleString()}
        />

        <Stat
          title="Cooling"
          value={coolingCount.toLocaleString()}
        />

        <Stat
          title="Inactive"
          value={inactiveCount.toLocaleString()}
        />

        <Stat
          title="Never Purchased"
          value={neverPurchasedCount.toLocaleString()}
        />
      </div>
      <div
  style={{
    display: 'grid',
    gridTemplateColumns:
      'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '16px',
    marginBottom: '24px'
  }}
>
  <div className="form-card">
    <h3>Most Profitable Customers</h3>

    <p className="muted">
      Customers generating the highest profit.
    </p>

    {topByProfit.length === 0 ? (
      <p>No transaction data yet.</p>
    ) : (
      topByProfit.map((item, index) => (
        <div
          key={item.user_id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 0',
            borderBottom: '1px solid #eee'
          }}
        >
          <div>
            <strong>
              {index + 1}. {item.full_name}
            </strong>

            <div className="muted">
              {item.successful_orders} successful orders
            </div>
          </div>

          <strong>
            ₦
            {Number(
              item.total_profit || 0
            ).toLocaleString('en-NG', {
              minimumFractionDigits: 2
            })}
          </strong>
        </div>
      ))
    )}
  </div>

  <div className="form-card">
    <h3>Top Spenders</h3>

    <p className="muted">
      Customers with the highest total purchases.
    </p>

    {topBySpending.length === 0 ? (
      <p>No transaction data yet.</p>
    ) : (
      topBySpending.map((item, index) => (
        <div
          key={item.user_id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 0',
            borderBottom: '1px solid #eee'
          }}
        >
          <div>
            <strong>
              {index + 1}. {item.full_name}
            </strong>

            <div className="muted">
              {item.activity_status}
            </div>
          </div>

          <strong>
            ₦
            {Number(
              item.total_spent || 0
            ).toLocaleString('en-NG', {
              minimumFractionDigits: 2
            })}
          </strong>
        </div>
      ))
    )}
  </div>

  <div className="form-card">
    <h3>Most Active Buyers</h3>

    <p className="muted">
      Customers with the most successful orders.
    </p>

    {topByTransactions.length === 0 ? (
      <p>No transaction data yet.</p>
    ) : (
      topByTransactions.map((item, index) => (
        <div
          key={item.user_id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 0',
            borderBottom: '1px solid #eee'
          }}
        >
          <div>
            <strong>
              {index + 1}. {item.full_name}
            </strong>

            <div className="muted">
              Profit: ₦
              {Number(
                item.total_profit || 0
              ).toLocaleString('en-NG')}
            </div>
          </div>

          <strong>
            {Number(
              item.successful_orders || 0
            ).toLocaleString()}
          </strong>
        </div>
      ))
    )}
  </div>
</div>

      <div
        className="admin-actions"
        style={{
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '20px'
        }}
      >
        {[
          ['all', 'All'],
          ['active', 'Active'],
          ['cooling', 'Cooling'],
          ['inactive', 'Inactive'],
          ['never_purchased', 'Never Purchased']
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="smallbtn"
            onClick={() => setFilter(value)}
            disabled={filter === value}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div className="notice">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="form-card">
          <p>Loading customer activity...</p>
        </div>
      ) : customers.length === 0 ? (
        <div className="form-card">
          <p>No customers found.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Successful</th>
                <th>Refunded</th>
                <th>Refund Rate</th>
                <th>Failed</th>
                <th>Total Spent</th>
                <th>Profit</th>
                <th>Last Purchase</th>
                <th>Days</th>
                <th>Activity</th>
                <th>Contact</th>
              </tr>
            </thead>

            <tbody>
              {customers.map(item => {
                const waLink =
                  whatsappLink(item.phone);
                  const totalOrders =
  Number(item.total_orders || 0);

const refundedOrders =
  Number(item.refunded_orders || 0);

const refundRate =
  totalOrders > 0
    ? (refundedOrders / totalOrders) * 100
    : 0;

                return (
                  <tr key={item.user_id}>
                    <td>
                      {item.full_name || '-'}
                    </td>

                    <td>
                      {item.phone || '-'}
                    </td>

                    <td>
                      {Number(
                        item.total_orders || 0
                      ).toLocaleString()}
                    </td>

                    <td>
                      {Number(
                        item.successful_orders || 0
                      ).toLocaleString()}
                    </td>

                    <td>
                      {Number(
                        item.refunded_orders || 0
                      ).toLocaleString()}
                    </td> 
                    <td>
  <span
    className={
      refundRate >= 30
        ? 'transaction-status status-failed'
        : ''
    }
  >
    {refundRate.toFixed(1)}%
  </span>
</td>
           

                    <td>
                      {Number(
                        item.failed_orders || 0
                      ).toLocaleString()}
                    </td>

                    <td>
                      ₦
                      {Number(
                        item.total_spent || 0
                      ).toLocaleString(
                        'en-NG',
                        {
                          minimumFractionDigits: 2
                        }
                      )}
                    </td>

                    <td>
                      ₦
                      {Number(
                        item.total_profit || 0
                      ).toLocaleString(
                        'en-NG',
                        {
                          minimumFractionDigits: 2
                        }
                      )}
                    </td>

                    <td>
                      {item.last_transaction_at
                        ? new Date(
                            item.last_transaction_at
                          ).toLocaleString(
                            'en-NG'
                          )
                        : 'Never'}
                    </td>

                    <td>
                      {item.days_since_last_transaction ??
                        '-'}
                    </td>

                    <td>
                      <span
                        className={`transaction-status status-${
                          item.activity_status ===
                          'active'
                            ? 'success'
                            : item.activity_status ===
                              'cooling'
                              ? 'processing'
                              : item.activity_status ===
                                'inactive'
                                ? 'failed'
                                : 'pending'
                        }`}
                      >
                        {activityLabel(
                          item.activity_status
                        )}
                      </span>
                    </td>

                    <td>
                      {waLink ? (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noreferrer"
                          className="smallbtn"
                          style={{
                            display: 'inline-block',
                            textDecoration: 'none'
                          }}
                        >
                          WhatsApp
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <UnverifiedCustomersPanel />
    </div>
  );
}
