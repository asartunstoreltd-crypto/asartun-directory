import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { getEdgeFunctionErrorMessage } from '../lib/edgeFunctionErrors';

// Admin editor for the provider COST of NIN/BVN products.
// The backend (verify-identity-slip) takes cost from identity_provider_pricing, not from
// Service Management, so it is changed here through the admin-only admin-identity-pricing function.
// Profit shown here is only an estimate; the server records the real figures on each request.
const IDENTITY_PRODUCT_LABELS = {
  nin_premium: 'NIN Premium',
  nin_standard: 'NIN Standard',
  nin_regular: 'NIN Regular',
  nin_vnin: 'NIN vNIN',
  bvn_premium: 'BVN Premium',
  bvn_standard: 'BVN Standard',
};

// Products whose cost is held per provider in identity_provider_pricing (not in Service Management).
export const IDENTITY_COST_CODES = Object.keys(IDENTITY_PRODUCT_LABELS);

function formatIdentityNaira(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '-';
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function validateIdentityCost(raw, sellingPrice) {
  const text = String(raw ?? '').trim();

  if (text === '') return { error: 'Enter a cost.' };
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return { error: 'Use a number of 0 or more, with at most 2 decimals.' };
  }

  const value = Number(text);
  const selling = Number(sellingPrice);

  if (Number.isFinite(selling) && value > selling) {
    return { error: `Cost cannot be higher than the selling price (${formatIdentityNaira(selling)}).` };
  }

  return { value };
}

export function IdentityProviderCostEditor() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [rows, setRows] = useState([]);
  const [selling, setSelling] = useState({});
  const [drafts, setDrafts] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [savingKey, setSavingKey] = useState(null);
  const [notice, setNotice] = useState(null);

  const rowKey = (row) => `${row.provider_id}:${row.product_code}`;

  const load = async () => {
    setLoading(true);
    setLoadError('');

    try {
      const { data, error } = await supabase.functions.invoke('admin-identity-pricing', {
        body: { action: 'list' },
      });

      if (error) throw error;
      if (!data || data.success !== true) {
        throw new Error(data?.error || 'Unable to load identity pricing.');
      }

      // One row per listed provider and product, including combinations that have no cost yet
      // (saving those creates the cost row). Products without a selling price are skipped.
      const existing = new Map(
        (data.pricing || []).map((row) => [`${row.provider_id}:${row.product_code}`, row])
      );
      const sellingPrices = data.selling_prices || {};
      const codes = IDENTITY_COST_CODES.filter(
        (code) => sellingPrices[code] !== undefined && sellingPrices[code] !== null
      );

      const merged = (data.providers || [])
        .flatMap((provider) =>
          codes.map((code) => ({
            provider_id: provider.id,
            product_code: code,
            cost_price: existing.get(`${provider.id}:${code}`)?.cost_price ?? null,
            provider,
          }))
        )
        .sort(
          (a, b) =>
            (a.provider.priority ?? 0) - (b.provider.priority ?? 0) ||
            String(a.product_code).localeCompare(String(b.product_code))
        );

      setRows(merged);
      setSelling(data.selling_prices || {});
      setDrafts(
        Object.fromEntries(
          merged.map((row) => [
            rowKey(row),
            row.cost_price === null ? '' : String(Number(row.cost_price)),
          ])
        )
      );
    } catch (error) {
      setLoadError(
        await getEdgeFunctionErrorMessage(error, 'Unable to load identity pricing.')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (row) => {
    const key = rowKey(row);
    if (savingKey) return;

    const validation = validateIdentityCost(drafts[key], selling[row.product_code]);

    if (validation.error) {
      setRowErrors((current) => ({ ...current, [key]: validation.error }));
      return;
    }

    setSavingKey(key);
    setRowErrors((current) => ({ ...current, [key]: '' }));
    setNotice(null);

    try {
      const { data, error } = await supabase.functions.invoke('admin-identity-pricing', {
        body: {
          action: 'update',
          provider_id: row.provider_id,
          product_code: row.product_code,
          cost_price: validation.value,
        },
      });

      if (error) throw error;
      if (!data || data.success !== true || !data.result) {
        throw new Error(data?.error || 'The cost could not be saved.');
      }

      // Show what the database really stored, not what was typed.
      const stored = Number(data.result.cost_price);

      setRows((current) =>
        current.map((item) =>
          rowKey(item) === key ? { ...item, cost_price: stored } : item
        )
      );
      setDrafts((current) => ({ ...current, [key]: String(stored) }));
      setNotice({
        type: 'success',
        text: `${row.provider.name || row.provider.code} · ${
          IDENTITY_PRODUCT_LABELS[row.product_code] || row.product_code
        } cost ${data.result.created ? 'created at' : 'is now'} ${formatIdentityNaira(stored)}. It applies to new requests only.`,
      });
    } catch (error) {
      setNotice({
        type: 'error',
        text: await getEdgeFunctionErrorMessage(error, 'The cost could not be saved.'),
      });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div style={{ marginTop: '28px' }}>
      <h3>NIN / BVN Provider Cost</h3>
      <p>
        This is what each provider charges ASARTUN per request. It is used to calculate
        profit. The selling price is managed in Service Management. Changes apply to new
        requests only; past requests keep the cost they were created with.
      </p>

      {notice && (
        <div
          className="notice"
          role={notice.type === 'error' ? 'alert' : 'status'}
          style={notice.type === 'error' ? { color: '#b42318' } : undefined}
        >
          {notice.text}
        </div>
      )}

      <div className="admin-table-wrapper">
        {loading ? (
          <p>Loading provider costs...</p>
        ) : loadError ? (
          <div role="alert">
            <p style={{ color: '#b42318' }}>{loadError}</p>
            <button type="button" className="smallbtn" onClick={load}>
              Try Again
            </button>
          </div>
        ) : rows.length === 0 ? (
          <p>No identity providers or priced NIN/BVN products found.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Product</th>
                <th>Selling Price</th>
                <th>Cost (₦)</th>
                <th>Est. Profit</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const key = rowKey(row);
                const saving = savingKey === key;
                const draft = drafts[key] ?? '';
                const check = validateIdentityCost(draft, selling[row.product_code]);
                const unchanged =
                  !check.error &&
                  row.cost_price !== null &&
                  Number(check.value) === Number(row.cost_price);

                return (
                  <tr key={key}>
                    <td>{row.provider.name || row.provider.code}</td>
                    <td>{IDENTITY_PRODUCT_LABELS[row.product_code] || row.product_code}</td>
                    <td>{formatIdentityNaira(selling[row.product_code])}</td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={draft}
                        disabled={saving}
                        aria-label={`Cost for ${row.product_code}`}
                        aria-invalid={rowErrors[key] ? 'true' : 'false'}
                        style={{ width: '100px' }}
                        onChange={(e) => {
                          setDrafts((current) => ({ ...current, [key]: e.target.value }));
                          setRowErrors((current) => ({ ...current, [key]: '' }));
                        }}
                      />
                      {row.cost_price === null && !rowErrors[key] && (
                        <div style={{ fontSize: '12px' }}>
                          No cost set yet. Saving will create it.
                        </div>
                      )}
                      {rowErrors[key] && (
                        <div role="alert" style={{ color: '#b42318', fontSize: '12px' }}>
                          {rowErrors[key]}
                        </div>
                      )}
                    </td>
                    <td>
                      {check.error
                        ? '-'
                        : formatIdentityNaira(Number(selling[row.product_code]) - check.value)}
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={saving || Boolean(savingKey) || unchanged}
                        onClick={() => save(row)}
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
