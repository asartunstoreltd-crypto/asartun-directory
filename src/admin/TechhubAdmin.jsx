import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { getEdgeFunctionErrorMessage } from '../lib/edgeFunctionErrors';

// Admin screen for the TechHub services: set cost / selling price / on-off, see the requests that
// need attention, ask TechHub about waiting tickets, and refund a request that cannot be completed.
// All changes go through the admin-techhub Edge Function (admin check + audit log on the server).
const MONEY = /^\d+(\.\d{1,2})?$/;

const naira = value => {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '-';
};

const STATUS_LABELS = {
  debited: 'Debited (not sent)',
  pending: 'Waiting at TechHub',
  reconciliation_required: 'Needs review',
};

async function callAdmin(body) {
  const { data, error } = await supabase.functions.invoke('admin-techhub', { body });
  if (error) throw error;
  if (!data || data.success !== true) throw new Error(data?.error || 'The request failed.');
  return data;
}

export function TechhubAdmin() {
  const [services, setServices] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [savingCode, setSavingCode] = useState(null);

  const [requests, setRequests] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      const [servicesData, requestsData] = await Promise.all([callAdmin({ action: 'list_services' }), callAdmin({ action: 'list_requests' })]);

      setServices(servicesData.services || []);
      setRequests(requestsData.requests || []);
      setDrafts(
        Object.fromEntries(
          (servicesData.services || []).map(service => [
            service.code,
            {
              cost: service.cost_price === null ? '' : String(Number(service.cost_price)),
              selling: service.selling_price === null ? '' : String(Number(service.selling_price)),
              active: service.active === true,
            },
          ])
        )
      );
    } catch (error) {
      setLoadError(await getEdgeFunctionErrorMessage(error, 'Unable to load TechHub services.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function updateDraft(code, patch) {
    setDrafts(current => ({ ...current, [code]: { ...current[code], ...patch } }));
    setRowErrors(current => ({ ...current, [code]: '' }));
  }

  async function saveService(service) {
    if (savingCode) return;

    const draft = drafts[service.code];
    const cost = draft.cost.trim();
    const selling = draft.selling.trim();
    let problem = '';

    if (cost && !MONEY.test(cost)) problem = 'Cost must be a number with at most 2 decimals.';
    else if (selling && !MONEY.test(selling)) problem = 'Selling price must be a number with at most 2 decimals.';
    else if (draft.active && !(Number(selling) > 0)) problem = 'Set a selling price above 0 before switching this service on.';
    else if (cost && selling && Number(selling) < Number(cost)) problem = 'The selling price cannot be lower than the cost.';

    if (problem) {
      setRowErrors(current => ({ ...current, [service.code]: problem }));
      return;
    }

    setSavingCode(service.code);
    setNotice(null);

    try {
      const data = await callAdmin({
        action: 'update_service',
        code: service.code,
        cost_price: cost === '' ? null : Number(cost),
        selling_price: selling === '' ? null : Number(selling),
        active: draft.active,
      });

      // Show what the database stored.
      const stored = data.result || {};
      setServices(current =>
        current.map(item =>
          item.code === service.code
            ? { ...item, cost_price: stored.cost_price, selling_price: stored.selling_price, active: stored.active }
            : item
        )
      );
      setNotice({ type: 'success', text: `${service.name} saved.` });
    } catch (error) {
      setNotice({ type: 'error', text: await getEdgeFunctionErrorMessage(error, 'Unable to save.') });
    } finally {
      setSavingCode(null);
    }
  }

  async function syncPending() {
    if (syncing) return;
    setSyncing(true);
    setNotice(null);

    try {
      const data = await callAdmin({ action: 'sync_pending' });
      setNotice({
        type: 'success',
        text: `Checked ${data.checked}: ${data.completed} completed, ${data.refunded} refunded, ${data.still_pending} still waiting, ${data.needs_review} need review${data.throttled ? `, ${data.throttled} checked a moment ago` : ''}.`,
      });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: await getEdgeFunctionErrorMessage(error, 'Unable to check the tickets.') });
    } finally {
      setSyncing(false);
    }
  }

  async function confirmRefund() {
    if (refunding || !refundTarget) return;

    if (refundReason.trim().length < 10) {
      setNotice({ type: 'error', text: 'Enter a clear reason of at least 10 characters.' });
      return;
    }

    setRefunding(true);
    setNotice(null);

    try {
      const data = await callAdmin({ action: 'refund_request', request_id: refundTarget.id, reason: refundReason.trim() });
      setNotice({
        type: 'success',
        text: data.result?.already_refunded
          ? 'This request had already been refunded. Nothing was changed.'
          : `Refunded ${naira(data.result?.refunded_amount)} to ${refundTarget.customer}.`,
      });
      setRefundTarget(null);
      setRefundReason('');
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: await getEdgeFunctionErrorMessage(error, 'Unable to refund.') });
    } finally {
      setRefunding(false);
    }
  }

  return (
    <div className="admin-section">
      <h2>TechHub Services</h2>
      <p>
        Set what each service costs ASARTUN and what customers pay, and switch services on. New services start
        switched off with no price.
      </p>

      {notice && (
        <div className="notice" role={notice.type === 'error' ? 'alert' : 'status'} style={notice.type === 'error' ? { color: '#b42318' } : undefined}>
          {notice.text}
        </div>
      )}

      {loading ? (
        <p>Loading...</p>
      ) : loadError ? (
        <div role="alert">
          <p style={{ color: '#b42318' }}>{loadError}</p>
          <button type="button" className="smallbtn" onClick={load}>Try Again</button>
        </div>
      ) : (
        <>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr><th>Service</th><th>Type</th><th>Cost (₦)</th><th>Selling price (₦)</th><th>On</th><th>Action</th></tr>
              </thead>
              <tbody>
                {services.map(service => {
                  const draft = drafts[service.code] || { cost: '', selling: '', active: false };
                  const saving = savingCode === service.code;
                  return (
                    <tr key={service.code}>
                      <td>{service.name}<br /><small>{service.code}</small></td>
                      <td>{service.kind === 'async' ? 'Agent' : 'Instant'}</td>
                      <td>
                        <input type="text" inputMode="decimal" style={{ width: '90px' }} value={draft.cost} disabled={saving} aria-label={`Cost for ${service.code}`} onChange={e => updateDraft(service.code, { cost: e.target.value })} />
                      </td>
                      <td>
                        <input type="text" inputMode="decimal" style={{ width: '90px' }} value={draft.selling} disabled={saving} aria-label={`Selling price for ${service.code}`} onChange={e => updateDraft(service.code, { selling: e.target.value })} />
                      </td>
                      <td>
                        <input type="checkbox" checked={draft.active} disabled={saving} aria-label={`Switch ${service.code} on`} onChange={e => updateDraft(service.code, { active: e.target.checked })} />
                      </td>
                      <td>
                        <button type="button" disabled={saving || Boolean(savingCode)} onClick={() => saveService(service)}>{saving ? 'Saving...' : 'Save'}</button>
                        {rowErrors[service.code] && <div role="alert" style={{ color: '#b42318', fontSize: '12px' }}>{rowErrors[service.code]}</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginTop: '24px' }}>Requests that need attention</h3>
          <div style={{ marginBottom: '10px' }}>
            <button type="button" className="smallbtn" disabled={syncing} onClick={syncPending}>
              {syncing ? 'Checking...' : 'Check all waiting tickets'}
            </button>{' '}
            <button type="button" className="smallbtn" disabled={loading} onClick={load}>Refresh</button>
          </div>

          {requests.length === 0 ? (
            <p>Nothing needs attention.</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr><th>Customer</th><th>Service</th><th>Amount</th><th>Status</th><th>Ticket</th><th>Note</th><th>Date</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {requests.map(request => (
                    <tr key={request.id}>
                      <td>{request.customer}</td>
                      <td>{request.service_name}<br /><small>{Object.values(request.input_summary || {}).join(' ')}</small></td>
                      <td>{naira(request.amount)}</td>
                      <td>{STATUS_LABELS[request.status] || request.status}{request.provider_status ? <><br /><small>{request.provider_status}</small></> : null}</td>
                      <td>{request.ticket_id || '-'}</td>
                      <td><small>{request.provider_message || '-'}</small></td>
                      <td>{new Date(request.created_at).toLocaleString()}</td>
                      <td>
                        <button type="button" onClick={() => { setRefundTarget(request); setRefundReason(''); setNotice(null); }}>Refund</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {refundTarget && (
            <div className="form-card" role="alertdialog" style={{ marginTop: '14px' }}>
              <h3>Refund {naira(refundTarget.amount)} to {refundTarget.customer}?</h3>
              <p>
                {refundTarget.service_name}. Only refund after confirming with TechHub that it was not delivered. The amount is read from the
                wallet ledger by the server, and a request can only be refunded once.
              </p>
              <label>
                Reason (at least 10 characters)
                <textarea value={refundReason} disabled={refunding} onChange={e => setRefundReason(e.target.value)} rows={3} />
              </label>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="smallbtn" disabled={refunding} onClick={() => setRefundTarget(null)}>Cancel</button>
                <button type="button" className="primary" disabled={refunding || refundReason.trim().length < 10} onClick={confirmRefund}>
                  {refunding ? 'Refunding...' : 'Confirm Refund'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
