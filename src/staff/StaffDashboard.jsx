import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { UserProfile } from '../components/UserProfile';

export function StaffDashboard({
  navigateTo,
  profile,
  user,
  onProfileUpdated
}) {
  const [staffProfile, setStaffProfile] =
    useState(null);
const [staffCommissionHistory, setStaffCommissionHistory] =
  useState([]);
  
const [staffWallet, setStaffWallet] = useState({
  balance: 0,
  total_credited: 0,
  total_paid_out: 0,
  transactions: []
});

const [staffWalletLoading, setStaffWalletLoading] =
  useState(true);

const [staffWalletError, setStaffWalletError] =
  useState('');

  const [staffLoading, setStaffLoading] =
    useState(true);
    const [leadManageForm, setLeadManageForm] =
  useState({
    status: 'new',
    nextFollowUp: '',
    notes: ''
  });

  const [staffError, setStaffError] =
    useState('');
const [staffStats, setStaffStats] =
  useState({
    leads: 0,
    convertedCustomers: 0,
    completedSales: 0,
    commission: 0
  });
  const [staffLeads, setStaffLeads] =
  useState([]);
  const [staffProfileEditOpen, setStaffProfileEditOpen] =
  useState(false);

const [staffProfileEditLoading, setStaffProfileEditLoading] =
  useState(false);

const [staffProfileEditNotice, setStaffProfileEditNotice] =
  useState('');

const [staffProfileEditForm, setStaffProfileEditForm] =
  useState({
    fullName: '',
    phone: ''
  });

const [leadFormOpen, setLeadFormOpen] =
  useState(false);
const [selectedLead, setSelectedLead] =
  useState(null);

const [leadManageOpen, setLeadManageOpen] =
  useState(false);

const [leadUpdating, setLeadUpdating] =
  useState(false);
const [leadSaving, setLeadSaving] =
  useState(false);

const [leadNotice, setLeadNotice] =
  useState('');

const [leadForm, setLeadForm] =
  useState({
    customerName: '',
    phone: '',
    email: '',
    serviceInterest: 'data',
    source: 'whatsapp',
    notes: '',
    nextFollowUp: ''
  });
  const [saleFormOpen, setSaleFormOpen] =
  useState(false);

const [saleSubmitting, setSaleSubmitting] =
  useState(false);

const [saleNotice, setSaleNotice] =
  useState('');

const [saleLead, setSaleLead] =
  useState(null);

const [saleForm, setSaleForm] =
  useState({
    serviceType: 'data',
    customerId: '',
    attributionId: '',
    saleAmount: '',
    reference: '',
    notes: ''
  });
  
async function loadStaffWallet() {
  try {
    setStaffWalletLoading(true);
    setStaffWalletError('');

    const { data, error } = await supabase.rpc(
      'staff_get_my_wallet'
    );

    if (error) throw error;

    setStaffWallet({
      balance: Number(data?.balance ?? 0),
      total_credited: Number(data?.total_credited ?? 0),
      total_paid_out: Number(data?.total_paid_out ?? 0),
      transactions: Array.isArray(data?.transactions)
        ? data.transactions
        : []
    });
  } catch (error) {
    console.error('Staff wallet error:', error);

    setStaffWalletError(
      error?.message || 'Unable to load staff wallet.'
    );
  } finally {
    setStaffWalletLoading(false);
  }
}

useEffect(() => {
  loadStaffProfile();
  loadStaffStats();
  loadStaffLeads();
  loadStaffCommissionHistory();
  loadStaffWallet();
}, []);

 
async function loadStaffCommissionHistory() {
  try {
    const { data, error } = await supabase
      .from('staff_commissions')
      .select(`
        id,
        service_sale_id,
        gross_profit,
        commission_rate,
        commission_amount,
        status,
        approved_at,
        paid_at,
        payment_reference,
        created_at
      `)
      .order('created_at', {
        ascending: false
      });

    if (error) {
      throw error;
    }

    setStaffCommissionHistory(data || []);
  } catch (error) {
    console.error(
      'LOAD STAFF COMMISSION HISTORY ERROR:',
      error
    );

    setStaffCommissionHistory([]);
  }
}

  async function loadStaffProfile() {
    try {
      setStaffLoading(true);
      setStaffError('');

      const { data, error } = await supabase
        .from('staff_profiles')
        .select(`
          id,
          user_id,
          staff_code,
          staff_role,
          employment_status,
          commission_rate,
          attribution_days,
          hire_date
        `)
        .single();

      if (error) {
        throw error;
      }

      setStaffProfile(data);
    } catch (error) {
      console.error(
        'Staff profile error:',
        error
      );

      setStaffError(
        error?.message ||
          'Unable to load staff profile.'
      );
    } finally {
      setStaffLoading(false);
    }
  }
 
  async function loadStaffStats() {
  try {
    const [
      leadsResult,
      attributionsResult,
      salesResult,
      commissionsResult
    ] = await Promise.all([
      supabase
        .from('staff_leads')
        .select('id', { count: 'exact', head: true }),

      supabase
        .from('staff_customer_attributions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active'),

      supabase
        .from('staff_service_sales')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'completed'),

      supabase
        .from('staff_commissions')
        .select('commission_amount')
        .in('status', ['approved', 'paid'])
    ]);

    if (leadsResult.error) {
      throw leadsResult.error;
    }

    if (attributionsResult.error) {
      throw attributionsResult.error;
    }

    if (salesResult.error) {
      throw salesResult.error;
    }

    if (commissionsResult.error) {
      throw commissionsResult.error;
    }

    const totalCommission =
      (commissionsResult.data || []).reduce(
        (sum, item) =>
          sum + Number(item.commission_amount || 0),
        0
      );

    setStaffStats({
      leads: leadsResult.count || 0,
      convertedCustomers:
        attributionsResult.count || 0,
      completedSales: salesResult.count || 0,
      commission: totalCommission
    });
  } catch (error) {
    console.error(
      'Staff stats error:',
      error
    );
  }

}
async function loadStaffLeads() {
  try {
    const { data, error } = await supabase
      .from('staff_leads')
      .select(`
        id,
        customer_name,
        phone,
        email,
        service_interest,
        source,
        status,
        notes,
        next_follow_up,
        converted_customer_id,
        converted_at,
        created_at
      `)
      .order('created_at', {
        ascending: false
      });

    if (error) {
      throw error;
    }

    setStaffLeads(data || []);
  } catch (error) {
    console.error(
      'Staff leads error:',
      error
    );
  }
}
async function createStaffLead(event) {
  event.preventDefault();

  try {
    setLeadSaving(true);
    setLeadNotice('');

    const customerName =
      leadForm.customerName.trim();

    const phone =
      leadForm.phone.trim();

    const email =
      leadForm.email.trim();

    if (!customerName) {
      throw new Error(
        'Customer name is required.'
      );
    }

    if (!phone && !email) {
      throw new Error(
        'Phone number or email is required.'
      );
    }

    if (!staffProfile?.id) {
      throw new Error(
        'Staff profile is not available.'
      );
    }

    const { error } = await supabase
      .from('staff_leads')
      .insert({
        staff_id: staffProfile.id,
        customer_name: customerName,
        phone: phone || null,
        email: email || null,
        service_interest:
          leadForm.serviceInterest,
        source: leadForm.source,
        status: 'new',
        notes:
          leadForm.notes.trim() || null,
        next_follow_up:
          leadForm.nextFollowUp || null
      });

    if (error) {
      throw error;
    }

    setLeadForm({
      customerName: '',
      phone: '',
      email: '',
      serviceInterest: 'data',
      source: 'whatsapp',
      notes: '',
      nextFollowUp: ''
    });

    setLeadFormOpen(false);

    setLeadNotice(
      'Lead added successfully.'
    );

    await Promise.all([
      loadStaffLeads(),
      loadStaffStats()
    ]);
  } catch (error) {
    console.error(
      'Create staff lead error:',
      error
    );

    setLeadNotice(
      error?.message ||
        'Unable to add lead.'
    );
  } finally {
    setLeadSaving(false);
  }
}
async function updateStaffLead(event) {
  event.preventDefault();

  if (!selectedLead?.id) {
    return;
  }

  try {
    setLeadUpdating(true);
    setLeadNotice('');

    const { error } = await supabase
      .from('staff_leads')
      .update({
        status: leadManageForm.status,
        next_follow_up:
          leadManageForm.nextFollowUp || null,
        notes:
          leadManageForm.notes.trim() || null
      })
      .eq('id', selectedLead.id);

    if (error) {
      throw error;
    }

    setLeadManageOpen(false);
    setSelectedLead(null);

    setLeadNotice(
      'Lead updated successfully.'
    );

    await Promise.all([
      loadStaffLeads(),
      loadStaffStats()
    ]);
  } catch (error) {
    console.error(
      'Update staff lead error:',
      error
    );

    setLeadNotice(
      error?.message ||
        'Unable to update lead.'
    );
  } finally {
    setLeadUpdating(false);
  }
}
async function submitStaffSale(event) {
  event.preventDefault();

  if (!saleLead?.id) {
    return;
  }

  try {
    setSaleSubmitting(true);
    setSaleNotice('');

    const saleAmount =
      saleForm.saleAmount === ''
        ? null
        : Number(saleForm.saleAmount);

    if (
      saleAmount !== null &&
      (!Number.isFinite(saleAmount) ||
        saleAmount < 0)
    ) {
      throw new Error(
        'Enter a valid sale amount.'
      );
    }

    const reference =
      saleForm.reference.trim();

    if (!reference) {
      throw new Error(
        'Transaction reference is required.'
      );
    }

    const { data, error } =
      await supabase.rpc(
        'staff_submit_service_sale',
        {
          p_service_type:
            saleForm.serviceType,
          p_customer_id:
            saleForm.customerId || null,
          p_attribution_id:
            saleForm.attributionId || null,
          p_lead_id: saleLead.id,
          p_sale_amount: saleAmount,
          p_reference: reference,
          p_notes:
            saleForm.notes.trim() || null
        }
      );

    if (error) {
      throw error;
    }

    console.log(
      'Staff sale submitted:',
      data
    );

    setSaleFormOpen(false);
    setSaleLead(null);

    setSaleForm({
      serviceType: 'data',
      customerId: '',
      attributionId: '',
      saleAmount: '',
      reference: '',
      notes: ''
    });

    setSaleNotice(
      'Sale submitted for admin verification.'
    );

    await loadStaffStats();
  } catch (error) {
    console.error(
      'Submit staff sale error:',
      error
    );

    setSaleNotice(
      error?.message ||
        'Unable to submit sale.'
    );
  } finally {
    setSaleSubmitting(false);
  }
}
if (staffProfileEditOpen) {
  return (
    <div>
      <button
        type="button"
        className="smallbtn"
        style={{ marginBottom: '15px' }}
        onClick={() => setStaffProfileEditOpen(false)}
      >
        ← Back to Staff Dashboard
      </button>

      <UserProfile
        profile={profile}
        user={user}
        onProfileUpdated={onProfileUpdated}
      />
    </div>
  );
}
 return (
  <div className="admin-section">
    <div className="admin-section-header">
      <div>
        <h3>Staff Dashboard</h3>
        <p>
          ASARTUN Growth & Customer Relationship Portal.
        </p>
      </div>
    </div>

    {/* Welcome */}
    <div
      className="form-card"
      style={{ marginBottom: '16px' }}
    >
      <h3>Welcome to ASARTUN Staff Portal</h3>

      <p className="muted">
        Manage leads, customers, sales and commissions
        from your staff account.
      </p>
    </div>
    
{/* Staff Commission Wallet */}
<div
  className="form-card"
  style={{ marginBottom: '16px' }}
>
  <h3>My Commission Wallet</h3>

  {staffWalletLoading ? (
    <p className="muted">Loading wallet...</p>
  ) : staffWalletError ? (
    <p style={{ color: '#b42318' }}>
      {staffWalletError}
    </p>
  ) : (
    <>
      <div
        style={{
          background: '#ecfdf5',
          border: '1px solid #bbf7d0',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '16px'
        }}
      >
        <p style={{ margin: 0, color: '#166534' }}>
          Available Balance
        </p>

        <h2
          style={{
            color: '#166534',
            margin: '8px 0'
          }}
        >
          ₦{Number(staffWallet.balance || 0)
            .toLocaleString('en-NG', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })}
        </h2>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          marginBottom: '20px'
        }}
      >
        <div className="form-card">
          <p className="muted">Total Credited</p>
          <h3>
            ₦{Number(staffWallet.total_credited || 0)
              .toLocaleString('en-NG')}
          </h3>
        </div>

        <div className="form-card">
          <p className="muted">Total Paid Out</p>
          <h3>
            ₦{Number(staffWallet.total_paid_out || 0)
              .toLocaleString('en-NG')}
          </h3>
        </div>
      </div>

      <h4>Recent Wallet Transactions</h4>

      {staffWallet.transactions.length === 0 ? (
        <p className="muted">
          No wallet transactions yet.
        </p>
      ) : (
        <div style={{ display: 'grid', gap: '10px' }}>
          {staffWallet.transactions.map((transaction) => (
            <div
              key={transaction.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '10px'
              }}
            >
              <div>
                <strong>
                  {transaction.transaction_type ===
                  'commission_credit'
                    ? 'Commission Credit'
                    : 'Wallet Payout'}
                </strong>

                <p
                  className="muted"
                  style={{ margin: '4px 0' }}
                >
                  {transaction.created_at
                    ? new Date(
                        transaction.created_at
                      ).toLocaleString('en-NG')
                    : '-'}
                </p>

                <small>
                  {transaction.reference || ''}
                </small>
              </div>

              <strong
                style={{
                  color:
                    transaction.transaction_type ===
                    'commission_credit'
                      ? '#15803d'
                      : '#b42318',
                  whiteSpace: 'nowrap'
                }}
              >
                {transaction.transaction_type ===
                'commission_credit'
                  ? '+'
                  : '-'}
                ₦{Number(transaction.amount || 0)
                  .toLocaleString('en-NG', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}
              </strong>
            </div>
          ))}
        </div>
      )}
    </>
  )}
