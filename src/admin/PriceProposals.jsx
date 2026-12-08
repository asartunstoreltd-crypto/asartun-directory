import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

// 1) Paste this whole function into main.jsx, right ABOVE "function BulkDataPriceUpdate() {".
// 2) In the admin dashboard, change the 'data' section from:
//
//      {adminSection === 'data' && (
//        <>
//          <DataPlansManagement />
//          <BulkDataPriceUpdate />
//        </>
//      )}
//
//    to:
//
//      {adminSection === 'data' && (
//        <>
//          <PriceProposals />
//          <DataPlansManagement />
//          <BulkDataPriceUpdate />
//        </>
//      )}
//
// Uses only things already in main.jsx: useState, useEffect and `supabase`.

export function PriceProposals() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const money = (n) => `₦${Number(n).toLocaleString()}`;

  async function loadProposals() {
    setLoading(true);
    setError('');
    try {
      const { data, error: rpcError } = await supabase.rpc(
        'admin_list_price_proposals'
      );
      if (rpcError) throw rpcError;
      setProposals(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Price proposals loading error:', e);
      setError(e?.message || 'Unable to load price proposals.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProposals();
  }, []);

  async function decide(proposal, mode) {
    setError('');
    setMessage('');

    let allowLarge = false;
    if (mode !== 'reject' && proposal.large_change) {
      allowLarge = window.confirm(
        'Canjin cost ya fi 25%. Ka tabbata ba kuskure ba ne?'
      );
      if (!allowLarge) return;
    }

   const labels = {
  approve: 'Approve (both cost and selling prices will change)',
  approve_cost_only: 'Approve cost only (selling price will remain unchanged)',
  reject: 'Reject (no changes will be made)'
};
    if (
      !window.confirm(
        `${labels[mode]}\n\n${proposal.name} (${proposal.network}) @ ${proposal.provider}`
      )
    ) {
      return;
    }

    setBusyId(proposal.id);
    try {
      const { data, error: rpcError } = await supabase.rpc(
        'admin_decide_price_proposals',
        {
          p_ids: [proposal.id],
          p_mode: mode,
          p_allow_large: allowLarge
        }
      );
      if (rpcError) throw rpcError;

      if (data?.skipped?.length) {
        setError(data.skipped.map((s) => s.reason).join(' | '));
      } else {
        setMessage(
          mode === 'reject' ? 'An rufe proposal (Reject).' : 'An sabunta farashi.'
        );
      }
      await loadProposals();
    } catch (e) {
      console.error('Price proposal decision error:', e);
      setError(e?.message || 'Could not save your decision.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Price Proposals</h3>
          <p>
  If a provider changes its cost price, you will receive a Telegram
  notification, and the proposal will appear here. No prices will change
  until you click Approve.
</p>
        </div>
        <button className="smallbtn" onClick={loadProposals} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="notice">{error}</div>}
      {message && <div className="notice">{message}</div>}

      {!loading && proposals.length === 0 && !error && (
        <p>Babu proposal da ke jiran Approve.</p>
      )}

      {proposals.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>PLAN</th>
                <th>COST (Current → New)</th>
                <th>SELLING PRICE</th>
                <th>PRICE</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => {
                const busy = busyId === p.id;
                const profitApprove =
                  Number(p.new_selling) - Number(p.new_cost);
                const profitCostOnly =
                  Number(p.current_selling) - Number(p.new_cost);
                return (
                  <tr key={p.id}>
                    <td>
                      {p.name}
                      <div className="muted" style={{ fontSize: 12 }}>
                        {p.network} · {p.validity} · {p.provider} · code{' '}
                        {p.provider_plan_code}
                      </div>
                      {p.large_change && (
                        <div style={{ fontSize: 12 }}>
                          ⚠️ Canji fiye da 25%
                        </div>
                      )}
                    </td>
                    <td>
                      {money(p.current_cost)} → {money(p.new_cost)}
                    </td>
                    <td>
                      <div>
                        Approve: {money(p.current_selling)} →{' '}
                        {money(p.new_selling)}
                      </div>
                      <div className="muted" style={{ fontSize: 12 }}>
  Cost only: selling price remains at {money(p.current_selling)}
</div>
                    </td>
                    <td>
                     <div>{money(profitApprove)}</div>
<div className="muted" style={{ fontSize: 12 }}>
  ({money(profitCostOnly)} if cost only)
</div>
                    </td>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          gap: '6px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() => decide(p, 'approve')}
                        >
                          Approve
                        </button>
                        <button
                          className="smallbtn"
                          disabled={busy}
                          onClick={() => decide(p, 'approve_cost_only')}
                        >
                          Cost only
                        </button>
                        <button
                          className="smallbtn"
                          disabled={busy}
                          onClick={() => decide(p, 'reject')}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
