import React, { useState } from 'react';
import { supabase } from '../supabase';

export function BulkDataPriceUpdate() {
  const PROVIDERS = [
    { code: 'n3tdata', label: 'N3T' },
    { code: 'bilalsadasub', label: 'Bilalsadasub' },
    { code: 'legitdataway', label: 'Legitdataway' },
    { code: 'maskawasub', label: 'Maskawasub' }
  ];

  const [providerCode, setProviderCode] = useState('n3tdata');
  const [bulkText, setBulkText] = useState('');
  const [allowLarge, setAllowLarge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resultMessage, setResultMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [items, setItems] = useState([]);
  const [notFound, setNotFound] = useState([]);
  const [ambiguous, setAmbiguous] = useState([]);
  const [skipped, setSkipped] = useState([]);
  const [previewKey, setPreviewKey] = useState('');

  const currentKey = `${providerCode}|${bulkText.trim()}|${allowLarge}`;
  const canUpdate = !busy && previewKey === currentKey && items.length > 0;

  function parseBulkText(text) {
    const lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const parsed = [];
    const invalid = [];

    lines.forEach((line, index) => {
      const parts = line.split(/[,\t ]+/).filter(Boolean);
      if (parts.length !== 2) {
        invalid.push(`Line ${index + 1}: use format PLAN_CODE,COST_PRICE`);
        return;
      }
      const costPrice = Number(parts[1]);
      if (!Number.isFinite(costPrice) || costPrice <= 0) {
        invalid.push(`Line ${index + 1}: invalid cost price`);
        return;
      }
      parsed.push({
        provider_plan_code: parts[0],
        cost_price: costPrice
      });
    });

    return { parsed, invalid };
  }

  async function callBulk(dryRun, parsed) {
    const { data, error } = await supabase.functions.invoke(
      'bulk-update-data-prices',
      {
        body: {
          provider_code: providerCode,
          dry_run: dryRun,
          allow_large_change: allowLarge,
          prices: parsed
        }
      }
    );

    if (error) {
      // Show the REAL server message, not the generic non-2xx text.
      let serverMessage = '';
      try {
        if (error.context) {
          const body = await error.context.json();
          serverMessage = body?.error || body?.message || '';
        }
      } catch {
        // keep generic message
      }
      throw new Error(serverMessage || error.message || 'Request failed.');
    }
    if (data?.error) {
      throw new Error(data.error);
    }
    return data;
  }

  async function run(dryRun) {
    setErrorMessage('');
    setResultMessage('');

    const { parsed, invalid } = parseBulkText(bulkText);
    if (invalid.length > 0) {
      setErrorMessage(invalid.join(' | '));
      return;
    }
    if (parsed.length === 0) {
      setErrorMessage('Ka saka plan code da cost price tukuna.');
      return;
    }

    if (!dryRun) {
      const label = PROVIDERS.find((p) => p.code === providerCode)?.label;
      const confirmed = window.confirm(
        `Update prices na ${items.length} plans a ${label}?`
      );
      if (!confirmed) return;
    }

    setBusy(true);
    try {
      const data = await callBulk(dryRun, parsed);
      setItems(data.items || []);
      setNotFound(data.not_found || []);
      setAmbiguous(data.ambiguous || []);
      setSkipped(data.skipped || []);

      if (dryRun) {
        setPreviewKey(currentKey);
        setResultMessage(
          `Preview: ${(data.items || []).length} plans za a canza. Ba a canza komai tukuna.`
        );
      } else {
        setPreviewKey('');
        setResultMessage(
          `${Number(data.updated_count || 0)} plans updated successfully.`
        );
      }
    } catch (error) {
      console.error('Bulk price update error:', error);
      setErrorMessage(error?.message || 'Bulk price update failed.');
    } finally {
      setBusy(false);
    }
  }

  function clearForm() {
    setBulkText('');
    setItems([]);
    setNotFound([]);
    setAmbiguous([]);
    setSkipped([]);
    setPreviewKey('');
    setResultMessage('');
    setErrorMessage('');
  }

  const money = (n) => `₦${Number(n).toLocaleString()}`;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Bulk Data Price Update</h3>
          <p>
            Saka cost price na provider ta Provider Plan Code. Farashin
            sayarwa ana lissafa shi a server: cost har ₦1,000 +₦60, har
            ₦2,000 +₦120, sama da haka +₦180.
          </p>
        </div>
      </div>

      {errorMessage && <div className="notice">{errorMessage}</div>}
      {resultMessage && <div className="notice">{resultMessage}</div>}

      <label>
        Provider
        <select
          value={providerCode}
          onChange={(e) => setProviderCode(e.target.value)}
          disabled={busy}
        >
          {PROVIDERS.map((p) => (
            <option key={p.code} value={p.code}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <label style={{ marginTop: '12px', display: 'block' }}>
        Plan Code, Cost Price
        <textarea
          rows="10"
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder={`108,800
109,1550
110,2500
111,3500`}
        />
      </label>

      <label
        style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          marginTop: '10px'
        }}
      >
        <input
          type="checkbox"
          checked={allowLarge}
          onChange={(e) => setAllowLarge(e.target.checked)}
          disabled={busy}
        />
        Ba da damar canjin cost fiye da 30% (idan ka tabbata ba kuskure ba ne)
      </label>

      <div
        style={{
          display: 'flex',
          gap: '10px',
          marginTop: '12px',
          flexWrap: 'wrap'
        }}
      >
        <button
          className="smallbtn"
          onClick={() => run(true)}
          disabled={busy}
        >
          {busy ? 'Aiki...' : 'Preview Prices'}
        </button>
        <button
          className="primary"
          onClick={() => run(false)}
          disabled={!canUpdate}
          title={
            canUpdate
              ? ''
              : 'Fara da Preview, kuma kada ka canza rubutun bayansa'
          }
        >
          Update Prices
        </button>
        <button className="smallbtn" onClick={clearForm} disabled={busy}>
          Clear
        </button>
      </div>

      {items.length > 0 && (
        <div style={{ marginTop: '18px', overflowX: 'auto' }}>
          <table style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Plan</th>
                <th>Network</th>
                <th>Cost (tsoho → sabo)</th>
                <th>Farashin sayarwa (tsoho → sabo)</th>
                <th>Riba</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.plan_id}>
                  <td>
                    {item.name}
                    <div className="muted" style={{ fontSize: 12 }}>
                      {item.validity} · code {item.provider_plan_code}
                    </div>
                  </td>
                  <td>{item.network}</td>
                  <td>
                    {money(item.old_cost)} → {money(item.new_cost)}
                  </td>
                  <td>
                    {money(item.old_selling)} → {money(item.new_selling)}
                  </td>
                  <td>{money(item.new_selling - item.new_cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {skipped.length > 0 && (
        <div className="notice" style={{ marginTop: '14px' }}>
          An tsallake ({skipped.length}):{' '}
          {skipped
            .map(
              (s) =>
                `${s.provider_plan_code} ${s.name || ''} - ${s.reason}${
                  s.change_pct ? ` (${s.change_pct}%)` : ''
                }`
            )
            .join(' | ')}
        </div>
      )}

      {ambiguous.length > 0 && (
        <div className="notice" style={{ marginTop: '14px' }}>
          Plan code ya yi daidai da plans fiye da ɗaya, ba a taɓa su ba:{' '}
          {ambiguous
            .map((a) => `${a.provider_plan_code} (${a.plans.join(' / ')})`)
            .join(' | ')}
        </div>
      )}

      {notFound.length > 0 && (
        <div className="notice" style={{ marginTop: '14px' }}>
          Ba a samu plan codes a wannan provider ba: {notFound.join(', ')}
        </div>
      )}
    </div>
  );
}