</div>


    {/* Staff Profile */}
    {staffLoading ? (
      <div
        className="form-card"
        style={{ marginBottom: '16px' }}
      >
        <p className="muted">
          Loading staff profile...
        </p>
      </div>
) : staffError ? (
  <div className="form-card">
    <p>{staffError}</p>
  </div>
) : staffProfile ? (
  <div
    className="form-card"
    style={{ marginBottom: '16px' }}
  >
    <h3>
      {staffProfile.staff_code}
    </h3>

    <p className="muted">
      {staffProfile.staff_role ===
      'growth_officer'
        ? 'Growth & Customer Relationship Officer'
        : 'Manager'}
    </p>
    <div className="form-card">
  <h3>{staffProfile?.staff_code}</h3>

  <p>
    Growth & Customer Relationship Officer
  </p>

  <p>
    Status: {staffProfile?.employment_status}
  </p>

  <button
    type="button"
    className="smallbtn"
    onClick={() => {
  setStaffProfileEditOpen(true);
}}
  >
    My Profile
  </button>
  
</div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns:
          'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '12px',
        marginTop: '16px'
      }}
    >
      <div>
        <strong>Status</strong>
        <div>
          {staffProfile.employment_status}
        </div>
      </div>

      <div>
        <strong>Commission</strong>
        <div>
          {Number(
            staffProfile.commission_rate
          )}%
        </div>
      </div>

      <div>
        <strong>Attribution</strong>
        <div>
          {staffProfile.attribution_days} days
        </div>
      </div>

      <div>
        <strong>Hire Date</strong>
        <div>
          {staffProfile.hire_date
            ? new Date(
                staffProfile.hire_date
              ).toLocaleDateString()
            : '-'}
        </div>
      </div>
    </div>
  </div>
) : null}
 {/* Staff KPI */}
