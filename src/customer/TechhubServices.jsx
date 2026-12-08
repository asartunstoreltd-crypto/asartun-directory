import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';
import { Action } from '../components/ui';

// TechHub services: BVN Retrieval, NIN Validation (an agent processes them, so they stay "waiting"
// until done) and instant lookups (TIN, CAC, bank, plate). Prices, fields and on/off come from the
// database; the server (techhub-request) charges the wallet and talks to TechHub.
const CATEGORY_LABELS = {
  bvn: 'BVN',
  nin: 'NIN',
  tin: 'TIN',
  cac: 'CAC (Company records)',
  vehicle: 'Vehicles',
  bank: 'Bank accounts',
};

const STATUS_LABELS = {
  created: 'Starting',
  debited: 'Processing',
  pending: 'Waiting for agent',
  completed: 'Completed',
  refunded: 'Refunded',
  failed: 'Not charged',
  reconciliation_required: 'Being verified',
};

const REQUEST_COLUMNS =
  'id, service_code, service_name, kind, amount, status, ticket_id, provider_status, provider_message, input_summary, result, created_at, completed_at';

function naira(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '-';
}

// What a failed Edge Function call said (customer-friendly: no HTTP codes).
async function readInvokeError(error) {
  const response = error && error.context;
  let body = null;

  try {
    if (response && typeof response.json === 'function') body = await response.json();
  } catch {
    body = null;
  }

  return {
    network: !response,
    body,
    message: body?.error || body?.message || null,
  };
}

function validateField(field, rawValue) {
  const value = String(rawValue ?? '').trim();

  if (!value) return `${field.label || field.name} is required.`;
  if (field.type === 'select') {
    return (field.options || []).some(option => option.value === value)
      ? ''
      : `Choose a valid ${field.label || field.name}.`;
  }
  if (field.pattern) {
    try {
      if (!new RegExp(field.pattern).test(value)) return `${field.label || field.name} is not valid.`;
    } catch {
      return '';
    }
  }
  return '';
}

function labelFor(key) {
  return String(key).replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
}

// Shows any provider answer as a tidy list (nested answers are indented).
function ResultView({ data, depth = 0 }) {
  if (data === null || data === undefined || data === '') return null;

  if (typeof data !== 'object') {
    return <span>{String(data)}</span>;
  }

  const entries = Array.isArray(data)
    ? data.map((value, index) => [String(index + 1), value])
    : Object.entries(data);

  return (
    <div style={{ marginLeft: depth ? '12px' : 0 }}>
      {entries
        .filter(([key, value]) => value !== null && value !== undefined && value !== '' && !/api[_-]?key/i.test(key))
        .map(([key, value]) =>
          typeof value === 'object' ? (
            <div key={key} style={{ marginTop: '6px' }}>
              <b>{labelFor(key)}</b>
              <ResultView data={value} depth={depth + 1} />
            </div>
          ) : (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '4px 0', borderBottom: '1px solid rgba(11,74,53,0.12)' }}>
              <span>{labelFor(key)}</span>
              <b style={{ textAlign: 'right', wordBreak: 'break-word' }}>{String(value)}</b>
            </div>
          )
        )}
    </div>
  );
}

