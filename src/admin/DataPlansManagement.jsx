import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function DataPlansManagement() {
  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [planError, setPlanError] = useState('');
  const [savingPlan, setSavingPlan] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [network, setNetwork] = useState('MTN');
  const [name, setName] = useState('');
  const [validity, setValidity] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [active, setActive] = useState(true);
  const [selectedProviderFilter, setSelectedProviderFilter] = useState('all');
const [planSearch, setPlanSearch] = useState('');
  const [providers, setProviders] = useState([]);
  const [providerId, setProviderId] = useState('');
  const [providerPlanCode, setProviderPlanCode] =
    useState('');
    const [family, setFamily] = useState('SME');

const [
  familyControls,
  setFamilyControls
] = useState([]);

const [
  expandedFamilies,
  setExpandedFamilies
] = useState({});

const [
  expandedNetworks,
  setExpandedNetworks
] = useState({});

const [
  familyActionKey,
  setFamilyActionKey
] = useState('');

 useEffect(() => {
  loadPlans();
  loadProviders();
  loadFamilyControls();
}, []);

async function loadFamilyControls() {
  const { data, error } = await supabase
    .from(
      'provider_data_family_controls'
    )
    .select(`
      id,
      provider_id,
      family,
      network,
      active,
      created_at,
      updated_at
    `)
    .order('family', {
      ascending: true
    })
    .order('network', {
      ascending: true,
      nullsFirst: true
    });

  if (error) {
    console.error(
      'Load family controls error:',
      error
    );

    setPlanError(error.message);
    return;
  }

  setFamilyControls(data || []);
}
async function toggleFamilyControl({
  providerId,
  family,
  network = null,
  active
}) {
  const actionKey =
    `${providerId}-${family}-${network || 'ALL'}`;

  try {
    setFamilyActionKey(actionKey);
    setPlanError('');

    const { error } = await supabase.rpc(
      'admin_toggle_data_family_control',
      {
        p_provider_id: providerId,
        p_family: family,
        p_network: network,
        p_active: active
      }
    );

    if (error) {
      throw error;
    }

    await loadFamilyControls();

  } catch (error) {
    console.error(
      'Toggle family control error:',
      error
    );

    setPlanError(
      error?.message ||
        'Unable to update family control.'
    );
  } finally {
    setFamilyActionKey('');
  }
}
  async function loadProviders() {
    const { data, error } = await supabase
      .from('service_providers')
      .select('id, name, code, active')
      .order('name');

    if (error) {
      console.error(
        'Load providers error:',
        error
      );
      return;
    }

    setProviders(data || []);
  }

  async function loadPlans() {
    setLoadingPlans(true);
    setPlanError('');

    const { data, error } = await supabase
      .from('data_plans')
      .select(`
        id,
        network,
        name,
        family,
        validity,
        cost_price,
        selling_price,
        active,
        provider_id,
        provider_plan_code,
        created_at
      `)
      .order('network', { ascending: true })
      .order('selling_price', {
        ascending: true
      });

    if (error) {
      console.error(
        'Load plans error:',
        error
      );
      setPlanError(error.message);
      setLoadingPlans(false);
      return;
    }

    setPlans(data || []);
    setLoadingPlans(false);
  }

  function resetPlanForm() {
    setEditingId(null);
    setNetwork('MTN');
    setFamily('SME');
    setName('');
    setValidity('');
    setCostPrice('');
    setSellingPrice('');
    setActive(true);
    setProviderId('');
    setProviderPlanCode('');
  }

  function editPlan(plan) {
    setEditingId(plan.id);
    setNetwork(plan.network || 'MTN');
    setFamily(
  plan.family || 'SME'
);
    setName(plan.name || '');
    setValidity(plan.validity || '');

    setCostPrice(
      String(plan.cost_price ?? '')
    );

    setSellingPrice(
      String(plan.selling_price ?? '')
    );

    setActive(plan.active ?? true);
    setProviderId(plan.provider_id || '');

    setProviderPlanCode(
      plan.provider_plan_code || ''
    );
  }

  function calculateSellingPrice(costPrice) {
    const cost = Number(costPrice);

    if (
      !Number.isFinite(cost) ||
      cost <= 0
    ) {
      return 0;
    }

    if (cost <= 1000) {
      return cost + 50;
    }

    if (cost <= 2000) {
      return cost + 100;
    }

    if (cost <= 5000) {
      return cost + 150;
    }

    return cost + 200;
  }

  function handleCostPriceChange(value) {
    setCostPrice(value);

    if (value === '') {
      setSellingPrice('');
      return;
    }

    const calculated =
      calculateSellingPrice(value);

    setSellingPrice(
      calculated > 0
        ? String(calculated)
        : ''
    );
  }

  async function savePlan() {
    const cleanName = name.trim();
    const cleanValidity = validity.trim();
    const cost = Number(costPrice);
    const selling = Number(sellingPrice);

    if (
      !network ||
      !cleanName ||
      !cleanValidity
    ) {
      setPlanError(
        'Network, Plan Name da Validity suna da muhimmanci.'
      );
      return;
    }

    if (
      Number.isNaN(cost) ||
      Number.isNaN(selling) ||
      cost < 0 ||
      selling < 0
    ) {
      setPlanError(
        'Cost Price da Selling Price dole su zama valid numbers.'
      );
      return;
    }

    if (selling < cost) {
      setPlanError(
        'Selling Price bai kamata ya yi ƙasa da Cost Price ba.'
      );
      return;
    }

    setSavingPlan(true);
    setPlanError('');

   const planData = {
  network,
  family,
  name: cleanName,
  validity: cleanValidity,
  cost_price: cost,
  selling_price: selling,
  active,
  provider_id:
    providerId || null,
  provider_plan_code:
    providerPlanCode.trim() || null
};

    let result;

    if (editingId) {
      result = await supabase
        .from('data_plans')
        .update(planData)
        .eq('id', editingId);
    } else {
      result = await supabase
        .from('data_plans')
        .insert(planData);
    }

    if (result.error) {
      console.error(
        'Save plan error:',
        result.error
      );
      setPlanError(result.error.message);
      setSavingPlan(false);
      return;
    }

    resetPlanForm();
    await loadPlans();
    setSavingPlan(false);
  }

  async function togglePlan(plan) {
    setPlanError('');

    const { error } = await supabase
      .from('data_plans')
      .update({
        active: !plan.active
      })
      .eq('id', plan.id);

    if (error) {
      console.error(
        'Toggle plan error:',
        error
      );
      setPlanError(error.message);
      return;
    }

    await loadPlans();
  }
   function toggleFamilyExpanded(
  providerId,
  family
) {
  const key = `${providerId}-${family}`;

  setExpandedFamilies(current => ({
    ...current,
    [key]: !current[key]
  }));
}

function toggleNetworkExpanded(
  providerId,
  family,
  network
) {
  const key =
    `${providerId}-${family}-${network}`;

  setExpandedNetworks(current => ({
    ...current,
    [key]: !current[key]
  }));
}

function getFamilyControl(
  providerId,
  family,
  network = null
) {
  return familyControls.find(
    control =>
      control.provider_id === providerId &&
      control.family === family &&
      (
        network === null
          ? control.network === null
          : control.network === network
      )
  );
}
  function money(value) {
    return (
      '₦' +
      Number(value || 0).toLocaleString(
        'en-NG',
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      )
    );
  }
   const searchTerm = planSearch.trim().toLowerCase();

const filteredPlans = plans.filter((plan) => {
  const matchesProvider =
    selectedProviderFilter === 'all' ||
    plan.provider_id === selectedProviderFilter;

  const providerName =
    providers.find(
      (provider) => provider.id === plan.provider_id
    )?.name || 'Not Assigned';

  const searchableText = [
    plan.network,
    plan.name,
    plan.family,
    plan.validity,
    plan.provider_plan_code,
    providerName,
    plan.cost_price,
    plan.selling_price,
    plan.active ? 'active' : 'inactive',
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return (
    matchesProvider &&
    searchableText.includes(searchTerm)
  );
});
  return (
    <div className="admin-section data-plan-management">
      <div className="admin-section-header">
        <div>
          <h3>Data Plans Management</h3>
          <p>
            Add, edit and manage customer
            data plans.
          </p>
        </div>

        <button
          className="smallbtn"
          onClick={loadPlans}
          disabled={loadingPlans}
        >
          Refresh
        </button>
      </div>

      {planError && (
        <div className="notice">
          {planError}
        </div>
      )}
    <div
  style={{
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    marginBottom: '20px'
  }}
>
  {providers.map(provider => {
    const providerPlans =
      plans.filter(
        plan =>
          plan.provider_id === provider.id
      );

    if (providerPlans.length === 0) {
      return null;
    }

    const families = [
      ...new Set(
        providerPlans.map(
          plan =>
            plan.family || 'OTHER'
        )
      )
    ];

    return (
      <div
        key={provider.id}
        style={{
          border: '1px solid #ddd',
          borderRadius: '10px',
          padding: '12px'
        }}
      >
        <h4
          style={{
            marginTop: 0,
            marginBottom: '12px'
          }}
        >
          {provider.name}
        </h4>

        {families.map(familyName => {
          const familyKey =
            `${provider.id}-${familyName}`;

          const familyPlans =
            providerPlans.filter(
              plan =>
                plan.family === familyName
            );

          const familyControl =
            getFamilyControl(
              provider.id,
              familyName,
              null
            );

          const familyActive =
            familyControl?.active ?? true;

          const networks = [
            ...new Set(
              familyPlans.map(
                plan => plan.network
              )
            )
          ];

          return (
            <div
              key={familyKey}
              style={{
                borderTop:
                  '1px solid #eee',
                paddingTop: '10px',
                marginTop: '10px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent:
                    'space-between',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    toggleFamilyExpanded(
                      provider.id,
                      familyName
                    )
                  }
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    cursor: 'pointer',
                    fontWeight: 700,
                    color: '#123b2a'
                  }}
                >
                  {expandedFamilies[
                    familyKey
                  ]
                    ? '▼'
                    : '▶'}{' '}
                  {familyName.replaceAll(
                    '_',
                    ' '
                  )}
                </button>

                <button
                  type="button"
                  className="smallbtn"
                  disabled={
                    familyActionKey ===
                    `${provider.id}-${familyName}-ALL`
                  }
                  onClick={() =>
                    toggleFamilyControl({
                      providerId:
                        provider.id,
                      family:
                        familyName,
                      network: null,
                      active:
                        !familyActive
                    })
                  }
                >
                  {familyActive
                    ? 'Disable'
                    : 'Enable'}
                </button>
              </div>

              {expandedFamilies[
                familyKey
              ] && (
                <div
                  style={{
                    marginTop: '10px',
                    paddingLeft: '16px'
                  }}
                >
                  {networks.map(
                    networkName => {
                      const networkKey =
                        `${provider.id}-${familyName}-${networkName}`;

                      const networkPlans =
                        familyPlans.filter(
                          plan =>
                            plan.network ===
                            networkName
                        );

                      const networkControl =
                        getFamilyControl(
                          provider.id,
                          familyName,
                          networkName
                        );

                      const networkActive =
                        networkControl
                          ?.active ?? true;

                      return (
                        <div
                          key={networkKey}
                          style={{
                            marginBottom:
                              '12px'
                          }}
                        >
                          <div
                            style={{
                              display:
                                'flex',
                              justifyContent:
                                'space-between',
                              alignItems:
                                'center',
                              gap: '10px'
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                toggleNetworkExpanded(
                                  provider.id,
                                  familyName,
                                  networkName
                                )
                              }
                              style={{
                                background:
                                  'none',
                                border: 0,
                                padding: 0,
                                cursor:
                                  'pointer',
                                fontWeight:
                                  600
                              }}
                            >
                              {expandedNetworks[
                                networkKey
                              ]
                                ? '▼'
                                : '▶'}{' '}
                              {networkName}
                            </button>

                            <button
                              type="button"
                              className="smallbtn"
                              disabled={
                                familyActionKey ===
                                networkKey
                              }
                              onClick={() =>
                                toggleFamilyControl({
                                  providerId:
                                    provider.id,
                                  family:
                                    familyName,
                                  network:
                                    networkName,
                                  active:
                                    !networkActive
                                })
                              }
                            >
                              {networkActive
                                ? 'Disable'
                                : 'Enable'}
                            </button>
                          </div>

                          {expandedNetworks[
                            networkKey
                          ] && (
                            <div
                              style={{
                                marginTop:
                                  '8px',
                                paddingLeft:
                                  '16px'
                              }}
                            >
                              {networkPlans.map(
                                plan => (
                                  <div
                                    key={
                                      plan.id
                                    }
                                    style={{
                                      display:
                                        'flex',
                                      justifyContent:
                                        'space-between',
                                      alignItems:
                                        'center',
                                      gap:
                                        '10px',
                                      padding:
                                        '6px 0'
                                    }}
                                  >
                                    <span>
                                      {plan.name}
                                      {' — '}
                                      {money(
                                        plan.selling_price
                                      )}
                                    </span>

                                    <button
                                      type="button"
                                      className="smallbtn"
                                      onClick={() =>
                                        togglePlan(
                                          plan
                                        )
                                      }
                                    >
                                      {plan.active
                                        ? 'Disable'
                                        : 'Enable'}
                                    </button>
                                  </div>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  })}
</div>
      <div
  style={{
    marginBottom: '20px',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '10px'
  }}
>
  <h4>Data Plan Families</h4>

  {providers.map(provider => (
    <div key={provider.id}>
      <strong>
        {provider.name}
      </strong>
    </div>
  ))}
</div>

      <div className="provider-grid">
        <div className="provider-form">
          <h4>
            {editingId
              ? 'Edit Data Plan'
              : 'Add Data Plan'}
          </h4>

          <label>
            Network
            <select
              value={network}
              onChange={(e) =>
                setNetwork(e.target.value)
              }
            >
              <option value="MTN">
                MTN
              </option>

              <option value="AIRTEL">
                Airtel
              </option>

              <option value="GLO">
                Glo
              </option>

              <option value="9MOBILE">
                9mobile
              </option>
            </select>
          </label>
          <label>
  Plan Family

  <select
    value={family}
    onChange={(e) =>
      setFamily(e.target.value)
    }
  >
    <option value="SME">
      SME
    </option>

    <option value="GIFTING">
      Gifting
    </option>

    <option value="CORPORATE_GIFTING">
      Corporate Gifting
    </option>

    <option value="OTHER">
      Other
    </option>
  </select>
</label>

          <label>
            Plan Name
            <input
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              placeholder="e.g. 1GB"
            />
          </label>

          <label>
            Validity
            <input
              value={validity}
              onChange={(e) =>
                setValidity(e.target.value)
              }
              placeholder="e.g. 30 Days"
            />
          </label>

          <label>
            Provider
            <select
              value={providerId}
              onChange={(e) =>
                setProviderId(e.target.value)
              }
            >
              <option value="">
                Select Provider
              </option>

              {providers.map((provider) => (
                <option
                  key={provider.id}
                  value={provider.id}
                >
                  {provider.name}
                  {!provider.active
                    ? ' (Inactive)'
                    : ''}
                </option>
              ))}
            </select>
          </label>

          <label>
            Provider Plan Code
            <input
              value={providerPlanCode}
              onChange={(e) =>
                setProviderPlanCode(
                  e.target.value
                )
              }
              placeholder="e.g. 108"
            />
          </label>

          <label>
            Cost Price
            <input
              type="number"
              min="0"
              step="0.01"
              value={costPrice}
              onChange={(e) =>
                handleCostPriceChange(
                  e.target.value
                )
              }
              placeholder="e.g. 800"
            />
          </label>

          <label>
            Selling Price
            <input
              type="number"
              min="0"
              step="0.01"
              value={sellingPrice}
              onChange={(e) =>
                setSellingPrice(
                  e.target.value
                )
              }
              placeholder="Auto calculated"
            />
          </label>

          {costPrice &&
            sellingPrice && (
              <div className="notice">
                Fixed Profit:{' '}
                <strong>
                  {money(
                    Number(sellingPrice) -
                      Number(costPrice)
                  )}
                </strong>
              </div>
            )}

          <label className="provider-checkbox">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) =>
                setActive(
                  e.target.checked
                )
              }
            />

            Active Plan
          </label>

          <button
            className="primary full"
            onClick={savePlan}
            disabled={savingPlan}
          >
            {savingPlan
              ? 'Saving...'
              : editingId
              ? 'Update Plan'
              : 'Add Plan'}
          </button>

          {editingId && (
            <button
              className="smallbtn provider-cancel"
              onClick={resetPlanForm}
            >
              Cancel Edit
            </button>
          )}
        </div>

       <div className="provider-list">
  <h4>Available Data Plans</h4>
<div style={{ marginBottom: '14px' }}>
  <input
    type="search"
    value={planSearch}
    onChange={(e) => setPlanSearch(e.target.value)}
    placeholder="Search network, plan, provider code..."
    aria-label="Search data plans"
    style={{
      width: '100%',
      maxWidth: '420px',
      boxSizing: 'border-box',
      padding: '12px',
      border: '1px solid #cbd5d1',
      borderRadius: '8px',
      fontSize: '14px',
      background: '#ffffff',
      color: '#123b2a',
    }}
  />

  {planSearch.trim() && (
    <small style={{ display: 'block', marginTop: '6px' }}>
      Found {filteredPlans.length} matching plan(s).
      {' '}
      <button
        type="button"
        onClick={() => setPlanSearch('')}
        style={{
          border: 0,
          background: 'none',
          color: '#087443',
          cursor: 'pointer',
          textDecoration: 'underline',
        }}
      >
        Clear search
      </button>
    </small>
  )}
</div>
  <div

    style={{
      display: 'flex',
      gap: '8px',
      flexWrap: 'wrap',
      marginBottom: '16px'
    }}
  >
    <button
      type="button"
      className="smallbtn"
      onClick={() => setSelectedProviderFilter('all')}
      style={{
        fontWeight:
          selectedProviderFilter === 'all'
            ? '700'
            : '400'
      }}
    >
      All Plans ({plans.length})
    </button>

    {providers.map((provider) => {
      const count = plans.filter(
        (plan) => plan.provider_id === provider.id
      ).length;

      return (
        <button
          type="button"
          key={provider.id}
          className="smallbtn"
          onClick={() =>
            setSelectedProviderFilter(provider.id)
          }
          style={{
            fontWeight:
              selectedProviderFilter === provider.id
                ? '700'
                : '400'
          }}
        >
          {provider.name} ({count})
        </button>
      );
    })}
  </div>

  {loadingPlans ? (
            <p>Loading data plans...</p>
         ) : filteredPlans.length === 0 ? (
            <p>
              No data plans added yet.
            </p>
          ) : (
           filteredPlans.map((plan) => {
              const profit =
                Number(
                  plan.selling_price || 0
                ) -
                Number(
                  plan.cost_price || 0
                );

              return (
  <div
    className="provider-card"
    key={plan.id}
    style={{
      color: '#123b2a'
    }}
  >
                  <div className="provider-card-top">
                    <div>
                      <strong>
                        {plan.network}{' '}
                        {plan.name}
                      </strong>

                      <small>
                        {plan.validity}
                      </small>
                    </div>

                    <span
                      className={
                        plan.active
                          ? 'provider-status active-provider'
                          : 'provider-status inactive-provider'
                      }
                    >
                      {plan.active
                        ? 'Active'
                        : 'Inactive'}
                    </span>
                  </div>

                  <div className="plan-provider-info">
                    <span>
                      Provider:{' '}
                      <strong>
                        {providers.find(
                          (provider) =>
                            provider.id ===
                            plan.provider_id
                        )?.name ||
                          'Not Assigned'}
                      </strong>
                    </span>

                    <span>
                      Provider Code:{' '}
                      <strong>
                        {plan.provider_plan_code ||
                          '-'}
                      </strong>
                    </span>
                  </div>

                  <div className="plan-prices">
                    <div>
                      <span>Cost</span>
                      <strong>
                        {money(
                          plan.cost_price
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Selling</span>
                      <strong>
                        {money(
                          plan.selling_price
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Profit</span>
                      <strong>
                        {money(profit)}
                      </strong>
                    </div>
                  </div>

                  <div className="provider-actions">
                    <button
                      className="smallbtn"
                      onClick={() =>
                        editPlan(plan)
                      }
                    >
                      Edit
                    </button>

                    <button
                      className="smallbtn"
                      onClick={() =>
                        togglePlan(plan)
                      }
                    >
                      {plan.active
                        ? 'Disable'
                        : 'Enable'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