<div
  style={{
    display: 'grid',
    gridTemplateColumns:
      'repeat(2, minmax(0, 1fr))',
    gap: '12px',
    marginBottom: '16px'
  }}
>
  <div className="form-card">
    <p className="muted">Leads</p>
    <h2>{staffStats.leads}</h2>
  </div>

  <div className="form-card">
    <p className="muted">
      Converted Customers
    </p>
    <h2>
      {staffStats.convertedCustomers}
    </h2>
  </div>

  <div className="form-card">
    <p className="muted">
      Completed Sales
    </p>
    <h2>
      {staffStats.completedSales}
    </h2>
  </div>

  <div className="form-card">
    <p className="muted">
      Earned Commission
    </p>
    <h2>
      ₦{Number(
        staffStats.commission || 0
      ).toLocaleString()}
    </h2>
  </div>
</div>
<div
  className="admin-section-header"
  style={{ marginTop: '30px' }}
>
  <div>
    <h3>Commission History</h3>
    <p>
      Track your pending, approved and paid commissions.
    </p>
  </div>
</div>

{staffCommissionHistory.length === 0 ? (
  <div className="form-card">
    <p>No commissions yet.</p>
  </div>
) : (
  <div className="admin-table-wrap">
    <table className="admin-table">
      <thead>
        <tr>
          <th>Gross Profit</th>
          <th>Rate</th>
          <th>Commission</th>
          <th>Status</th>
          <th>Date</th>
        </tr>
      </thead>

      <tbody>
        {staffCommissionHistory.map(
          commission => (
            <tr key={commission.id}>
              <td>
                ₦{Number(
                  commission.gross_profit || 0
                ).toLocaleString()}
              </td>

              <td>
                {Number(
                  commission.commission_rate || 0
                ).toLocaleString()}%
              </td>

              <td>
                <strong>
                  ₦{Number(
                    commission.commission_amount || 0
                  ).toLocaleString()}
                </strong>
              </td>

              <td>
                {commission.status}
              </td>

              <td>
                {commission.created_at
                  ? new Date(
                      commission.created_at
                    ).toLocaleString('en-NG')
                  : '-'}
              </td>
            </tr>
          )
        )}
      </tbody>
    </table>
  </div>
)}
{/* Lead Management */}
<div
  className="form-card"
  style={{ marginBottom: '16px' }}
