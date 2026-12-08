import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Phone } from 'lucide-react';

export function AirtimeProductsManagement() {
  const [products, setProducts] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [network, setNetwork] = useState('MTN');
  const [providerId, setProviderId] = useState('');
  const [providerNetworkCode, setProviderNetworkCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [minAmount, setMinAmount] = useState('50');
  const [maxAmount, setMaxAmount] = useState('50000');
  const [active, setActive] = useState(true);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setErrorMessage('');

    try {
      const [
        productsResult,
        providersResult
      ] = await Promise.all([
        supabase
          .from('airtime_products')
          .select(`
            id,
            network,
            provider_id,
            provider_network_code,
            discount_percent,
            min_amount,
            max_amount,
            active,
            created_at
          `)
          .order('network'),

        supabase
          .from('service_providers')
          .select(`
            id,
            name,
            code,
            active
          `)
          .order('name')
      ]);

      if (productsResult.error) {
        throw productsResult.error;
      }

      if (providersResult.error) {
        throw providersResult.error;
      }

      setProducts(productsResult.data || []);
      setProviders(providersResult.data || []);
    } catch (error) {
      console.error(
        'Airtime management loading error:',
        error
      );

      setErrorMessage(
        error.message ||
        'Unable to load airtime products.'
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setNetwork('MTN');
    setProviderId('');
    setProviderNetworkCode('');
    setDiscountPercent('0');
    setMinAmount('50');
    setMaxAmount('50000');
    setActive(true);
  }

  function editProduct(product) {
    setEditingId(product.id);
    setNetwork(product.network || 'MTN');
    setProviderId(product.provider_id || '');
    setProviderNetworkCode(
      product.provider_network_code || ''
    );
    setDiscountPercent(
      String(product.discount_percent ?? 0)
    );
    setMinAmount(
      String(product.min_amount ?? 50)
    );
    setMaxAmount(
      String(product.max_amount ?? 50000)
    );
    setActive(product.active ?? true);
  }

  async function saveProduct(event) {
    event.preventDefault();
    setErrorMessage('');

    try {
      const payload = {
        network,
        provider_id:
          providerId || null,
        provider_network_code:
          providerNetworkCode.trim() || null,
        discount_percent:
          Number(discountPercent),
        min_amount:
          Number(minAmount),
        max_amount:
          Number(maxAmount),
        active
      };

      if (
        Number.isNaN(payload.discount_percent) ||
        payload.discount_percent < 0 ||
        payload.discount_percent > 100
      ) {
        throw new Error(
          'Discount percent must be between 0 and 100.'
        );
      }

      if (
        Number.isNaN(payload.min_amount) ||
        Number.isNaN(payload.max_amount) ||
        payload.min_amount <= 0 ||
        payload.max_amount < payload.min_amount
      ) {
        throw new Error(
          'Check minimum and maximum amount.'
        );
      }

      let result;

      if (editingId) {
        result = await supabase
          .from('airtime_products')
          .update(payload)
          .eq('id', editingId);
      } else {
        result = await supabase
          .from('airtime_products')
          .insert(payload);
      }

      if (result.error) {
        throw result.error;
      }

      resetForm();
      await loadAll();
    } catch (error) {
      console.error(
        'Airtime save error:',
        error
      );

      setErrorMessage(
        error.message ||
        'Unable to save airtime product.'
      );
    }
  }

  async function toggleProduct(product) {
    setErrorMessage('');

    try {
      const { error } = await supabase
        .from('airtime_products')
        .update({
          active: !product.active
        })
        .eq('id', product.id);

      if (error) {
        throw error;
      }

      await loadAll();
    } catch (error) {
      console.error(
        'Airtime toggle error:',
        error
      );

      setErrorMessage(
        error.message ||
        'Unable to update airtime product.'
      );
    }
  }

  function providerName(providerId) {
    if (!providerId) return 'Not configured';

    const provider = providers.find(
      item => item.id === providerId
    );

    return provider
      ? provider.name
      : 'Unknown provider';
  }

  return (
    <div className="form-card">
      <div className="section-title">
        <Phone />

        <div>
          <h2>Airtime Management</h2>
          <p>
            Configure airtime networks,
            pricing and providers.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="notice">
          {errorMessage}
        </div>
      )}

      <form onSubmit={saveProduct}>
        <div className="form-group">
          <label>Network</label>

          <select
            value={network}
            onChange={event =>
              setNetwork(event.target.value)
            }
          >
            <option value="MTN">MTN</option>
            <option value="AIRTEL">
              AIRTEL
            </option>
            <option value="GLO">GLO</option>
            <option value="9MOBILE">
              9MOBILE
            </option>
          </select>
        </div>

        <div className="form-group">
          <label>Provider</label>

          <select
            value={providerId}
            onChange={event =>
              setProviderId(
                event.target.value
              )
            }
          >
            <option value="">
              Not configured
            </option>

            {providers.map(provider => (
              <option
                key={provider.id}
                value={provider.id}
              >
                {provider.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>
            Provider Network Code
          </label>

          <input
            type="text"
            value={providerNetworkCode}
            onChange={event =>
              setProviderNetworkCode(
                event.target.value
              )
            }
            placeholder="Provider network ID/code"
          />
        </div>

        <div className="form-group">
          <label>
            Discount Percent
          </label>

          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={discountPercent}
            onChange={event =>
              setDiscountPercent(
                event.target.value
              )
            }
          />
        </div>

        <div className="form-group">
          <label>Minimum Amount</label>

          <input
            type="number"
            min="1"
            value={minAmount}
            onChange={event =>
              setMinAmount(
                event.target.value
              )
            }
          />
        </div>

        <div className="form-group">
          <label>Maximum Amount</label>

          <input
            type="number"
            min="1"
            value={maxAmount}
            onChange={event =>
              setMaxAmount(
                event.target.value
              )
            }
          />
        </div>

        <label>
          <input
            type="checkbox"
            checked={active}
            onChange={event =>
              setActive(
                event.target.checked
              )
            }
          />{' '}
          Active
        </label>

        <div
          style={{
            marginTop: '16px',
            display: 'flex',
            gap: '8px'
          }}
        >
          <button
            className="primary"
            type="submit"
          >
            {editingId
              ? 'Update Airtime'
              : 'Add Airtime'}
          </button>

          {editingId && (
            <button
              className="smallbtn"
              type="button"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div style={{ marginTop: '24px' }}>
        {loading ? (
          <p>Loading airtime products...</p>
        ) : products.length === 0 ? (
          <div className="notice">
            No airtime products configured.
          </div>
        ) : (
          <div className="transaction-list">
            {products.map(product => (
              <div
                className="transaction-card"
                key={product.id}
              >
                <div className="transaction-top">
                  <div>
                    <strong>
                      {product.network}
                    </strong>

                    <small>
                      {providerName(
                        product.provider_id
                      )}
                    </small>
                  </div>

                  <span
                    className={`transaction-status ${
                      product.active
                        ? 'status-success'
                        : 'status-failed'
                    }`}
                  >
                    {product.active
                      ? 'Active'
                      : 'Disabled'}
                  </span>
                </div>

                <div className="transaction-details">
                  <div>
                    <small>
                      Provider Code
                    </small>
                    <span>
                      {product.provider_network_code ||
                        '-'}
                    </span>
                  </div>

                  <div>
                    <small>Discount</small>
                    <span>
                      {Number(
                        product.discount_percent ||
                          0
                      )}
                      %
                    </span>
                  </div>

                  <div>
                    <small>Minimum</small>
                    <span>
                      ₦
                      {Number(
                        product.min_amount
                      ).toLocaleString()}
                    </span>
                  </div>

                  <div>
                    <small>Maximum</small>
                    <span>
                      ₦
                      {Number(
                        product.max_amount
                      ).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '12px',
                    display: 'flex',
                    gap: '8px'
                  }}
                >
                  <button
                    className="smallbtn"
                    onClick={() =>
                      editProduct(product)
                    }
                  >
                    Edit
                  </button>

                  <button
                    className="smallbtn"
                    onClick={() =>
                      toggleProduct(product)
                    }
                  >
                    {product.active
                      ? 'Disable'
                      : 'Enable'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