export function TechhubServices({ onSuccess }) {
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState('');

  const [selected, setSelected] = useState(null);
  const [values, setValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [step, setStep] = useState('list'); // list | form | confirm | result
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);

  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [checkingId, setCheckingId] = useState(null);
  const [openRequestId, setOpenRequestId] = useState(null);

  // One key per purchase attempt: tapping twice, or retrying after a lost connection, can never charge twice.
  const attemptKey = useRef(null);
  const submittingRef = useRef(false);

  const loadServices = useCallback(async () => {
    setLoadingServices(true);
    setServicesError('');

    try {
      const { data, error } = await supabase.rpc('list_techhub_services');
      if (error) throw error;
      setServices(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('TechHub services error:', error);
      setServicesError('Unable to load the services. Please try again.');
    } finally {
      setLoadingServices(false);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    setLoadingRequests(true);

    try {
      const { data, error } = await supabase
        .from('techhub_requests')
        .select(REQUEST_COLUMNS)
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) throw error;
      setRequests(Array.isArray(data) ? data : []);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('TechHub requests error:', error);
      return [];
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  const checkStatus = useCallback(async requestId => {
    setCheckingId(requestId);

    try {
      const { data, error } = await supabase.functions.invoke('techhub-request', {
        body: { action: 'status', request_id: requestId },
      });

      if (error) throw error;

      if (data?.success && data.request) {
        setRequests(current => current.map(item => (item.id === requestId ? { ...item, ...data.request } : item)));
        if (data.request.status === 'completed' || data.request.status === 'refunded') {
          if (onSuccess) onSuccess();
        }
      }
    } catch (error) {
      const info = await readInvokeError(error);
      setMessage(info.message || 'Could not check the status now. Try again in a moment.');
    } finally {
      setCheckingId(null);
    }
  }, [onSuccess]);

  useEffect(() => {
    loadServices();

    (async () => {
      const rows = await loadRequests();
      // Look once at the first few waiting requests when the screen opens.
      rows.filter(row => row.status === 'pending').slice(0, 3).forEach(row => checkStatus(row.id));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openService(service) {
    setSelected(service);
    setValues({});
    setFieldErrors({});
    setPin('');
    setMessage('');
    setResult(null);
    attemptKey.current = null;
    setStep('form');
  }

  function backToList() {
    if (submittingRef.current) return;
    setSelected(null);
    setStep('list');
    setPin('');
    setMessage('');
    setResult(null);
    attemptKey.current = null;
    loadRequests();
  }

  function continueToConfirm() {
    const errors = {};

    (selected.fields || []).forEach(field => {
      const problem = validateField(field, values[field.name]);
      if (problem) errors[field.name] = problem;
    });

    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    if (!attemptKey.current) attemptKey.current = crypto.randomUUID();
    setMessage('');
    setPin('');
    setStep('confirm');
  }

  async function submit() {
    if (submittingRef.current) return;

    if (!/^\d{4}$/.test(pin)) {
      setMessage('Enter your 4-digit Transaction PIN.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setMessage('');

    try {
      const { data, error } = await supabase.functions.invoke('techhub-request', {
        body: {
          action: 'submit',
          service: selected.code,
          fields: Object.fromEntries((selected.fields || []).map(field => [field.name, String(values[field.name] ?? '').trim()])),
          idempotency_key: attemptKey.current,
          transaction_pin: pin,
        },
      });

      if (error) throw error;

      if (data?.success) {
        attemptKey.current = null;
        setResult({ kind: data.request?.status === 'completed' ? 'completed' : 'pending', request: data.request, message: data.message });
        setStep('result');
        if (onSuccess) onSuccess();
        loadRequests();
        return;
      }

      // 202 "being verified": keep the key so a retry returns the SAME request.
      setResult({ kind: 'verifying', request: data?.request, message: data?.error || 'This request is being verified. Do not retry yet.' });
      setStep('result');
      if (onSuccess) onSuccess();
      loadRequests();
    } catch (error) {
      const info = await readInvokeError(error);

      if (info.network) {
        // We do not know whether it reached the server. Keep the key; retrying is safe.
        setMessage('We could not confirm the request. It may or may not have gone through: check "My requests" below before trying again. Tapping Pay again is safe.');
        return;
      }

      attemptKey.current = null;

      if (info.body?.pin_required) {
        setMessage(info.message || 'Invalid Transaction PIN.');
        attemptKey.current = crypto.randomUUID();
        return;
      }

      setResult({ kind: info.body?.refunded ? 'refunded' : 'failed', request: info.body?.request, message: info.message || 'This request did not go through.' });
      setStep('result');
      if (info.body?.refunded && onSuccess) onSuccess();
      loadRequests();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const grouped = services.reduce((groups, service) => {
    (groups[service.category] = groups[service.category] || []).push(service);
    return groups;
  }, {});

  // --------------------------------------------------------------------------- screens
  if (step === 'form' && selected) {
    return (
      <div className="form-card">
        <button type="button" className="smallbtn" onClick={backToList}>← Back</button>
        <h2 style={{ marginTop: '14px' }}>{selected.name}</h2>
        <p>{selected.description}</p>
        <p><b>Price: {naira(selected.selling_price)}</b></p>

        {(selected.fields || []).map(field => (
          <label key={field.name} style={{ display: 'block', marginTop: '12px' }}>
            {field.label || field.name}
            {field.type === 'select' ? (
              <select value={values[field.name] || ''} onChange={e => setValues(current => ({ ...current, [field.name]: e.target.value }))}>
                <option value="">Select...</option>
                {(field.options || []).map(option => (
                  <option key={option.value} value={option.value}>{option.label || option.value}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                autoComplete="off"
                inputMode={field.inputMode || 'text'}
                maxLength={field.maxLength || 80}
                placeholder={field.placeholder || ''}
                value={values[field.name] || ''}
                onChange={e => setValues(current => ({ ...current, [field.name]: e.target.value }))}
              />
            )}
            {field.help && <small>{field.help}</small>}
            {fieldErrors[field.name] && <div role="alert" style={{ color: '#b42318', fontSize: '13px' }}>{fieldErrors[field.name]}</div>}
          </label>
        ))}

        <button type="button" className="primary full" style={{ marginTop: '16px' }} onClick={continueToConfirm}>Continue</button>
      </div>
    );
  }

  if (step === 'confirm' && selected) {
    return (
      <div className="form-card">
        <h2>Confirm {selected.name}</h2>
        {(selected.fields || []).map(field => (
          <div key={field.name} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '6px 0' }}>
            <span>{field.label || field.name}</span>
            <b>{field.type === 'select' ? (field.options || []).find(o => o.value === values[field.name])?.label || values[field.name] : values[field.name]}</b>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
          <span>Amount to pay</span><b>{naira(selected.selling_price)}</b>
        </div>
        {selected.kind === 'async' && (
          <p><small>An agent processes this request, so the answer is not instant. Track it under "My requests". If it cannot be completed, your wallet is refunded.</small></p>
        )}

        <label style={{ display: 'block', marginTop: '12px' }}>
          Transaction PIN
          <input type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="4-digit PIN" value={pin} disabled={submitting} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </label>

        {message && <div className="notice" role="alert">{message}</div>}

        <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
          <button type="button" className="smallbtn" disabled={submitting} onClick={() => setStep('form')}>Edit</button>
          <button type="button" className="primary full" disabled={submitting} onClick={submit}>
            {submitting ? 'Please wait...' : `Pay ${naira(selected.selling_price)}`}
          </button>
        </div>
      </div>
    );
  }

  if (step === 'result' && result) {
    const titles = { completed: 'Completed', pending: 'Request submitted', verifying: 'Being verified', refunded: 'Wallet refunded', failed: 'Not completed' };
    return (
      <div className="form-card">
        <h2>{titles[result.kind] || 'Result'}</h2>
        {result.message && <p>{result.message}</p>}
        {result.request?.result && <ResultView data={result.request.result} />}
        {result.kind === 'pending' && result.request?.ticket_id && <p><small>Reference: {result.request.ticket_id}</small></p>}
        {result.kind === 'verifying' && <p><small>Your wallet may have been charged. Do not pay again; if it is not resolved soon, contact support.</small></p>}
        <button type="button" className="primary full" style={{ marginTop: '16px' }} onClick={backToList}>Done</button>
      </div>
    );
  }

  return (
    <div>
      <div className="section-title">
        <div>
          <h2>Verification &amp; Business Services</h2>
          <p>BVN, NIN, TIN, CAC, bank and vehicle checks</p>
        </div>
      </div>

      {message && <div className="notice" role="alert">{message}</div>}

      {loadingServices ? (
        <p>Loading services...</p>
      ) : servicesError ? (
        <div role="alert">
          <p>{servicesError}</p>
          <button type="button" className="smallbtn" onClick={loadServices}>Try again</button>
        </div>
      ) : services.length === 0 ? (
        <p>No services are available right now.</p>
      ) : (
        Object.keys(grouped).map(category => (
          <div key={category} style={{ marginTop: '14px' }}>
            <h3>{CATEGORY_LABELS[category] || labelFor(category)}</h3>
            <div className="cards">
              {grouped[category].map(service => (
                <Action key={service.code} title={service.name} text={`${naira(service.selling_price)} · ${service.kind === 'async' ? 'Agent processes it' : 'Instant'}`} onClick={() => openService(service)} />
              ))}
            </div>
          </div>
        ))
      )}

      <div style={{ marginTop: '24px' }}>
        <h3>My requests</h3>
        {loadingRequests ? (
          <p>Loading...</p>
        ) : requests.length === 0 ? (
          <p>You have not made any request yet.</p>
        ) : (
          requests.map(request => (
            <div key={request.id} className="form-card" style={{ marginTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                <b>{request.service_name}</b>
                <span>{STATUS_LABELS[request.status] || request.status}</span>
              </div>
              <small>
                {new Date(request.created_at).toLocaleString()} · {naira(request.amount)}
                {request.input_summary ? ` · ${Object.values(request.input_summary).join(' ')}` : ''}
              </small>
              {request.provider_message && request.status !== 'completed' && <p><small>{request.provider_message}</small></p>}
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap' }}>
                {request.status === 'pending' && (
                  <button type="button" className="smallbtn" disabled={checkingId === request.id} onClick={() => checkStatus(request.id)}>
                    {checkingId === request.id ? 'Checking...' : 'Check status'}
                  </button>
                )}
                {request.status === 'completed' && request.result && (
                  <button type="button" className="smallbtn" onClick={() => setOpenRequestId(openRequestId === request.id ? null : request.id)}>
                    {openRequestId === request.id ? 'Hide result' : 'View result'}
                  </button>
                )}
              </div>
              {openRequestId === request.id && request.result && <div style={{ marginTop: '8px' }}><ResultView data={request.result} /></div>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
