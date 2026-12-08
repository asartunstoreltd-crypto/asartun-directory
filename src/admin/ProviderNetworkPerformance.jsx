import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function ProviderNetworkPerformance() {
  const [loading, setLoading] = useState(true);
  const [networkStats, setNetworkStats] = useState([]);
  const [providerStats, setProviderStats] = useState([]);

  useEffect(() => {
    loadPerformance();
  }, []);

  async function loadPerformance() {
    try {
      setLoading(true);

      const { data: orders, error } = await supabase
        .from('orders')
        .select(`
          id,
          network,
          provider_id,
          amount,
          cost_price,
          profit,
          status,
          service_providers (
            name
          )
        `)
        .eq('order_type', 'data');

      if (error) throw error;

      const rows = orders || [];

      // ================================
      // NETWORK PERFORMANCE
      // ================================
      const networkMap = {};

      rows.forEach(order => {
        const key = order.network || 'Unknown';

        if (!networkMap[key]) {
          networkMap[key] = {
            name: key,
            total: 0,
            success: 0,
            refunded: 0,
            failed: 0,
            processing: 0,
            revenue: 0,
            profit: 0
          };
        }

        const item = networkMap[key];

        item.total += 1;

        if (order.status === 'success') {
          item.success += 1;
          item.revenue += Number(order.amount || 0);
          item.profit += Number(order.profit || 0);
        }

        if (order.status === 'refunded') {
          item.refunded += 1;
        }

        if (order.status === 'failed') {
          item.failed += 1;
        }

        if (
          order.status === 'processing' ||
          order.status === 'pending'
        ) {
          item.processing += 1;
        }
      });

      const networkList = Object.values(networkMap).map(item => ({
        ...item,
        successRate:
          item.total > 0
            ? (item.success / item.total) * 100
            : 0,
        refundRate:
          item.total > 0
            ? (item.refunded / item.total) * 100
            : 0,
        failureRate:
          item.total > 0
            ? (item.failed / item.total) * 100
            : 0
      }));

      networkList.sort(
        (a, b) => b.total - a.total
      );

      setNetworkStats(networkList);

      // ================================
      // PROVIDER PERFORMANCE
      // ================================
      const providerMap = {};

      rows.forEach(order => {
        const providerName =
          order.service_providers?.name ||
          order.provider_id ||
          'Unknown Provider';

        if (!providerMap[providerName]) {
          providerMap[providerName] = {
            name: providerName,
            total: 0,
            success: 0,
            refunded: 0,
            failed: 0,
            processing: 0,
            revenue: 0,
            profit: 0
          };
        }

        const item = providerMap[providerName];

        item.total += 1;

        if (order.status === 'success') {
          item.success += 1;
          item.revenue += Number(order.amount || 0);
          item.profit += Number(order.profit || 0);
        }

        if (order.status === 'refunded') {
          item.refunded += 1;
        }

        if (order.status === 'failed') {
          item.failed += 1;
        }

        if (
          order.status === 'processing' ||
          order.status === 'pending'
        ) {
          item.processing += 1;
        }
      });

      const providerList = Object.values(providerMap).map(item => ({
        ...item,
        successRate:
          item.total > 0
            ? (item.success / item.total) * 100
            : 0,
        refundRate:
          item.total > 0
            ? (item.refunded / item.total) * 100
            : 0,
        failureRate:
          item.total > 0
            ? (item.failed / item.total) * 100
            : 0
      }));

      providerList.sort(
        (a, b) => b.total - a.total
      );

      setProviderStats(providerList);

    } catch (error) {
      console.error(
        'Performance monitor error:',
        error
      );
    } finally {
      setLoading(false);
    }
  }

  function money(value) {
    return `₦${Number(value || 0).toLocaleString(
      'en-NG',
      {
        minimumFractionDigits: 2
      }
    )}`;
  }

  function rateClass(rate) {
    if (rate >= 30) {
      return 'transaction-status status-failed';
    }

    return '';
  }

  if (loading) {
    return (
      <div className="admin-section">
        <p>Loading performance data...</p>
      </div>
    );
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Provider / Network Performance</h2>
          <p className="muted">
            Monitor transaction success, refunds,
            failures and profitability.
          </p>
        </div>

        <button
          className="smallbtn"
          onClick={loadPerformance}
        >
          Refresh
        </button>
      </div>

      {/* NETWORK PERFORMANCE */}

      <h3 style={{ marginTop: '20px' }}>
        Network Performance
      </h3>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Network</th>
              <th>Total</th>
              <th>Success</th>
              <th>Success Rate</th>
              <th>Refunded</th>
              <th>Refund Rate</th>
              <th>Failed</th>
              <th>Failure Rate</th>
              <th>Processing</th>
              <th>Revenue</th>
              <th>Profit</th>
            </tr>
          </thead>

          <tbody>
            {networkStats.map(item => (
              <tr key={item.name}>
                <td>
                  <strong>{item.name}</strong>
                </td>

                <td>{item.total}</td>
                <td>{item.success}</td>

                <td>
                  {item.successRate.toFixed(1)}%
                </td>

                <td>{item.refunded}</td>

                <td>
                  <span
                    className={rateClass(
                      item.refundRate
                    )}
                  >
                    {item.refundRate.toFixed(1)}%
                  </span>
                </td>

                <td>{item.failed}</td>

                <td>
                  <span
                    className={rateClass(
                      item.failureRate
                    )}
                  >
                    {item.failureRate.toFixed(1)}%
                  </span>
                </td>

                <td>{item.processing}</td>

                <td>{money(item.revenue)}</td>
                <td>{money(item.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PROVIDER PERFORMANCE */}

      <h3 style={{ marginTop: '30px' }}>
        Provider Performance
      </h3>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Provider</th>
              <th>Total</th>
              <th>Success</th>
              <th>Success Rate</th>
              <th>Refunded</th>
              <th>Refund Rate</th>
              <th>Failed</th>
              <th>Failure Rate</th>
              <th>Processing</th>
              <th>Revenue</th>
              <th>Profit</th>
            </tr>
          </thead>

          <tbody>
            {providerStats.map(item => (
              <tr key={item.name}>
                <td>
                  <strong>{item.name}</strong>
                </td>

                <td>{item.total}</td>
                <td>{item.success}</td>

                <td>
                  {item.successRate.toFixed(1)}%
                </td>

                <td>{item.refunded}</td>

                <td>
                  <span
                    className={rateClass(
                      item.refundRate
                    )}
                  >
                    {item.refundRate.toFixed(1)}%
                  </span>
                </td>

                <td>{item.failed}</td>

                <td>
                  <span
                    className={rateClass(
                      item.failureRate
                    )}
                  >
                    {item.failureRate.toFixed(1)}%
                  </span>
                </td>

                <td>{item.processing}</td>

                <td>{money(item.revenue)}</td>
                <td>{money(item.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