>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
      marginBottom: '16px'
    }}
  >
    <div>
      <h3 style={{ margin: 0 }}>
        Lead Management
      </h3>

      <p
        className="muted"
        style={{ marginBottom: 0 }}
      >
        Track prospects and customer follow-ups.
      </p>
    </div>

    <button
      type="button"
      className="primary"
      onClick={() => {
        setLeadNotice('');
        setLeadFormOpen(true);
      }}
    >
      + Add Lead
    </button>
  </div>

   {leadNotice && (
  <p>{leadNotice}</p>
)}

{saleNotice && (
  <p>{saleNotice}</p>
)}

{staffLeads.length === 0 ? (
    <div
      style={{
        textAlign: 'center',
        padding: '24px 12px'
      }}
    >
      <p className="muted">
        No leads yet.
      </p>

      <p className="muted">
        Add your first prospect to start
        tracking customer growth.
      </p>
    </div>
  ) : (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Service</th>
            <th>Source</th>
            <th>Status</th>
            <th>Follow-up</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {staffLeads.map((lead) => (
            <tr key={lead.id}>
              <td>
                <strong>
                  {lead.customer_name}
                </strong>

                <div className="muted">
                  {lead.phone ||
                    lead.email ||
                    '-'}
                </div>
              </td>

              <td>
                {lead.service_interest
                  ?.replaceAll('_', ' ')}
              </td>

              <td>
                {lead.source}
              </td>

              <td>
                {lead.status}
              </td>


              <td>
                {lead.next_follow_up
                  ? new Date(
                      lead.next_follow_up
                    ).toLocaleDateString()
                  : '-'}
              </td>
              <td>
  <div
    style={{
      display: 'flex',
      gap: '8px',
      flexWrap: 'wrap'
    }}
  >
    <button
      type="button"
      onClick={() => {
        setSelectedLead(lead);

        setLeadManageForm({
          status: lead.status || 'new',
          nextFollowUp:
            lead.next_follow_up
              ? new Date(
                  lead.next_follow_up
                )
                  .toISOString()
                  .slice(0, 16)
              : '',
          notes: lead.notes || ''
        });

        setLeadNotice('');
        setLeadManageOpen(true);
      }}
    >
      Manage
    </button>

    <button
      type="button"
      onClick={() => {
        setSaleLead(lead);

        setSaleForm({
          serviceType:
            lead.service_interest || 'data',
          customerId:
            lead.converted_customer_id || '',
          attributionId: '',
          saleAmount: '',
          reference: '',
          notes: lead.notes || ''
        });

        setSaleNotice('');
        setSaleFormOpen(true);
      }}
    >
      Submit Sale
    </button>
  </div>
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
{/* Add Lead Modal */}
{leadFormOpen && (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      zIndex: 12000
    }}
  >
    <div
      className="form-card"
      style={{
        width: '100%',
        maxWidth: '520px',
        maxHeight: '90vh',
        overflowY: 'auto',
        margin: 0
      }}
    >
      <h3>Add New Lead</h3>

      <p className="muted">
        Add a prospect and track the customer
        until conversion.
      </p>

      <form onSubmit={createStaffLead}>
        <label>
          Customer Name
        </label>

        <input
          type="text"
          value={leadForm.customerName}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              customerName: event.target.value
            })
          }
          placeholder="Customer name"
          required
        />

        <label>
          Phone Number
        </label>

        <input
          type="tel"
          value={leadForm.phone}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              phone: event.target.value
            })
          }
          placeholder="e.g. 08012345678"
        />

        <label>
          Email
        </label>

        <input
          type="email"
          value={leadForm.email}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              email: event.target.value
            })
          }
          placeholder="Optional email"
        />

        <label>
          Service Interest
        </label>

        <select
          value={leadForm.serviceInterest}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              serviceInterest:
                event.target.value
            })
          }
        >
          <option value="data">Data</option>
          <option value="airtime">
            Airtime
          </option>
          <option value="airtime_to_cash">
            Airtime to Cash
          </option>
          <option value="nin_verification">
            NIN Verification
          </option>
          <option value="bvn_verification">
            BVN Verification
          </option>
          <option value="nin_personalization">
            NIN Personalization
          </option>
          <option value="jumia_order">
            Jumia Order
          </option>
          <option value="other">
            Other
          </option>
        </select>

        <label>
          Lead Source
        </label>

        <select
          value={leadForm.source}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              source: event.target.value
            })
          }
        >
          <option value="whatsapp">
            WhatsApp
          </option>
          <option value="facebook">
            Facebook
          </option>
          <option value="instagram">
            Instagram
          </option>
          <option value="referral">
            Referral
          </option>
          <option value="direct">
            Direct
          </option>
          <option value="other">
            Other
          </option>
        </select>

        <label>
          Next Follow-up
        </label>

        <input
          type="datetime-local"
          value={leadForm.nextFollowUp}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              nextFollowUp:
                event.target.value
            })
          }
        />

        <label>
          Notes
        </label>

        <textarea
          value={leadForm.notes}
          onChange={(event) =>
            setLeadForm({
              ...leadForm,
              notes: event.target.value
            })
          }
          placeholder="Notes about this lead..."
          rows={3}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '18px'
          }}
        >
          <button
            type="button"
            onClick={() => {
              setLeadFormOpen(false);
              setLeadNotice('');
            }}
            disabled={leadSaving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary"
            disabled={leadSaving}
          >
            {leadSaving
              ? 'Saving...'
              : 'Add Lead'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
{/* Manage Lead Modal */}
{leadManageOpen && selectedLead && (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      zIndex: 12000
    }}
  >
    <div
      className="form-card"
      style={{
        width: '100%',
        maxWidth: '520px',
        maxHeight: '90vh',
        overflowY: 'auto',
        margin: 0
      }}
    >
      <h3>Manage Lead</h3>

      <p className="muted">
        {selectedLead.customer_name}
      </p>

      <form onSubmit={updateStaffLead}>
        <label>
          Status
        </label>

        <select
          value={leadManageForm.status}
          onChange={(event) =>
            setLeadManageForm({
              ...leadManageForm,
              status: event.target.value
            })
          }
        >
          <option value="new">
            New
          </option>

          <option value="contacted">
            Contacted
          </option>

          <option value="interested">
            Interested
          </option>

          <option value="converted">
            Converted
          </option>

          <option value="lost">
            Lost
          </option>
        </select>

        <label>
          Next Follow-up
        </label>

        <input
          type="datetime-local"
          value={
            leadManageForm.nextFollowUp
          }
          onChange={(event) =>
            setLeadManageForm({
              ...leadManageForm,
              nextFollowUp:
                event.target.value
            })
          }
        />

        <label>
          Notes
        </label>

        <textarea
          rows={4}
          value={leadManageForm.notes}
          onChange={(event) =>
            setLeadManageForm({
              ...leadManageForm,
              notes: event.target.value
            })
          }
          placeholder="Follow-up notes..."
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '18px'
          }}
        >
          <button
            type="button"
            disabled={leadUpdating}
            onClick={() => {
              setLeadManageOpen(false);
              setSelectedLead(null);
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary"
            disabled={leadUpdating}
          >
            {leadUpdating
              ? 'Saving...'
              : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
     {saleFormOpen && saleLead && (
  <div className="modal-backdrop">
    <div className="modal-card">
      <h3>Submit Sale</h3>

      <p
        style={{
          marginTop: '4px',
          marginBottom: '16px',
          color: '#666'
        }}
      >
        Customer: <strong>
          {saleLead.customer_name}
        </strong>
      </p>

      {saleNotice && (
        <div className="notice">
          {saleNotice}
        </div>
      )}

      <form onSubmit={submitStaffSale}>
        <label>
          Service
          <select
            value={saleForm.serviceType}
            onChange={(e) =>
              setSaleForm({
                ...saleForm,
                serviceType: e.target.value
              })
            }
            required
          >
            <option value="data">Data</option>
            <option value="airtime">
              Airtime
            </option>
            <option value="airtime_to_cash">
              Airtime to Cash
            </option>
            <option value="nin_verification">
              NIN Verification
            </option>
            <option value="bvn_verification">
              BVN Verification
            </option>
            <option value="nin_personalization">
              NIN Personalization
            </option>
            <option value="jumia_order">
              Jumia Order
            </option>
            <option value="other">
              Other
            </option>
          </select>
        </label>

        <label>
          Sale Amount (₦)
          <input
            type="number"
            min="0"
            step="0.01"
            value={saleForm.saleAmount}
            onChange={(e) =>
              setSaleForm({
                ...saleForm,
                saleAmount: e.target.value
              })
            }
            placeholder="e.g. 15000"
          />
        </label>

        <label>
          Transaction Reference
          <input
            type="text"
            value={saleForm.reference}
            onChange={(e) =>
              setSaleForm({
                ...saleForm,
                reference: e.target.value
              })
            }
            placeholder="e.g. JUMIA-001"
            required
          />
        </label>

        <label>
          Notes
          <textarea
            rows="4"
            value={saleForm.notes}
            onChange={(e) =>
              setSaleForm({
                ...saleForm,
                notes: e.target.value
              })
            }
            placeholder="Optional sale details"
          />
        </label>

        <div
          style={{
            display: 'flex',
            gap: '10px',
            marginTop: '16px'
          }}
        >
          <button
            type="submit"
            disabled={saleSubmitting}
          >
            {saleSubmitting
              ? 'Submitting...'
              : 'Submit for Verification'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSaleFormOpen(false);
              setSaleLead(null);
              setSaleNotice('');
            }}
            disabled={saleSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
)}

    </div>
  );
}
