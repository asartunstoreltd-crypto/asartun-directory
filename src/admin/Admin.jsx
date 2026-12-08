import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { ShieldCheck } from 'lucide-react';
import { IDENTITY_COST_CODES } from './IdentityProviderCostEditor';
import { getEdgeFunctionErrorMessage } from '../lib/edgeFunctionErrors';
import { AsartunLoader } from '../components/AsartunLoader';
import { BonusDiscountSettings } from './BonusDiscountSettings';
import { AirtimeCashSettings } from './AirtimeCashSettings';
import { AirtimeCashReconciliation } from './AirtimeCashReconciliation';
import { AdminUsersWallets } from './AdminUsersWallets';
import { CustomerActivityMonitor } from './CustomerActivityMonitor';
import { ProviderNetworkPerformance } from './ProviderNetworkPerformance';
import { Stat } from '../components/ui';
import { AdminProductManagement } from './AdminProductManagement';
import { ProviderWalletBalances } from './ProviderWalletBalances';
import { ProviderManagement } from './ProviderManagement';
import { IdentityProviderManagement } from './IdentityProviderManagement';
import { WalletFundingChargesAdminCard } from './WalletFundingChargesAdminCard';
import { TechhubAdmin } from './TechhubAdmin';
import { PaymentGatewayManagement } from './PaymentGatewayManagement';
import { PriceProposals } from './PriceProposals';
import { DataPlansManagement } from './DataPlansManagement';
import { BulkDataPriceUpdate } from './BulkDataPriceUpdate';
import { AirtimeProductsManagement } from './AirtimeProductsManagement';
import { AdminOrdersManagement } from './AdminOrdersManagement';

export function Admin({ navigateTo }) {
  const [adminSection, setAdminSection] = useState('overview');
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [adminLoading, setAdminLoading] = useState(true);
  const [adminError, setAdminError] = useState('');
  const [staffProfiles, setStaffProfiles] = useState([])
  const [staffSales, setStaffSales] = useState([]);;
  const [staffSaleVerifyOpen, setStaffSaleVerifyOpen] =
  useState(false);
 const [staffCommissions, setStaffCommissions] =
  useState([]); 
  const [staffAdminNotice, setStaffAdminNotice] =
  useState('');
  
const [staffPayoutOpen, setStaffPayoutOpen] =
  useState(false);

const [staffPayoutTarget, setStaffPayoutTarget] =
  useState(null);

const [staffPayoutAmount, setStaffPayoutAmount] =
  useState('');

const [staffPayoutReference, setStaffPayoutReference] =
  useState('');

const [staffPayoutError, setStaffPayoutError] =
  useState('');

const [staffPayoutLoading, setStaffPayoutLoading] =
  useState(false);
  
const [adminStaffWallets, setAdminStaffWallets] =
  useState([]);

const [adminStaffWalletsLoading, setAdminStaffWalletsLoading] =
  useState(false);

const [adminStaffWalletsError, setAdminStaffWalletsError] =
  useState('');


  useEffect(() => {
  if (!staffAdminNotice) return;

  const timer = setTimeout(() => {
    setStaffAdminNotice('');
  }, 5000);

  return () => clearTimeout(timer);
}, [staffAdminNotice]);
  const [staffCommissionToPay, setStaffCommissionToPay] =
  useState(null);

const [staffAttributionUser, setStaffAttributionUser] =
  useState(null);

const [staffAttributionStaffId, setStaffAttributionStaffId] =
  useState('');

const [staffAttributionLeadId, setStaffAttributionLeadId] =
  useState('');

const [staffAttributionLoading, setStaffAttributionLoading] =
  useState(false);

const [staffAttributionNotice, setStaffAttributionNotice] =
  useState('');

// Leads of the staff member chosen in the Attribute form (feeds the optional "Related Lead" list).
// This list used to read a variable that only exists in StaffDashboard, which crashed the form.
const [staffLeads, setStaffLeads] = useState([]);

useEffect(() => {
  let cancelled = false;

  // A lead belongs to one staff member: forget the chosen lead whenever the staff changes.
  setStaffAttributionLeadId('');

  if (!staffAttributionStaffId) {
    setStaffLeads([]);
    return undefined;
  }

  (async () => {
    try {
      const { data, error } = await supabase
        .from('staff_leads')
        .select('id, staff_id, customer_name, service_interest, status')
        .eq('staff_id', staffAttributionStaffId)
        .neq('status', 'lost')
        .order('created_at', { ascending: false })
        .limit(200);

      if (cancelled) return;

      if (error) {
        // The lead is optional: never block attributing a customer because this list failed.
        console.error('Unable to load staff leads:', error);
        setStaffLeads([]);
        return;
      }

      setStaffLeads(data || []);
    } catch (error) {
      if (cancelled) return;
      console.error('Unable to load staff leads:', error);
      setStaffLeads([]);
    }
  })();

  return () => {
    cancelled = true;
  };
}, [staffAttributionStaffId]);
const [staffCommissionPayOpen, setStaffCommissionPayOpen] =
  useState(false);

const [staffCommissionPayLoading, setStaffCommissionPayLoading] =
  useState(false);

const [staffCommissionPaymentReference, setStaffCommissionPaymentReference] =
  useState('');

const [staffCommissionPayNotice, setStaffCommissionPayNotice] =
  useState('');
const [staffSaleToVerify, setStaffSaleToVerify] =
  useState(null);

const [staffSaleVerifyLoading, setStaffSaleVerifyLoading] =
  useState(false);

const [staffSaleVerifyNotice, setStaffSaleVerifyNotice] =
  useState('');

const [staffSaleVerifyForm, setStaffSaleVerifyForm] =
  useState({
    saleAmount: '',
    serviceCost: ''
  });
const [adminNotice, setAdminNotice] = useState('');
  const [notificationTitle, setNotificationTitle] = useState('');
const [notificationMessage, setNotificationMessage] = useState('');
const [notificationAudience, setNotificationAudience] = useState('all');
const [currentAdminId, setCurrentAdminId] = useState(null);
const [notificationTargetUser, setNotificationTargetUser] = useState('');
const [notificationChannel, setNotificationChannel] = useState('popup');
const [notificationSending, setNotificationSending] = useState(false);
const [notificationNotice, setNotificationNotice] = useState('');
const [notificationHistory, setNotificationHistory] = useState([]);
const [cancelRequestOrderId, setCancelRequestOrderId] =
  useState(null);

const [cancelRequestReason, setCancelRequestReason] =
  useState('');

const [cancelRequestRefund, setCancelRequestRefund] =
  useState(true);

const [cancelRequestSaving, setCancelRequestSaving] =
  useState(false);

const [newAdminName, setNewAdminName] = useState('');
const [newAdminEmail, setNewAdminEmail] = useState('');
const [newAdminPhone, setNewAdminPhone] = useState('');
const [newAdminPassword, setNewAdminPassword] = useState('');
const [creatingAdmin, setCreatingAdmin] = useState(false);
const [adminManagementNotice, setAdminManagementNotice] = useState('');
 const [cacDocumentOrderId, setCacDocumentOrderId] = useState(null);
const [cacDocuments, setCacDocuments] = useState([
 {
  name: '',
  file: null
}
]);
const [cacDocumentUploading, setCacDocumentUploading] =
  useState(false);
  const [manualResultOrderId, setManualResultOrderId] =
  useState(null);

const [manualResultType, setManualResultType] =
  useState('text');

const [manualResultText, setManualResultText] =
  useState('');

const [manualResultSaving, setManualResultSaving] =
  useState(false);

  const [profiles, setProfiles] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customerOrders, setCustomerOrders] = useState([]);
const [customerOrdersLoading, setCustomerOrdersLoading] =
  useState(false);
const [customerOrderActionId, setCustomerOrderActionId] =
  useState(null);
const [customerOrderNotice, setCustomerOrderNotice] =
  useState('');
const [selectedCustomerOrder, setSelectedCustomerOrder] =
  useState(null);
  const [customerOrderForm, setCustomerOrderForm] =
  useState({
    quotedPrice: '',
    costPrice: '',
    depositAmount: '',
    paymentMethod: '',
    paymentReference: '',
    supplier: '',
    supplierReference: '',
    trackingReference: '',
    expectedArrivalAt: '',
    staffNote: '',
    cancellationReason: ''
  });
  const [identityRequests, setIdentityRequests] = useState([])
  const [airtimeCashTransactions, setAirtimeCashTransactions] = useState([]);
  const [walletTransactions, setWalletTransactions] =
    useState([]);
  const [payments, setPayments] = useState([]);
  const [manualFunding, setManualFunding] = useState([]);
  const [activityRange, setActivityRange] = useState('today');
  const [walletAdjustEmail, setWalletAdjustEmail] = useState('');
  const [walletAdjustCustomer, setWalletAdjustCustomer] = useState(null);
  const [walletAdjustAmount, setWalletAdjustAmount] = useState('');
  const [walletAdjustReason, setWalletAdjustReason] = useState('');
  const [walletAdjustExternalRef, setWalletAdjustExternalRef] = useState('');
  const [walletAdjustMode, setWalletAdjustMode] = useState('credit');
  const [walletAdjustLoading, setWalletAdjustLoading] = useState(false);
  const [walletAdjustHistory, setWalletAdjustHistory] = useState([]);
  const [walletConfirm, setWalletConfirm] = useState(null);

  const [fundingActionId, setFundingActionId] =
    useState(null);
  const [fundingNotice, setFundingNotice] =
    useState('');
  
    const [showAddService, setShowAddService] =
  useState(false);
  const [serviceRequests, setServiceRequests] = useState([]);
const [requestActionId, setRequestActionId] = useState(null);
const [requestNotice, setRequestNotice] = useState('');

const [newServiceProduct, setNewServiceProduct] =
  useState({
    service_id: '',
    name: '',
    code: '',
    cost_price: '',
    selling_price: '',
    active: false
  });
  const currentAdminProfile =
  profiles.find(
    item => item.id === currentAdminId
  );

const isSuperAdmin =
  currentAdminProfile?.is_super_admin === true;

const [newServiceFields, setNewServiceFields] =
  useState([
    {
      name: '',
      label: '',
      type: 'text',
      required: true,
      options: ''
    }
  ]);
  function isInActivityRange(value, range) {
  if (!value) return false;

  const date = new Date(value);
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(
    startOfYesterday.getDate() - 1
  );

  const startOfWeek = new Date(startOfToday);
  const day = startOfWeek.getDay();
  const diff = day === 0 ? 6 : day - 1;
  startOfWeek.setDate(
    startOfWeek.getDate() - diff
  );

  const startOfMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  if (range === 'today') {
    return date >= startOfToday;
  }

  if (range === 'yesterday') {
    return (
      date >= startOfYesterday &&
      date < startOfToday
    );
  }

  if (range === 'week') {
    return date >= startOfWeek;
  }

  if (range === 'month') {
    return date >= startOfMonth;
  }

  return true;
}

const [creatingService, setCreatingService] =
  useState(false);

  // ============================================
  // SERVICE MANAGEMENT
  // ============================================

  const [services, setServices] = useState([]);
  const [serviceProducts, setServiceProducts] =
    useState([]);
  const [serviceSavingId, setServiceSavingId] =
    useState(null);
  const [serviceNotice, setServiceNotice] =
    useState('');

  useEffect(() => {
    if (!fundingNotice) return;

    const timer = setTimeout(() => {
      setFundingNotice('');
    }, 4000);

    return () => clearTimeout(timer);
  }, [fundingNotice]);

  useEffect(() => {
    if (!serviceNotice) return;

    const timer = setTimeout(() => {
      setServiceNotice('');
    }, 5000);

    return () => clearTimeout(timer);
  }, [serviceNotice]);

  useEffect(() => {
    if (!requestNotice) return;

    const timer = setTimeout(() => {
      setRequestNotice('');
    }, 5000);

    return () => clearTimeout(timer);
  }, [requestNotice]);

  useEffect(() => {
    if (!adminError) return;

    const timer = setTimeout(() => {
      setAdminError('');
    }, 6000);

    return () => clearTimeout(timer);
  }, [adminError]);

  
const adminToast =
  adminError ||
  adminNotice ||
  requestNotice ||
  serviceNotice ||
  fundingNotice;


  useEffect(() => {
    loadAdminData();
  }, []);
  async function refreshCustomerOrders() {
  const { data, error } = await supabase
    .from('customer_orders')
    .select(`
      id,
      user_id,
      customer_name,
      customer_phone,
      product_name,
      product_description,
      quantity,
      quoted_price,
      cost_price,
      deposit_amount,
       payment_method,
       payment_reference,
      payment_verified_at,
      payment_verified_by,
      supplier,
      supplier_reference,
      tracking_reference,
      status,
      expected_arrival_at,
      arrived_at,
      completed_at,
      customer_note,
      staff_note,
      created_by,
      created_at,
      updated_at
    `)
    .order('created_at', {
      ascending: false
    });

  if (error) {
    throw error;
  }

  setCustomerOrders(data || []);
}


async function quoteCustomerOrder(
  orderId,
  quotedPrice,
  costPrice,
  staffNote = ''
) {
  setCustomerOrderActionId(orderId);
  setCustomerOrderNotice('');

  try {
    const { error } = await supabase.rpc(
      'admin_quote_customer_order',
      {
        p_order_id: orderId,
        p_quoted_price: Number(quotedPrice),
        p_cost_price: Number(costPrice),
        p_staff_note: staffNote || null
      }
    );

    if (error) {
      throw error;
    }

    await refreshCustomerOrders();

    setCustomerOrderNotice(
      'Order quotation saved successfully.'
    );

    setSelectedCustomerOrder(null);
  } catch (error) {
    console.error(
      'Quote customer order error:',
      error
    );

    setCustomerOrderNotice(
      error?.message ||
      'Unable to quote customer order.'
    );
  } finally {
    setCustomerOrderActionId(null);
  }
}

async function loadAdminStaffWallets() {
  try {
    setAdminStaffWalletsLoading(true);
    setAdminStaffWalletsError('');

    const { data, error } = await supabase.rpc(
      'admin_get_staff_wallets'
    );

    if (error) throw error;

    setAdminStaffWallets(
      Array.isArray(data) ? data : []
    );
  } catch (error) {
    console.error('Admin staff wallets error:', error);
    setAdminStaffWalletsError(
      error?.message || 'Unable to load staff wallets.'
    );
  } finally {
    setAdminStaffWalletsLoading(false);
  }
}


async function confirmCustomerOrder(
  orderId,
  depositAmount = 0,
  paymentMethod = '',
  paymentReference = '',
  staffNote = ''
) {
  setCustomerOrderActionId(orderId);
  setCustomerOrderNotice('');

  try {
    const amount = Number(
      depositAmount || 0
    );

    if (
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      throw new Error(
        'Enter a valid deposit amount.'
      );
    }

    if (
      amount > 0 &&
      !paymentMethod.trim()
    ) {
      throw new Error(
        'Select a payment method for the recorded deposit.'
      );
    }

    if (
      amount > 0 &&
      ['bank_transfer', 'pos'].includes(
        paymentMethod
      ) &&
      !paymentReference.trim()
    ) {
      throw new Error(
        'Payment reference is required for bank transfer or POS payment.'
      );
    }

    const { error } = await supabase.rpc(
      'admin_confirm_customer_order',
      {
        p_order_id: orderId,

        p_deposit_amount: amount,

        p_payment_method:
          amount > 0
            ? paymentMethod
            : null,

        p_payment_reference:
          amount > 0
            ? paymentReference.trim() ||
              null
            : null,

        p_staff_note:
          staffNote.trim() || null
      }
    );

    if (error) {
      throw error;
    }

    await refreshCustomerOrders();

    setCustomerOrderNotice(
      'Customer order confirmed successfully.'
    );

    setSelectedCustomerOrder(null);
  } catch (error) {
    console.error(
      'Confirm customer order error:',
      error
    );

    setCustomerOrderNotice(
      error?.message ||
        'Unable to confirm customer order.'
    );
  } finally {
    setCustomerOrderActionId(null);
  }
}


async function markCustomerOrderOrdered(
  orderId,
  supplier,
  supplierReference = '',
  trackingReference = '',
  expectedArrivalAt = '',
  staffNote = ''
) {
  setCustomerOrderActionId(orderId);
  setCustomerOrderNotice('');

  try {
    const { error } = await supabase.rpc(
      'admin_mark_customer_order_ordered',
      {
        p_order_id: orderId,
        p_supplier: supplier,
        p_supplier_reference:
          supplierReference || null,
        p_tracking_reference:
          trackingReference || null,
        p_expected_arrival_at:
          expectedArrivalAt
            ? new Date(
                expectedArrivalAt
              ).toISOString()
            : null,
        p_staff_note: staffNote || null
      }
    );

    if (error) {
      throw error;
    }

    await refreshCustomerOrders();

    setCustomerOrderNotice(
      'Order marked as ordered successfully.'
    );

    setSelectedCustomerOrder(null);
  } catch (error) {
    console.error(
      'Mark customer order ordered error:',
      error
    );

    setCustomerOrderNotice(
      error?.message ||
      'Unable to mark order as ordered.'
    );
  } finally {
    setCustomerOrderActionId(null);
  }
}


async function advanceCustomerOrder(
  orderId,
  newStatus,
  note = ''
) {
  setCustomerOrderActionId(orderId);
  setCustomerOrderNotice('');

  try {
    const { error } = await supabase.rpc(
      'admin_advance_customer_order',
      {
        p_order_id: orderId,
        p_new_status: newStatus,
        p_note: note || null
      }
    );

    if (error) {
      throw error;
    }

    await refreshCustomerOrders();

    setCustomerOrderNotice(
      `Order updated to ${newStatus
        .replaceAll('_', ' ')}.`
    );
  } catch (error) {
    console.error(
      'Advance customer order error:',
      error
    );

    setCustomerOrderNotice(
      error?.message ||
      'Unable to update customer order.'
    );
  } finally {
    setCustomerOrderActionId(null);
  }
}


async function cancelCustomerOrder(
  orderId,
  reason
) {
  const cleanReason = reason?.trim();

  if (!cleanReason) {
    setCustomerOrderNotice(
      'Cancellation reason is required.'
    );
    return;
  }

  setCustomerOrderActionId(orderId);
  setCustomerOrderNotice('');

  try {
    const { error } = await supabase.rpc(
      'admin_cancel_customer_order',
      {
        p_order_id: orderId,
        p_reason: cleanReason
      }
    );

    if (error) {
      throw error;
    }

    await refreshCustomerOrders();

    setCustomerOrderNotice(
      'Customer order cancelled.'
    );

    setSelectedCustomerOrder(null);
  } catch (error) {
    console.error(
      'Cancel customer order error:',
      error
    );

    setCustomerOrderNotice(
      error?.message ||
      'Unable to cancel customer order.'
    );
  } finally {
    setCustomerOrderActionId(null);
  }
}
async function createStaffAttribution() {
  if (!staffAttributionUser) {
    return;
  }

  if (!staffAttributionStaffId) {
    setStaffAttributionNotice(
      'Please select a staff member.'
    );
    return;
  }

  try {
    setStaffAttributionLoading(true);
    setStaffAttributionNotice('');

    const { data, error } = await supabase.rpc(
      'admin_create_staff_attribution',
      {
        p_staff_id: staffAttributionStaffId,
        p_customer_id: staffAttributionUser.id,
        p_lead_id:
          staffAttributionLeadId || null,
        p_attribution_method: 'admin_assigned'
      }
    );

    if (error) {
      throw error;
    }

    console.log(
      'STAFF ATTRIBUTION CREATED:',
      data
    );

    setStaffAdminNotice(
      `${staffAttributionUser.full_name || 'Customer'} attributed to staff successfully.`
    );

    setStaffAttributionUser(null);
    setStaffAttributionStaffId('');
    setStaffAttributionLeadId('');
    setStaffAttributionNotice('');

    await loadAdminData();
  } catch (error) {
    console.error(
      'CREATE STAFF ATTRIBUTION ERROR:',
      error
    );

    setStaffAttributionNotice(
      error?.message ||
        'Unable to create staff attribution.'
    );
  } finally {
    setStaffAttributionLoading(false);
  }
}
async function activateStaff() {
  if (!staffActivationUser) return;

  try {
    setStaffActivationLoading(true);
    setStaffActivationNotice('');
    setAdminError('');

    const staffCode =
      staffActivationForm.staffCode.trim().toUpperCase();

    const commissionRate = Number(
      staffActivationForm.commissionRate
    );

    const attributionDays = Number(
      staffActivationForm.attributionDays
    );

    if (!staffCode) {
      throw new Error('Staff Code is required.');
    }

    if (
      !Number.isFinite(commissionRate) ||
      commissionRate < 0 ||
      commissionRate > 100
    ) {
      throw new Error(
        'Commission Rate must be between 0 and 100.'
      );
    }

    if (
      !Number.isInteger(attributionDays) ||
      attributionDays <= 0
    ) {
      throw new Error(
        'Attribution Days must be greater than zero.'
      );
    }

    const { data, error } = await supabase.rpc(
      'admin_activate_staff',
      {
        p_user_id: staffActivationUser.id,
        p_staff_code: staffCode,
        p_staff_role:
          staffActivationForm.staffRole,
        p_commission_rate: commissionRate,
        p_attribution_days: attributionDays
      }
    );

    if (error) throw error;

    console.log('Staff activation:', data);

    setAdminNotice(
      `${
        staffActivationUser.full_name || 'User'
      } activated as staff successfully.`
    );

    setStaffActivationUser(null);

    setStaffActivationForm({
      staffCode: '',
      staffRole: 'growth_officer',
      commissionRate: '20',
      attributionDays: '90'
    });

    await loadAdminData();
  } catch (error) {
    console.error(
      'Staff activation error:',
      error
    );

    setStaffActivationNotice(
      error?.message ||
        'Unable to activate staff.'
    );
  } finally {
    setStaffActivationLoading(false);
  }
}
  async function changeAdminRole(
  userItem,
  newRole
) {
  try {
    setAdminError('');

    const { data, error } =
      await supabase.rpc(
        'super_admin_set_user_role',
        {
          p_user_id: userItem.id,
          p_role: newRole
        }
      );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        data?.error ||
        'Unable to update admin role.'
      );
    }

    
useEffect(() => {
  if (!adminNotice) return;

  const timer = setTimeout(() => {
    setAdminNotice('');
  }, 4000);

  return () => clearTimeout(timer);
}, [adminNotice]);

    await loadAdminData();
    return true;
  } catch (error) {
    console.error(
      'Admin role update error:',
      error
    );

    setAdminError(
      error?.message ||
      'Unable to update admin role.'
    );
    return false;
  }
}

async function createNewAdmin() {
  try {
    setCreatingAdmin(true);
    setAdminManagementNotice('');

    const { data, error } =
      await supabase.functions.invoke(
        'create-admin-user',
        {
          body: {
            full_name: newAdminName.trim(),
            email: newAdminEmail.trim(),
            phone: newAdminPhone.trim(),
            password: newAdminPassword
          }
        }
      );

    if (error) {
      let message =
        error.message ||
        'Unable to create admin.';

      try {
        if (error.context) {
          const body =
            await error.context.json();

          message =
            body?.error ||
            body?.message ||
            message;
        }
      } catch {
        // keep original message
      }

      throw new Error(message);
    }

    if (!data?.success) {
      throw new Error(
        data?.error ||
        'Unable to create admin.'
      );
    }

    setAdminManagementNotice(
      'New admin account created successfully.'
    );

    setNewAdminName('');
    setNewAdminEmail('');
    setNewAdminPhone('');
    setNewAdminPassword('');

    await loadAdminData();
  } catch (error) {
    console.error(
      'Create admin error:',
      error
    );

    setAdminManagementNotice(
      error?.message ||
      'Unable to create admin.'
    );
  } finally {
    setCreatingAdmin(false);
  }
}

 async function loadAdminData() {
  setAdminLoading(true);
  setAdminError('');

  try {
    const {
      data: { user: currentUser },
      error: currentUserError
    } = await supabase.auth.getUser();

    if (currentUserError) {
      throw currentUserError;
    }

    setCurrentAdminId(currentUser?.id || null);

     const [
  profilesResult,
  staffProfilesResult,
  staffSalesRes,
  staffCommissionsRes,
  walletsResult,
  ordersResult,
  identityRequestsResult,
  airtimeCashResult,
  walletTransactionsResult,
  paymentsResult,
  manualFundingResult,
  servicesResult,
  serviceProductsResult,
  serviceRequestsResult,
  customerOrdersResult
] = await Promise.all([
     supabase
  .from('profiles')
  .select(`
    id,
    full_name,
    phone,
    role,
    status,
    is_super_admin,
    account_status,
    account_status_reason,
    created_at
  `)
  .order('created_at', {
    ascending: false
  }),
  supabase
  .from('staff_profiles')
  .select(`
    id,
    user_id,
    staff_code,
    staff_role,
    employment_status,
    commission_rate,
    attribution_days,
    hire_date,
    created_at
  `)
  .order('created_at', {
    ascending: false
  }),
supabase
  .from('staff_service_sales')
  .select(`
    id,
    staff_id,
    customer_id,
    attribution_id,
    lead_id,
    service_type,
    reference,
    sale_amount,
    service_cost,
    gross_profit,
    status,
    submitted_by,
    verified_by,
    verified_at,
    created_at
  `)
  .order('created_at', {
    ascending: false
  }),
  supabase
  .from('staff_commissions')
  .select(`
    id,
    staff_id,
    service_sale_id,
    attribution_id,
    gross_profit,
    commission_rate,
    commission_amount,
    status,
    approved_by,
    approved_at,
    paid_by,
    paid_at,
    payment_reference,
    created_at
  `)
  .order('created_at', {
    ascending: false
  }),
supabase
  .from('wallets')
  .select(`
    user_id,
    balance,
    created_at,
    updated_at
  `),

supabase
  .from('orders')
  .select(`
    id,
    user_id,
    order_type,
    phone,
    network,
    amount,
    cost_price,
    profit,
    status,
    reference,
    created_at
  `)
  .order('created_at', {
    ascending: false
  }),

supabase
  .from('identity_requests')
  .select(`
    id,
    user_id,
    service,
    tier,
    product_code,
    amount,
    provider_cost,
    profit,
    provider_code,
    provider_reference,
    status,
    document_path,
    document_name,
    created_at,
    updated_at
  `)
  .order('created_at', {
    ascending: false
  }),

supabase
  .from('airtime_cash_transactions')
  .select(`
    id,
    user_id,
    phone,
    network,
    amount,
    provider_credit,
    customer_rate,
    customer_credit,
    profit,
    status,
    provider_transaction_id,
    created_at,
    completed_at
  `)
  .order('created_at', {
    ascending: false
  })
  .limit(100),

supabase
  .from('wallet_transactions')
  .select('*')
  .order('created_at', {
    ascending: false
  }),

supabase
  .from('payments')
  .select(`
    id,
    user_id,
    provider,
    payment_method,
    amount,
    reference,
    provider_reference,
    status,
    paid_at,
    created_at
  `)
  .order('created_at', {
    ascending: false
  }),

supabase
  .from('wallet_funding')
  .select(`
    id,
    user_id,
    reference,
    amount,
    status,
    payment_method,
    transfer_reference,
    transfer_note,
    rejection_reason,
    reviewed_by,
    reviewed_at,
    paid_at,
    created_at
  `)
  .eq('payment_method', 'manual')
  .order('created_at', {
    ascending: false
  }),

supabase
  .from('services')
  .select(`
    id,
    name,
    code,
    description,
    active,
    created_at,
    updated_at
  `)
  .order('name', {
    ascending: true
  }),

supabase
  .from('service_products')
  .select(`
    id,
    service_id,
    name,
    code,
    cost_price,
    selling_price,
    active,
    metadata,
    created_at,
    updated_at
  `)
  .order('name', {
    ascending: true
  }),

supabase
  .from('orders')
  .select(`
    id,
    user_id,
    service_id,
    product_id,
    amount,
    status,
    reference,
    request_payload,
    response_payload,
    customer_note,
    staff_note,
    assigned_to,
    processing_started_at,
    completed_at,
    created_at
  `)
  .eq('order_type', 'service_request')
  .order('created_at', {
    ascending: false
  }),
  

supabase
  .from('customer_orders')
  .select(`
    id,
    user_id,
    customer_name,
    customer_phone,
    product_name,
    product_description,
    quantity,
    quoted_price,
    cost_price,
    deposit_amount,
      payment_method,
payment_reference,
payment_verified_at,
payment_verified_by,
    supplier,
    supplier_reference,
    tracking_reference,
    status,
    expected_arrival_at,
    arrived_at,
    completed_at,
    customer_note,
    staff_note,
    created_by,
    created_at,
    updated_at
  `)
  .order('created_at', {
    ascending: false
  })
]);


    if (profilesResult.error) {
      throw profilesResult.error;
    }

    if (walletsResult.error) {
      throw walletsResult.error;
    }

    if (ordersResult.error) {
      throw ordersResult.error;
    }
    if (identityRequestsResult.error) {
  throw identityRequestsResult.error;
}

    if (walletTransactionsResult.error) {
      throw walletTransactionsResult.error;
    }

    if (paymentsResult.error) {
      throw paymentsResult.error;
    }

    if (manualFundingResult.error) {
      throw manualFundingResult.error;
    }

    if (servicesResult.error) {
      throw servicesResult.error;
    }

    if (serviceProductsResult.error) {
      throw serviceProductsResult.error;
    }

    if (serviceRequestsResult.error) {
      throw serviceRequestsResult.error;
    }
     if (customerOrdersResult.error) {
  throw customerOrdersResult.error;
}

    setProfiles(
      profilesResult.data || []
    );
    setStaffProfiles(
  staffProfilesResult.data || []
);
setStaffSales(
  staffSalesRes.data || []
);

const commissions =
  staffCommissionsRes.data || [];

const { data: walletCredits, error: walletCreditsError } =
  await supabase.rpc(
    'admin_get_staff_wallet_credits'
  );

if (walletCreditsError) {
  console.error(
    'LOAD STAFF WALLET CREDITS ERROR:',
    walletCreditsError
  );
  throw walletCreditsError;
}

const creditedCommissionIds = new Set(
  (walletCredits || [])
    .map(item => item.commission_id)
    .filter(Boolean)
);

setStaffCommissions(
  commissions.map(commission => ({
    ...commission,
    already_credited: creditedCommissionIds.has(
      commission.id
    )
  }))
);

    setWallets(
      walletsResult.data || []
    );

    setOrders(
      ordersResult.data || []
    );
    setIdentityRequests(
  identityRequestsResult.data || []
);

    if (airtimeCashResult.error) {
      console.error(
        'Airtime-to-Cash activity load error:',
        airtimeCashResult.error
      );
      setAirtimeCashTransactions([]);
    } else {
      setAirtimeCashTransactions(
        airtimeCashResult.data || []
      );
    }

    setWalletTransactions(
      walletTransactionsResult.data || []
    );

    setPayments(
      paymentsResult.data || []
    );

    setManualFunding(
      manualFundingResult.data || []
    );

    setServices(
      servicesResult.data || []
    );

    setServiceProducts(
      serviceProductsResult.data || []
    );

    setServiceRequests(
      serviceRequestsResult.data || []
    );
    setCustomerOrders(
  customerOrdersResult.data || []
);
  } catch (error) {
    console.error(
      'Admin dashboard error:',
      error
    );

    setAdminError(
      error?.message ||
      'Unable to load admin dashboard.'
    );
  } finally {
    setAdminLoading(false);
  }
  
}
async function changeUserAccountStatus(userItem, newStatus) {
  if (!userItem?.id) return;

  const reason =
    newStatus === 'active'
      ? ''
      : window.prompt(
          `Reason for ${newStatus}:`
        );

  if (
    newStatus !== 'active' &&
    reason === null
  ) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to ${newStatus} ${userItem.full_name || 'this user'}?`
  );

  if (!confirmed) return;

  try {
    setAdminError('');

    const { data, error } = await supabase.rpc(
      'admin_set_user_account_status',
      {
        p_user_id: userItem.id,
        p_status: newStatus,
        p_reason: reason || null
      }
    );

    if (error) {
      throw error;
    }

    setAdminNotice(
      `User account changed to ${newStatus}.`
    );

    await loadAdminData();
  } catch (error) {
    console.error(
      'Account status update error:',
      error
    );

    setAdminError(
      error?.message ||
        'Unable to update user account.'
    );
  }
}
async function changeUserRole(userItem, newRole) {
  if (!userItem?.id) return;

  const action =
    newRole === 'admin'
      ? 'promote to admin'
      : 'remove admin access from';

  const reason = window.prompt(
    `Reason to ${action} ${userItem.full_name || 'this user'}:`
  );

  if (reason === null) {
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to ${action} ${
      userItem.full_name || 'this user'
    }?`
  );

  if (!confirmed) return;

  try {
    setAdminError('');

   const { data, error } =
  await supabase.rpc(
    'super_admin_set_user_role',
    {
      p_user_id: userItem.id,
      p_role: newRole
    }
  );

    if (error) {
      throw error;
    }

    setAdminNotice(
      newRole === 'admin'
        ? 'User promoted to admin successfully.'
        : 'Admin access removed successfully.'
    );

    await loadAdminData();

  } catch (error) {
    console.error(
      'Admin role update error:',
      error
    );

    setAdminError(
      error?.message ||
        'Unable to update admin role.'
    );
  }
}
  // ============================================
  // MANUAL FUNDING
  // ============================================

  async function approveManualFunding(fundingId) {
    const confirmed = window.confirm(
      'Have you verified this bank transfer and want to credit the customer wallet?'
    );

    if (!confirmed) return;

    try {
      setFundingActionId(fundingId);
      setFundingNotice('');

      const {
  data: { user: currentUser }
} = await supabase.auth.getUser();

setCurrentAdminId(currentUser?.id || null);

      const { data, error } =
        await supabase.functions.invoke(
          'approve-manual-funding',
          {
            body: {
              funding_id: fundingId
            }
          }
        );

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(
          data?.error ||
          'Unable to approve manual funding.'
        );
      }

      setFundingNotice(
        data?.duplicate
          ? 'This funding request was already approved.'
          : 'Manual funding approved and wallet credited.'
      );

      await loadAdminData();
    } catch (error) {
      console.error(
        'Manual funding approval error:',
        error
      );

      setFundingNotice(
        error?.message ||
        'Manual funding approval failed.'
      );
    } finally {
      setFundingActionId(null);
    }
  }

  // ============================================
  // ADMIN DIRECT WALLET ADJUSTMENT
  // ============================================

  async function findWalletCustomer() {
    try {
      setWalletAdjustLoading(true);
      setFundingNotice('');
      setWalletAdjustCustomer(null);

      const email = walletAdjustEmail.trim();

      if (!email) {
        throw new Error('Enter the customer email.');
      }

      const { data, error } = await supabase.rpc(
        'admin_find_user_by_email',
        { p_email: email }
      );

      if (error) throw error;

      const customer = Array.isArray(data)
        ? data[0]
        : data;

      if (!customer) {
        throw new Error('Customer not found.');
      }

      setWalletAdjustCustomer(customer);
    } catch (error) {
      console.error('Customer lookup error:', error);
      setFundingNotice(
        error?.message || 'Unable to find customer.'
      );
    } finally {
      setWalletAdjustLoading(false);
    }
  }

  async function performWalletAdjustment() {
    try {
      setWalletAdjustLoading(true);
      setFundingNotice('');

      const amount = Number(walletAdjustAmount);

      const rpcName =
        walletAdjustMode === 'debit'
          ? 'admin_debit_wallet_by_email'
          : 'admin_credit_wallet_by_email';

      const { data, error } = await supabase.rpc(
        rpcName,
        {
          p_email: walletAdjustCustomer.email,
          p_amount: amount,
          p_reason: walletAdjustReason.trim(),
          p_external_reference:
            walletAdjustExternalRef.trim() || null
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(
          data?.error || 'Wallet adjustment failed.'
        );
      }

      setFundingNotice(
        `${
          walletAdjustMode === 'debit'
            ? 'Debit'
            : 'Credit'
        } successful. New balance: ${money(
          data.new_balance
        )}`
      );

      setWalletAdjustAmount('');
      setWalletAdjustReason('');
      setWalletAdjustExternalRef('');

      await findWalletCustomer();
      await loadWalletAdjustmentHistory();
      await loadAdminData();
    } catch (error) {
      console.error('Wallet adjustment error:', error);
      setFundingNotice(
        error?.message || 'Wallet adjustment failed.'
      );
    } finally {
      setWalletAdjustLoading(false);
    }
  }

  async function submitWalletAdjustment() {
    try {
      setFundingNotice('');

      if (!walletAdjustCustomer) {
        throw new Error('Find and confirm the customer first.');
      }

      const amount = Number(walletAdjustAmount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Enter a valid amount greater than zero.');
      }

      if (!walletAdjustReason.trim()) {
        throw new Error('Reason is required.');
      }

      const isDebit = walletAdjustMode === 'debit';

      setWalletConfirm({
        title: isDebit
          ? 'Confirm Wallet Debit'
          : 'Confirm Wallet Credit',
        message: `${isDebit ? 'Debit' : 'Credit'} ${money(
          amount
        )} ${isDebit ? 'from' : 'to'} ${
          walletAdjustCustomer.full_name
        } (${walletAdjustCustomer.email})?`,
        note: isDebit
          ? 'This amount will be removed from the customer wallet.'
          : 'This amount will be added to the customer wallet.',
        confirmLabel: isDebit
          ? 'Confirm Debit'
          : 'Confirm Credit',
        action: performWalletAdjustment
      });
    } catch (error) {
      setFundingNotice(
        error?.message || 'Unable to continue.'
      );
    }
  }

  async function loadWalletAdjustmentHistory() {
    const { data, error } = await supabase
      .from('admin_wallet_credits')
      .select(`
        id,
        admin_id,
        user_id,
        amount,
        reason,
        external_reference,
        reference,
        status,
        adjustment_type,
        reversed_at,
        reversed_by,
        reversal_reference,
        created_at
      `)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      console.error(
        'Wallet adjustment history error:',
        error
      );
      return;
    }

    setWalletAdjustHistory(data || []);
  }

  async function performReverseAdminCredit(item) {
    try {
      setWalletAdjustLoading(true);
      setFundingNotice('');

      const { data, error } = await supabase.rpc(
        'admin_reverse_wallet_credit',
        { p_credit_id: item.id }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(
          data?.error || 'Unable to reverse credit.'
        );
      }

      setFundingNotice(
        `Credit reversed successfully. New balance: ${money(
          data.new_balance
        )}`
      );

      await loadWalletAdjustmentHistory();
      await loadAdminData();

      if (
        walletAdjustCustomer?.user_id === item.user_id
      ) {
        await findWalletCustomer();
      }
    } catch (error) {
      console.error('Credit reversal error:', error);
      setFundingNotice(
        error?.message || 'Credit reversal failed.'
      );
    } finally {
      setWalletAdjustLoading(false);
    }
  }

  async function reverseAdminCredit(item) {
    const customer = profiles.find(
      profile => profile.id === item.user_id
    );

    setWalletConfirm({
      title: 'Confirm Credit Reversal',
      message: `Reverse ${money(item.amount)} credit for ${
        customer?.full_name || item.user_id
      }?`,
      note: 'The same amount will be removed from the customer wallet. This action is recorded in the audit history.',
      confirmLabel: 'Reverse Credit',
      action: () => performReverseAdminCredit(item)
    });
  }

  useEffect(() => {
    if (adminSection === 'funding') {
      loadWalletAdjustmentHistory();
    }
  }, [adminSection]);

  // ============================================
  // SERVICE MANAGEMENT FUNCTIONS
  // ============================================

  function updateServiceProductLocal(
    productId,
    field,
    value
  ) {
    setServiceProducts(current =>
      current.map(item =>
        item.id === productId
          ? {
              ...item,
              [field]: value
            }
          : item
      )
    );
  }

  async function saveServiceProduct(product) {
    try {
      setServiceSavingId(product.id);
      setServiceNotice('');

      const sellingPrice =
        Number(product.selling_price);

      const costPrice =
        Number(product.cost_price);

      if (
        Number.isNaN(sellingPrice) ||
        sellingPrice < 0
      ) {
        throw new Error(
          'Invalid selling price.'
        );
      }

      if (
        Number.isNaN(costPrice) ||
        costPrice < 0
      ) {
        throw new Error(
          'Invalid cost price.'
        );
      }

      if (sellingPrice < costPrice) {
        throw new Error(
          'Selling price cannot be lower than cost price.'
        );
      }

      const { data: savedRows, error } = await supabase
        .from('service_products')
        .update({
          selling_price: sellingPrice,
          cost_price: costPrice,
          updated_at:
            new Date().toISOString()
        })
        .eq('id', product.id)
        .select('id, selling_price, cost_price');

      if (error) {
        throw error;
      }

      const savedRow = savedRows?.[0];

      if (
        !savedRow ||
        Number(savedRow.selling_price) !== sellingPrice ||
        Number(savedRow.cost_price) !== costPrice
      ) {
        throw new Error(
          'The new price was NOT saved. The database rejected the change (no row was updated). Check that this admin account is allowed to update service_products.'
        );
      }

      let syncNote = '';

      if (IDENTITY_COST_CODES.includes(product.code)) {
        // NIN/BVN profit is calculated from identity_provider_pricing, not from this table.
        const { data: syncData, error: syncError } =
          await supabase.functions.invoke('admin-identity-pricing', {
            body: {
              action: 'sync',
              product_code: product.code,
              cost_price: costPrice,
            },
          });

        if (syncError || syncData?.success !== true) {
          const reason = syncError
            ? await getEdgeFunctionErrorMessage(
                syncError,
                'Provider cost sync failed.'
              )
            : syncData?.error || 'Provider cost sync failed.';

          syncNote = ` WARNING: the provider cost was NOT updated (${reason}). Set it under Identity Provider Management.`;
        } else {
          const count = Number(syncData.result?.updated_count || 0);

          syncNote =
            count > 0
              ? ` Provider cost also set for ${count} identity provider${count === 1 ? '' : 's'}.`
              : ' No identity provider has a cost row for this product yet; add one under Identity Provider Management.';
        }
      }

      setServiceNotice(
        `${product.name} updated successfully.${syncNote}`
      );

      await loadAdminData();
    } catch (error) {
      console.error(
        'Service update error:',
        error
      );

      setServiceNotice(
        error?.message ||
        'Unable to update service.'
      );
    } finally {
      setServiceSavingId(null);
    }
  }
  function updateNewServiceProduct(field, value) {
  setNewServiceProduct(current => ({
    ...current,
    [field]: value
  }));
}
function openCustomerOrderAction(item, action) {
  setSelectedCustomerOrder({
    ...item,
    action
  });

  setCustomerOrderForm({
    quotedPrice:
      item.quoted_price != null
        ? String(item.quoted_price)
        : '',

    costPrice:
      item.cost_price != null
        ? String(item.cost_price)
        : '',

       depositAmount:
      ['payment', 'confirm'].includes(action)
        ? ''
        : item.deposit_amount != null
          ? String(item.deposit_amount)
          : '',
    paymentMethod: ['payment', 'confirm'].includes(action)
      ? ''
      : item.payment_method || '',
    paymentReference: ['payment', 'confirm'].includes(action)
      ? ''
      : item.payment_reference || '',

    supplier: item.supplier || '',
    supplierReference:
      item.supplier_reference || '',
    trackingReference:
      item.tracking_reference || '',

    expectedArrivalAt: '',

    staffNote: item.staff_note || '',
    cancellationReason: ''
  });

  setCustomerOrderNotice('');
}


function closeCustomerOrderAction() {
  setSelectedCustomerOrder(null);

  setCustomerOrderForm({
    quotedPrice: '',
    costPrice: '',
    paymentMethod: '',
paymentReference: '',
    depositAmount: '',
    supplier: '',
    supplierReference: '',
    trackingReference: '',
    expectedArrivalAt: '',
    staffNote: '',
    cancellationReason: ''
  });
}
function updateNewServiceField(index, field, value) {
  setNewServiceFields(current =>
    current.map((item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            [field]: value
          }
        : item
    )
  );
}

function addNewServiceField() {
  setNewServiceFields(current => [
    ...current,
    {
      name: '',
      label: '',
      type: 'text',
      required: true,
      options: ''
    }
  ]);
}

function removeNewServiceField(index) {
  setNewServiceFields(current =>
    current.filter(
      (_, itemIndex) => itemIndex !== index
    )
  );
}

async function createServiceProduct() {
  try {
    setCreatingService(true);
    setServiceNotice('');

    if (!newServiceProduct.service_id) {
      throw new Error(
        'Please select a service category.'
      );
    }

    if (!newServiceProduct.name.trim()) {
      throw new Error(
        'Service product name is required.'
      );
    }

    if (!newServiceProduct.code.trim()) {
      throw new Error(
        'Service code is required.'
      );
    }

    const costPrice =
      Number(newServiceProduct.cost_price || 0);

    const sellingPrice =
      Number(newServiceProduct.selling_price || 0);

    if (
      Number.isNaN(costPrice) ||
      costPrice < 0
    ) {
      throw new Error(
        'Invalid cost price.'
      );
    }

    if (
      Number.isNaN(sellingPrice) ||
      sellingPrice < 0
    ) {
      throw new Error(
        'Invalid selling price.'
      );
    }

    if (sellingPrice < costPrice) {
      throw new Error(
        'Selling price cannot be lower than cost price.'
      );
    }

    if (
      newServiceProduct.active &&
      sellingPrice <= 0
    ) {
      throw new Error(
        'Set a selling price before activating.'
      );
    }

    const cleanedFields =
      newServiceFields
        .filter(
          field =>
            field.name.trim() &&
            field.label.trim()
        )
        .map(field => {
          const result = {
            name: field.name.trim(),
            label: field.label.trim(),
            type: field.type,
            required: Boolean(
              field.required
            )
          };

          if (
            field.type === 'select'
          ) {
            result.options =
              field.options
                .split(',')
                .map(item => item.trim())
                .filter(Boolean);
          }

          return result;
        });

    if (cleanedFields.length === 0) {
      throw new Error(
        'Add at least one customer form field.'
      );
    }

    const { error } = await supabase
      .from('service_products')
      .insert({
        service_id:
          newServiceProduct.service_id,
        name:
          newServiceProduct.name.trim(),
        code:
          newServiceProduct.code
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '_'),
        cost_price: costPrice,
        selling_price: sellingPrice,
        active:
          Boolean(
            newServiceProduct.active
          ),
        metadata: {
          delivery_type: 'manual',
          fields: cleanedFields
        }
      });

    if (error) {
      throw error;
    }

    setServiceNotice(
      `${newServiceProduct.name} created successfully.`
    );

    setNewServiceProduct({
      service_id: '',
      name: '',
      code: '',
      cost_price: '',
      selling_price: '',
      active: false
    });

    setNewServiceFields([
      {
        name: '',
        label: '',
        type: 'text',
        required: true,
        options: ''
      }
    ]);

    setShowAddService(false);

    await loadAdminData();
  } catch (error) {
    console.error(
      'Create service product error:',
      error
    );

    setServiceNotice(
      error?.message ||
      'Unable to create service.'
    );
  } finally {
    setCreatingService(false);
  }
}

  async function toggleServiceProduct(product) {
    try {
      setServiceSavingId(product.id);
      setServiceNotice('');

      const newStatus =
        !product.active;

      if (
        newStatus &&
        Number(product.selling_price) <= 1
      ) {
        throw new Error(
          'Set the correct selling price before activating this service.'
        );
      }

      const { error } = await supabase
        .from('service_products')
        .update({
          active: newStatus,
          updated_at:
            new Date().toISOString()
        })
        .eq('id', product.id);

      if (error) {
        throw error;
      }

      setServiceNotice(
        `${product.name} ${
          newStatus
            ? 'activated'
            : 'disabled'
        } successfully.`
      );

      await loadAdminData();
    } catch (error) {
      console.error(
        'Service status error:',
        error
      );

      setServiceNotice(
        error?.message ||
        'Unable to update service status.'
      );
    } finally {
      setServiceSavingId(null);
    }
  }
  // ============================================
// ADMIN NOTIFICATIONS
// ============================================

async function loadNotificationHistory() {
  try {
    const { data, error } = await supabase
      .from('admin_notifications')
      .select(`
        id,
        title,
        message,
        audience_type,
        target_user_id,
        channel,
        status,
        sent_at,
        created_at
      `)
      .order('created_at', {
        ascending: false
      })
      .limit(30);

    if (error) {
      throw error;
    }

    setNotificationHistory(data || []);
  } catch (error) {
    console.error(
      'Notification history error:',
      error
    );
  }
}

async function sendAdminNotification() {
  try {
    setNotificationSending(true);
    setNotificationNotice('');

    const title = notificationTitle.trim();
    const message = notificationMessage.trim();

    if (!title) {
      throw new Error(
        'Notification title is required.'
      );
    }

    if (!message) {
      throw new Error(
        'Notification message is required.'
      );
    }

    if (
      notificationAudience === 'user' &&
      !notificationTargetUser
    ) {
      throw new Error(
        'Please select a customer.'
      );
    }

    const { data, error } =
      await supabase.functions.invoke(
        'send-admin-notification',
        {
          body: {
            title,
            message,
            audience_type:
              notificationAudience,

            target_user_id:
              notificationAudience === 'user'
                ? notificationTargetUser
                : null,

            channel: notificationChannel
          }
        }
      );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        data?.error ||
        'Unable to send notification.'
      );
    }

    setNotificationNotice(
      `Notification sent successfully to ${data.recipients} user(s).`
    );

    setNotificationTitle('');
    setNotificationMessage('');
    setNotificationAudience('all');
    setNotificationTargetUser('');
    setNotificationChannel('popup');

    await loadNotificationHistory();

  } catch (error) {
    console.error(
      'Send notification error:',
      error
    );

    setNotificationNotice(
      error?.message ||
      'Unable to send notification.'
    );
  } finally {
    setNotificationSending(false);
  }
}

useEffect(() => {
  if (adminSection === 'notifications') {
    loadNotificationHistory();
  }
}, [adminSection]);

  // ============================================
  // HELPERS
  // ============================================
async function recordCustomerOrderPayment(
  orderId,
  amount,
  paymentMethod,
  paymentReference = '',
  note = ''
) {
  setCustomerOrderActionId(orderId);
  setCustomerOrderNotice('');

  try {
    const paymentAmount = Number(amount);

    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      throw new Error(
        'Enter a valid payment amount.'
      );
    }

    if (!paymentMethod.trim()) {
      throw new Error(
        'Select a payment method.'
      );
    }

    if (
      ['bank_transfer', 'pos'].includes(
        paymentMethod
      ) &&
      !paymentReference.trim()
    ) {
      throw new Error(
        'Payment reference is required for bank transfer or POS payment.'
      );
    }

    const { data, error } =
      await supabase.rpc(
        'admin_record_customer_order_payment',
        {
          p_order_id: orderId,
          p_amount: paymentAmount,
          p_payment_method:
            paymentMethod,
          p_payment_reference:
            paymentReference.trim() ||
            null,
          p_note:
            note.trim() || null
        }
      );

    if (error) {
      throw error;
    }

    await refreshCustomerOrders();

    setCustomerOrderNotice(
      data?.fully_paid
        ? 'Payment recorded. Order is now fully paid.'
        : `Payment recorded successfully. Balance: ${money(
            data?.balance_due || 0
          )}`
    );

    closeCustomerOrderAction();
  } catch (error) {
    console.error(
      'Record customer order payment error:',
      error
    );

    setCustomerOrderNotice(
      error?.message ||
        'Unable to record payment.'
    );
  } finally {
    setCustomerOrderActionId(null);
  }
}
  async function claimServiceRequest(orderId) {
  try {
    setRequestActionId(orderId);
    setRequestNotice('');

    const { data, error } = await supabase.rpc(
      'claim_service_request',
      {
        p_order_id: orderId
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        'Unable to start processing request.'
      );
    }

    setRequestNotice(
      'Request moved to processing.'
    );

    await loadAdminData();
  } catch (error) {
    console.error(
      'Claim request error:',
      error
    );

    setRequestNotice(
      error?.message ||
      'Unable to start processing request.'
    );
  } finally {
    setRequestActionId(null);
  }
}
async function uploadApprovedCacDocuments(order) {
  const uploadedPaths = [];

  try {
    setCacDocumentUploading(true);
    setRequestNotice('');

   

    if (!cacDocuments.length) {
      throw new Error(
        'Add at least one approved document.'
      );
    }

    for (const document of cacDocuments) {
      if (!document.name.trim()) {
        throw new Error(
          'Enter a name for every document.'
        );
      }

      if (!document.file) {
        throw new Error(
          `Select a file for ${document.name || 'document'}.`
        );
      }

      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp'
      ];

      if (!allowedTypes.includes(document.file.type)) {
        throw new Error(
          `${document.file.name}: only PDF, JPG, PNG or WEBP is allowed.`
        );
      }

      if (document.file.size > 5 * 1024 * 1024) {
        throw new Error(
          `${document.file.name} is larger than 5MB.`
        );
      }
    }

    for (const document of cacDocuments) {
      const extension =
        document.file.name
          .split('.')
          .pop()
          ?.toLowerCase() || 'pdf';

      const uniqueId =
        crypto.randomUUID();

      const fileName =
        `approved-${uniqueId}.${extension}`;

      const filePath =
        `${order.user_id}/${order.id}/approved/${fileName}`;

      const { error: uploadError } =
        await supabase.storage
          .from('service-documents')
          .upload(
            filePath,
            document.file,
            {
              cacheControl: '3600',
              upsert: false
            }
          );

      if (uploadError) {
        throw uploadError;
      }

      uploadedPaths.push(filePath);

      const { data, error } =
        await supabase.rpc(
          'admin_attach_manual_service_document',
          {
            p_order_id: order.id,
            p_document_name:
              document.name.trim(),
            p_document_path: filePath
          }
        );

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(
          `Unable to attach ${document.name}.`
        );
      }
    }

    setRequestNotice(
  `${cacDocuments.length} result document(s) uploaded successfully.`
);

    setCacDocuments([
      {
  name: '',
  file: null
}
    ]);

    setCacDocumentOrderId(null);

    await loadAdminData();

  } catch (error) {
    console.error(
      'CAC approved documents upload error:',
      error
    );

    /*
      Only remove files that were uploaded to Storage.
      The database RPC remains the authority for
      successfully attached documents.
    */
    if (uploadedPaths.length > 0) {
      try {
        await supabase.storage
          .from('service-documents')
          .remove(uploadedPaths);
      } catch (cleanupError) {
        console.error(
          'CAC document cleanup error:',
          cleanupError
        );
      }
    }

    setRequestNotice(
      error?.message ||
      'Unable to upload approved CAC documents.'
    );
  } finally {
    setCacDocumentUploading(false);
  }
}
async function completeServiceRequest(orderId) {
  const staffNote = window.prompt(
    'Optional note for this completed request:'
  );

  if (staffNote === null) {
    return;
  }

  try {
    setRequestActionId(orderId);
    setRequestNotice('');

    /*
      Always fetch the latest response_payload before
      completion so saved result text/documents are
      never overwritten by stale frontend data.
    */
    const {
      data: latestOrder,
      error: orderError
    } = await supabase
      .from('orders')
      .select('response_payload')
      .eq('id', orderId)
      .single();

    if (orderError) {
      throw orderError;
    }

    const latestResponsePayload =
      latestOrder?.response_payload || {};

    const { data, error } = await supabase.rpc(
      'complete_service_request',
      {
        p_order_id: orderId,
        p_response_payload:
          latestResponsePayload,
        p_staff_note:
          staffNote.trim() || null
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        'Unable to complete request.'
      );
    }

    setRequestNotice(
      'Request completed successfully.'
    );

    await loadAdminData();
  } catch (error) {
    console.error(
      'Complete request error:',
      error
    );

    setRequestNotice(
      error?.message ||
        'Unable to complete request.'
    );
  } finally {
    setRequestActionId(null);
  }
}
async function cancelManualServiceRequest(order) {
  const reason = cancelRequestReason.trim();

  if (!reason) {
    setRequestNotice(
      'Enter a reason for cancelling this request.'
    );
    return;
  }

  const amount = Number(order.amount || 0);

  const confirmed = window.confirm(
    cancelRequestRefund && amount > 0
      ? `Cancel this request and refund ₦${amount.toLocaleString()} to the customer's wallet?`
      : 'Cancel this request without a wallet refund?'
  );

  if (!confirmed) {
    return;
  }

  try {
    setCancelRequestSaving(true);
    setRequestNotice('');

    const { data, error } = await supabase.rpc(
      'admin_cancel_manual_service_request',
      {
        p_order_id: order.id,
        p_reason: reason,
        p_refund:
          amount > 0
            ? cancelRequestRefund
            : false
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        'Unable to cancel request.'
      );
    }

    if (data.refunded) {
      setRequestNotice(
        `Request cancelled. ₦${Number(
          data.refund_amount || 0
        ).toLocaleString()} refunded to the customer's wallet.`
      );
    } else {
      setRequestNotice(
        'Request cancelled successfully.'
      );
    }

    setCancelRequestOrderId(null);
    setCancelRequestReason('');
    setCancelRequestRefund(true);

    await loadAdminData();
  } catch (error) {
    console.error(
      'Cancel manual service request error:',
      error
    );

    setRequestNotice(
      error?.message ||
        'Unable to cancel request.'
    );
  } finally {
    setCancelRequestSaving(false);
  }
}
async function saveManualServiceResult(order) {
  try {
    setManualResultSaving(true);
    setRequestNotice('');

    const resultType = manualResultType;

    if (
      (resultType === 'text' ||
        resultType === 'text_document') &&
      !manualResultText.trim()
    ) {
      throw new Error(
        'Enter the result text or number.'
      );
    }

    const { data, error } = await supabase.rpc(
      'admin_set_manual_service_result',
      {
        p_order_id: order.id,
        p_result_type: resultType,
        p_result_text:
          resultType === 'text' ||
          resultType === 'text_document'
            ? manualResultText.trim()
            : null
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error(
        'Unable to save service result.'
      );
    }

    setRequestNotice(
      'Service result saved successfully.'
    );

    setManualResultOrderId(null);
    setManualResultText('');
    setManualResultType('text');

    await loadAdminData();
  } catch (error) {
    console.error(
      'Save manual service result error:',
      error
    );

    setRequestNotice(
      error?.message ||
        'Unable to save service result.'
    );
  } finally {
    setManualResultSaving(false);
  }
}
async function verifyStaffSale() {
  if (!staffSaleToVerify?.id) {
    return;
  }

  try {
    setStaffSaleVerifyLoading(true);
    setStaffSaleVerifyNotice('');
    setStaffAdminNotice('');

    const saleAmount = Number(
      staffSaleVerifyForm.saleAmount
    );

    const serviceCost = Number(
      staffSaleVerifyForm.serviceCost
    );

    if (
      staffSaleVerifyForm.saleAmount === '' ||
      !Number.isFinite(saleAmount) ||
      saleAmount < 0
    ) {
      throw new Error(
        'Enter a valid sale amount.'
      );
    }

    if (
      staffSaleVerifyForm.serviceCost === '' ||
      !Number.isFinite(serviceCost) ||
      serviceCost < 0
    ) {
      throw new Error(
        'Enter a valid service cost.'
      );
    }

    if (serviceCost > saleAmount) {
      throw new Error(
        'Service cost cannot exceed sale amount.'
      );
    }

    const { data, error } =
      await supabase.rpc(
        'admin_verify_staff_service_sale',
        {
          p_service_sale_id:
            staffSaleToVerify.id,
          p_sale_amount: saleAmount,
          p_service_cost: serviceCost
        }
      );

    if (error) {
      throw error;
    }

    console.log(
      'Staff sale verified:',
      data
    );
    setStaffAdminNotice(
  `Sale verified successfully. Gross profit: ₦${Number(
    data?.gross_profit || 0
  ).toLocaleString()}. Commission: ₦${Number(
    data?.commission_amount || 0
  ).toLocaleString()}.`
);

    setStaffSaleVerifyOpen(false);
    setStaffSaleToVerify(null);

    setStaffSaleVerifyForm({
      saleAmount: '',
      serviceCost: ''
    });

    setStaffSaleVerifyNotice('');

    await loadAdminData();

  } catch (error) {
    console.error(
      'Verify staff sale error:',
      error
    );

    setStaffSaleVerifyNotice(
      error?.message ||
        'Unable to verify staff sale.'
    );
  } finally {
    setStaffSaleVerifyLoading(false);
  }
}
async function approveStaffCommission(
  commissionId
) {
  if (!commissionId) {
    return;
  }

  try {
    const confirmed = window.confirm(
      'Approve this staff commission?'
    );
    setStaffAdminNotice('');


    if (!confirmed) {
      return;
    }

    const { data, error } =
      await supabase.rpc(
        'admin_approve_staff_commission',
        {
          p_commission_id: commissionId
        }
      );

    if (error) {
      throw error;
    }

   console.log(
  'Staff commission approved:',
  data
);

const approvedCommission =
  staffCommissions.find(
    commission =>
      commission.id === commissionId
  );

setStaffAdminNotice(
  `Staff commission of ₦${Number(
    approvedCommission?.commission_amount || 0
  ).toLocaleString()} approved successfully.`
);

await loadAdminData();

  } catch (error) {
    console.error(
      'Approve staff commission error:',
      error
    );

    window.alert(
      error?.message ||
        'Unable to approve staff commission.'
    );
  }
}

async function creditStaffCommissionWallet(commissionId) {
  if (!commissionId) {
    return;
  }

  const commission = staffCommissions.find(
    item => item.id === commissionId
  );

  if (!commission) {
    window.alert('Staff commission not found.');
    return;
  }

  if (commission.status !== 'approved') {
    window.alert('Only approved commissions can be credited.');
    return;
  }

  const amount = Number(commission.commission_amount || 0);

  const confirmed = window.confirm(
    `Credit ₦${amount.toLocaleString('en-NG')} to this staff wallet?`
  );

  if (!confirmed) {
    return;
  }

  try {
    setStaffAdminNotice('');

    const { data, error } = await supabase.rpc(
      'admin_credit_staff_wallet',
      {
        p_commission_id: commissionId
      }
    );

    if (error) {
      throw error;
    }

    console.log('STAFF WALLET CREDIT:', data);

    setStaffAdminNotice(
      `₦${Number(data?.credited_amount || amount).toLocaleString('en-NG')} credited to staff wallet successfully.`
    );

    await loadAdminData();

  } catch (error) {
    console.error('CREDIT STAFF WALLET ERROR:', error);

    window.alert(
      error?.message ||
      'Unable to credit staff wallet.'
    );
  }
}

async function submitStaffWalletPayout() {
  if (staffPayoutLoading) return;

  setStaffPayoutError('');

  if (!staffPayoutTarget?.id) {
    setStaffPayoutError('Please select a staff member.');
    return;
  }

  const rawAmount = staffPayoutAmount.trim();
  const amount = Number(rawAmount);
  const reference = staffPayoutReference.trim();

  if (
    !rawAmount ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !/^\d+(\.\d{1,2})?$/.test(rawAmount)
  ) {
    setStaffPayoutError('Enter a valid payout amount.');
    return;
  }

  if (!reference) {
    setStaffPayoutError('Payment reference is required.');
    return;
  }

if (
  adminStaffWalletsLoading ||
  adminStaffWalletsError ||
  !selectedStaffWallet
) {
  setStaffPayoutError(
    'Wallet balance is unavailable. Please try again.'
  );
  return;
}

if (amount > staffAvailableBalance) {
  setStaffPayoutError(
    'Insufficient staff wallet balance.'
  );
  return;
}

  const confirmed = window.confirm(
    `Confirm that ₦${amount.toLocaleString('en-NG')} ` +
    `has already been paid to ${staffPayoutTarget.staff_code}?`
  );

  if (!confirmed) return;

  try {
    setStaffPayoutLoading(true);

    const { data, error } = await supabase.rpc(
      'admin_payout_staff_wallet',
      {
        p_staff_id: staffPayoutTarget.id,
        p_amount: amount,
        p_payment_reference: reference
      }
    );

    if (error) throw error;

    if (data?.success === false) {
      throw new Error(data.error || 'Staff payout failed.');
    }

    setStaffPayoutOpen(false);
    setStaffPayoutTarget(null);
    setStaffPayoutAmount('');
    setStaffPayoutReference('');

    setStaffAdminNotice(
      `Staff payout of ₦${amount.toLocaleString('en-NG')} recorded successfully.`
    );

    await loadAdminData();
  } catch (error) {
    console.error('Staff payout error:', error);

    setStaffPayoutError(
      error?.message || 'Unable to record staff payout.'
    );
  } finally {
    setStaffPayoutLoading(false);
  }
}

const selectedStaffWallet = adminStaffWallets.find(
  wallet => wallet.staff_id === staffPayoutTarget?.id
);

const staffAvailableBalance = Number(
  selectedStaffWallet?.wallet_balance ?? 0
);

const staffPayoutValue = Number(staffPayoutAmount || 0);

const staffBalanceAfterPayout =
  staffAvailableBalance - staffPayoutValue;


async function payStaffCommission() {
  if (!staffCommissionToPay) {
    return;
  }

  const paymentReference =
    staffCommissionPaymentReference.trim();

  if (!paymentReference) {
    setStaffCommissionPayNotice(
      'Payment reference is required.'
    );
    return;
  }

  try {
    setStaffCommissionPayLoading(true);
    setStaffCommissionPayNotice('');

    const { data, error } = await supabase.rpc(
      'admin_pay_staff_commission',
      {
        p_commission_id:
          staffCommissionToPay.id,
        p_payment_reference:
          paymentReference
      }
    );

    if (error) {
      throw error;
    }

    console.log(
      'STAFF COMMISSION PAYMENT:',
      data
    );

    const paidAmount = Number(
      staffCommissionToPay.commission_amount || 0
    );

    setStaffAdminNotice(
      `Staff commission of ₦${paidAmount.toLocaleString()} marked as paid successfully.`
    );

    setStaffCommissionPayOpen(false);
    setStaffCommissionToPay(null);
    setStaffCommissionPaymentReference('');
    setStaffCommissionPayNotice('');

    await loadAdminData();
  } catch (error) {
    console.error(
      'PAY STAFF COMMISSION ERROR:',
      error
    );

    setStaffCommissionPayNotice(
      error?.message ||
        'Unable to mark commission as paid.'
    );
  } finally {
    setStaffCommissionPayLoading(false);
  }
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

  function dateTime(value) {
    if (!value) return '-';

    return new Date(value).toLocaleString(
      'en-NG',
      {
        dateStyle: 'medium',
        timeStyle: 'short'
      }
    );
  }

  // ============================================
  // STATS
  // ============================================

  const totalUsers =
    profiles.length;

  const activeUsers =
    profiles.filter(
      item =>
        item.status?.toLowerCase() ===
        'active'
    ).length;

  const totalWalletBalance =
    wallets.reduce(
      (total, item) =>
        total +
        Number(item.balance || 0),
      0
    );

const successfulOrders =
  orders.filter(
    item =>
      item.status?.toLowerCase() ===
      'success'
  );

const successfulIdentityRequests =
  identityRequests.filter(
    item =>
      item.status?.toLowerCase() ===
      'success'
  );

const totalOrders =
  orders.length +
  identityRequests.length;

const totalSuccessful =
  successfulOrders.length +
  successfulIdentityRequests.length;

const totalSales =
  successfulOrders.reduce(
    (total, item) =>
      total +
      Number(item.amount || 0),
    0
  ) +
  successfulIdentityRequests.reduce(
    (total, item) =>
      total +
      Number(item.amount || 0),
    0
  );

const totalCost =
  successfulOrders.reduce(
    (total, item) =>
      total +
      Number(item.cost_price || 0),
    0
  ) +
  successfulIdentityRequests.reduce(
    (total, item) =>
      total +
      Number(item.provider_cost || 0),
    0
  );

const totalProfit =
  successfulOrders.reduce(
    (total, item) =>
      total +
      Number(item.profit || 0),
    0
  ) +
  successfulIdentityRequests.reduce(
    (total, item) =>
      total +
      Number(item.profit || 0),
    0
  );

  const successfulFunding =
    walletTransactions.filter(
      item =>
        item.type?.toLowerCase() ===
          'funding' &&
        item.status?.toLowerCase() ===
          'success'
    );

  const totalFunding =
    successfulFunding.reduce(
      (total, item) =>
        total +
        Number(item.amount || 0),
      0
    );
   // ============================================
// TODAY / DAILY ACTIVITY
// ============================================
function isInActivityRange(value, range) {
  if (!value) return false;

  const date = new Date(value);
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const startOfYesterday =
    new Date(startOfToday);

  startOfYesterday.setDate(
    startOfYesterday.getDate() - 1
  );

  const startOfWeek =
    new Date(startOfToday);

  const day =
    startOfWeek.getDay();

  const diff =
    day === 0
      ? 6
      : day - 1;

  startOfWeek.setDate(
    startOfWeek.getDate() - diff
  );

  const startOfMonth =
    new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

  if (range === 'today') {
    return date >= startOfToday;
  }

  if (range === 'yesterday') {
    return (
      date >= startOfYesterday &&
      date < startOfToday
    );
  }

  if (range === 'week') {
    return date >= startOfWeek;
  }

  if (range === 'month') {
    return date >= startOfMonth;
  }

  return true;
}
const [staffActivationForm, setStaffActivationForm] =
  useState({
    staffCode: '',
    staffRole: 'growth_officer',
    commissionRate: '20',
    attributionDays: '90'
  });

const [staffActivationUser, setStaffActivationUser] =
  useState(null);

const [staffActivationLoading, setStaffActivationLoading] =
  useState(false);

const [staffActivationNotice, setStaffActivationNotice] =
  useState('');

const rangeSuccessfulOrders =
  successfulOrders.filter(
    item =>
      isInActivityRange(
        item.created_at,
        activityRange
      )
  );


const rangeDataPurchases =
  rangeSuccessfulOrders.filter(
    item =>
      item.order_type
        ?.toLowerCase() === 'data'
  );
const rangeAirtimePurchases =
  rangeSuccessfulOrders.filter(
    item =>
      item.order_type
        ?.toLowerCase() === 'airtime'
  );

const rangeNinRequests =
  successfulIdentityRequests.filter(
    item =>
      item.service
        ?.toLowerCase() === 'nin' &&
      isInActivityRange(
        item.created_at,
        activityRange
      )
  );


const rangeBvnRequests =
  successfulIdentityRequests.filter(
    item =>
      item.service
        ?.toLowerCase() === 'bvn' &&
      isInActivityRange(
        item.created_at,
        activityRange
      )
  );


const rangeManualServices =
  serviceRequests.filter(
    item =>
      isInActivityRange(
        item.created_at,
        activityRange
      )
  );


const rangeSuccessfulCount =
  rangeSuccessfulOrders.length +
  rangeNinRequests.length +
  rangeBvnRequests.length;


const rangeSales =
  rangeSuccessfulOrders.reduce(
    (total, item) =>
      total +
      Number(item.amount || 0),
    0
  ) +
  rangeNinRequests.reduce(
    (total, item) =>
      total +
      Number(item.amount || 0),
    0
  ) +
  rangeBvnRequests.reduce(
    (total, item) =>
      total +
      Number(item.amount || 0),
    0
  );


const rangeProfit =
  rangeSuccessfulOrders.reduce(
    (total, item) =>
      total +
      Number(item.profit || 0),
    0
  ) +
  rangeNinRequests.reduce(
    (total, item) =>
      total +
      Number(item.profit || 0),
    0
  ) +
  rangeBvnRequests.reduce(
    (total, item) =>
      total +
      Number(item.profit || 0),
    0
  );

  const combinedActivity = [
    ...orders.map(item => ({
      id: `order-${item.id}`,
      source: 'order',
      type:
        item.order_type ||
        'service',
      network:
        item.network || '-',
      phone:
        item.phone || '-',
      amount:
        item.amount || 0,
      cost_price:
        item.cost_price || 0,
      profit:
        item.profit || 0,
      status:
        item.status,
      reference:
        item.reference,
      created_at:
        item.created_at
    })),
    ...identityRequests.map(item => ({
  id: `identity-${item.id}`,
  source: 'identity',
  type: `${(item.service || 'identity').toUpperCase()} ${item.tier || ''}`.trim(),
  network: item.provider_code || '-',
  phone: '-',
  amount: Number(item.amount) || 0,
  cost_price: Number(item.provider_cost) || 0,
  profit: Number(item.profit) || 0,
  status: item.status,
  reference:
    item.provider_reference ||
    item.product_code ||
    '-',
  created_at: item.created_at
})),
    ...airtimeCashTransactions.map(item => ({
      id: `airtime-cash-${item.id}`,
      source: 'airtime_cash',
      type: 'airtime_to_cash',
      network: item.network || '-',
      phone: item.phone || '-',
      amount: Number(item.amount) || 0,
      cost_price: Number(item.provider_credit) || 0,
      profit: Number(item.profit) || 0,
      status: item.status,
      reference: `AIRTIME-CASH-${item.id}`,
      created_at: item.created_at
    })),

        ...walletTransactions
      .filter(item => {
        const reference = String(item.reference || '');
        // Data/Airtime purchase entries are represented by their
        // order row instead (same rule as the customer history).
        return !(
          reference.startsWith('ASARTUN-DATA-') ||
          reference.startsWith('REFUND-ASARTUN-DATA-') ||
          reference.startsWith('ASARTUN-AIRTIME-') ||
          reference.startsWith('REFUND-ASARTUN-AIRTIME-') ||
          reference.startsWith('AIRTIME-CASH-')
        );
      })
      .map(item => ({
      id: `wallet-${item.id}`,
      source: 'wallet',
      type:
        item.type || 'wallet',
      network: '-',
      phone: '-',
      amount:
        item.amount || 0,
      cost_price: 0,
      profit: 0,
      status:
        item.status,
      reference:
        item.reference,
      created_at:
        item.created_at
    }))
  ]
    .sort(
      (a, b) =>
        new Date(b.created_at) -
        new Date(a.created_at)
    )
    .slice(0, 15);

  if (adminLoading) {
    return (
      <div className="form-card">
        <p>
          Loading admin dashboard...
        </p>
      </div>
    );
  }

  return (
    <div>
      {adminToast && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            pointerEvents: 'none'
          }}
        >
          <div
            role="status"
            aria-live="polite"
            className="form-card"
            style={{
              width: '100%',
              maxWidth: '460px',
              margin: 0,
              textAlign: 'center',
              boxShadow: '0 12px 36px rgba(0, 0, 0, 0.24)',
              border: adminError
                ? '1px solid rgba(139, 30, 30, 0.35)'
                : '1px solid rgba(11, 74, 53, 0.25)',
              pointerEvents: 'auto'
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                margin: '0 auto 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: 700,
                background: adminError
                  ? 'rgba(139, 30, 30, 0.10)'
                  : 'rgba(11, 74, 53, 0.10)'
              }}
            >
              {adminError ? '!' : '✓'}
            </div>

            <h3 style={{ marginBottom: '8px' }}>
              {adminError ? 'Action Failed' : 'Success'}
            </h3>

            <p style={{ margin: 0 }}>
              {adminToast}
            </p>

            <button
              type="button"
              className="smallbtn"
              style={{ marginTop: '18px' }}
             
onClick={() => {
  setAdminError('');
  setAdminNotice('');
  setRequestNotice('');
  setServiceNotice('');
  setFundingNotice('');
}}
            >
              OK
            </button>
          </div>
        </div>
      )}
      {walletConfirm && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(0, 0, 0, 0.48)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => setWalletConfirm(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-confirm-title"
            className="form-card"
            style={{
              width: '100%',
              maxWidth: '460px',
              margin: 0
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 id="wallet-confirm-title">
              {walletConfirm.title}
            </h3>

            <p style={{ marginTop: '10px' }}>
              {walletConfirm.message}
            </p>

            {walletConfirm.note && (
              <p
                style={{
                  marginTop: '8px',
                  opacity: 0.8,
                  fontSize: '14px'
                }}
              >
                {walletConfirm.note}
              </p>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '20px'
              }}
            >
              <button
                type="button"
                className="smallbtn"
                onClick={() => setWalletConfirm(null)}
                disabled={walletAdjustLoading}
              >
                Cancel
              </button>

             <button
  type="button"
  className="smallbtn"
  disabled={walletAdjustLoading}
  onClick={async () => {
    const action = walletConfirm.action;
    setWalletConfirm(null);
    await action();
  }}
>
  {walletAdjustLoading
    ? 'Please wait...'
    : walletConfirm.confirmLabel}
</button>

            </div>
          </div>
        </div>
      )}
      
      
{fundingNotice && (
  <div
    role="status"
    style={{
      position: 'fixed',
      top: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 99999,
      maxWidth: 'calc(100vw - 32px)',
      padding: '14px 20px',
      background: '#166534',
      color: '#fff',
      borderRadius: '12px',
      boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
      textAlign: 'center'
    }}
  >
    {fundingNotice}
    <button
      type="button"
      onClick={() => setFundingNotice('')}
      style={{
        marginLeft: '15px',
        border: 'none',
        background: 'transparent',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '20px'
      }}
    >
      ×
    </button>
  </div>
)}

      <div className="section-title">
        <ShieldCheck />

        <div>
          <h2>Admin Dashboard</h2>

          <p>
            ASARTUN system overview and
            business performance.
          </p>
        </div>
      </div>

      <div className="admin-actions">
        <button
          className="smallbtn"
          onClick={loadAdminData}
          disabled={adminLoading}
        >
          Refresh Dashboard
        </button>
      </div>

    <div className="admin-menu-bar">
  <button
    type="button"
    className="admin-menu-toggle"
    onClick={() =>
      setAdminMenuOpen(current => !current)
    }
  >
    ☰
    <span>
      {adminSection
        .replaceAll('-', ' ')
        .replace(/\b\w/g, char =>
          char.toUpperCase()
        )}
    </span>
  </button>
</div>

{adminMenuOpen && (
  <>
    <div
      className="admin-sidebar-overlay"
      onClick={() => setAdminMenuOpen(false)}
    />

    <aside className="admin-sidebar">
      <div className="admin-sidebar-header">
        <div>
          <b>ASARTUN Admin</b>
          <span>Management Menu</span>
        </div>

        <button
          type="button"
          className="admin-sidebar-close"
          onClick={() =>
            setAdminMenuOpen(false)
          }
        >
          ×
        </button>
      </div>

      <div className="admin-sidebar-menu">
        {[
          ['overview', 'Overview'],
          ['users-wallets', 'All Users & Wallets'],
          ['customer-activity', 'Customer Activity'],
          ['performance', 'Provider / Network Performance'],
          ['services', 'Services'],
          ['requests', 'Service Requests'],
          ['customer-orders', 'Customer Orders'],
          ['product-management', 'Product Management'],
          ['funding', 'Manual Funding'],
          ['payment-gateways', 'Payment Gateways'],
          ['providers', 'Providers'],
          ['bonus-settings', 'Bonus & Discount'],
          ['data', 'Data Plans'],
          ['airtime', 'Airtime'],
          ['airtime-cash', 'Airtime to Cash'],
          ['techhub', 'TechHub Services'],
          ['orders', 'Orders'],
          ['notifications', 'Notifications'],
          ['staff', 'Staff Management'],
          ...(isSuperAdmin
            ? [['admins', 'Admin Management']]
            : [])
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={
              adminSection === key
                ? 'admin-sidebar-item active'
                : 'admin-sidebar-item'
            }
            onClick={() => {
              setAdminSection(key);
              setAdminMenuOpen(false);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="admin-sidebar-home"
        onClick={() => {
          setAdminMenuOpen(false);
          navigateTo('home');
        }}
      >
        ← Back to Dashboard
      </button>
    </aside>
  </>
)}
 {adminSection === 'staff' && (
  <div className="admin-section">
    <div className="admin-section-header">
      <div>
        <h3>Staff Management</h3>
        <p>
          Activate and manage ASARTUN staff accounts.
        </p>
      </div>
    </div>
   
{staffAdminNotice && (
  <div
    role="status"
    style={{
      position: 'fixed',
      top: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      width: 'max-content',
      maxWidth: 'calc(100vw - 32px)',
      padding: '14px 18px',
      borderRadius: '12px',
      background: '#0b4b38',
      color: '#ffffff',
      boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      fontSize: '14px'
    }}
  >
    <span>{staffAdminNotice}</span>

    <button
      type="button"
      onClick={() => setStaffAdminNotice('')}
      aria-label="Close notification"
      style={{
        border: 'none',
        background: 'transparent',
        color: '#ffffff',
        cursor: 'pointer',
        fontSize: '20px'
      }}
    >
      ×
    </button>
  </div>
)}

{/* Staff Wallet Payout Modal */}
{staffPayoutOpen && staffPayoutTarget && (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.55)',
      zIndex: 10000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-payout-title"
      style={{
        background: '#fff',
        borderRadius: '14px',
        padding: '24px',
        width: '100%',
        maxWidth: '430px',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}
    >
      <h3 id="staff-payout-title">Record Staff Payout</h3>

      <p className="muted">
        Staff: <strong>{staffPayoutTarget.staff_code}</strong>
      </p>

      <p className="muted">
        Record only money already paid to this staff.
        This does not initiate a bank transfer.
      </p>
      
{/* Staff Wallet Balance */}
<div
  style={{
    background: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '18px'
  }}
>
  <p style={{ margin: '0 0 6px' }}>
    Available Commission Balance
  </p>

  {adminStaffWalletsLoading ? (
    <p>Loading balance...</p>
  ) : adminStaffWalletsError ? (
    <p style={{ color: '#b42318' }}>
      {adminStaffWalletsError}
    </p>
  ) : !selectedStaffWallet ? (
    <p>Wallet balance unavailable.</p>
  ) : (
    <>
      <h2 style={{ color: '#166534' }}>
        ₦{staffAvailableBalance.toLocaleString('en-NG', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })}
      </h2>

      <p>
        Balance After Payout:{' '}
        <strong
          style={{
            color:
              staffBalanceAfterPayout < 0
                ? '#b42318'
                : '#166534'
          }}
        >
          ₦{staffBalanceAfterPayout.toLocaleString(
            'en-NG',
            {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            }
          )}
        </strong>
      </p>
    </>
  )}
</div>


      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitStaffWalletPayout();
        }}
      >
        <label htmlFor="staff-payout-amount">
          Amount (₦)
        </label>
        <input
          id="staff-payout-amount"
          type="number"
          min="0.01"
          step="0.01"
          value={staffPayoutAmount}
          onChange={(event) =>
            setStaffPayoutAmount(event.target.value)
          }
          placeholder="Enter amount"
          required
          disabled={staffPayoutLoading}
          style={{
            width: '100%',
            padding: '12px',
            margin: '8px 0 16px'
          }}
        />

        <label htmlFor="staff-payout-reference">
          Payment Reference
        </label>
        <input
          id="staff-payout-reference"
          type="text"
          value={staffPayoutReference}
          onChange={(event) =>
            setStaffPayoutReference(event.target.value)
          }
          placeholder="Bank transfer reference"
          required
          disabled={staffPayoutLoading}
          style={{
            width: '100%',
            padding: '12px',
            margin: '8px 0 16px'
          }}
        />

        {staffPayoutError && (
          <p role="alert" style={{ color: '#b42318' }}>
            {staffPayoutError}
          </p>
        )}

        <div
          style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'flex-end',
            marginTop: '18px'
          }}
        >
          <button
            type="button"
            className="smallbtn"
            disabled={staffPayoutLoading}
            onClick={() => {
              setStaffPayoutOpen(false);
              setStaffPayoutTarget(null);
              setStaffPayoutError('');
            }}
          >
            Cancel
          </button>

         
<button
  type="submit"
  className="smallbtn"
  disabled={
    staffPayoutLoading ||
    adminStaffWalletsLoading ||
    !!adminStaffWalletsError ||
    !selectedStaffWallet ||
    !Number.isFinite(Number(staffPayoutAmount)) ||
    Number(staffPayoutAmount) <= 0 ||
    Number(staffPayoutAmount) > Number(staffAvailableBalance)
  }
  style={{
    opacity:
      Number(staffPayoutAmount) > Number(staffAvailableBalance)
        ? 0.4
        : 1,
    cursor:
      Number(staffPayoutAmount) > Number(staffAvailableBalance)
        ? 'not-allowed'
        : 'pointer'
  }}
>
  {staffPayoutLoading
    ? 'Please wait...'
    : 'Record Payout'}
</button>


        </div>
      </form>
    </div>
  </div>
)}


    <div className="form-card">
      <h3>Activate Staff</h3>

      <p className="muted">
        Select an existing customer account and activate
        it as an ASARTUN staff member.
      </p>
    {staffActivationUser && (
  <div
    role="presentation"
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 12000,
      background: 'rgba(0, 0, 0, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}
    onClick={() => {
      if (!staffActivationLoading) {
        setStaffActivationUser(null);
        setStaffActivationNotice('');
      }
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-activation-title"
      className="form-card"
      style={{
        width: '100%',
        maxWidth: '520px',
        maxHeight: '90vh',
        overflowY: 'auto',
        margin: 0
      }}
      onClick={e => e.stopPropagation()}
    >
      <h3 id="staff-activation-title">
        Activate{' '}
        {staffActivationUser.full_name || 'User'}
      </h3>

      <p className="muted">
        Configure this staff account before activation.
      </p>

      <div className="form-grid">
        <div>
          <label>Staff Code</label>

          <input
            type="text"
            placeholder="Example: STF002"
            value={staffActivationForm.staffCode}
            onChange={e =>
              setStaffActivationForm(current => ({
                ...current,
                staffCode:
                  e.target.value.toUpperCase()
              }))
            }
          />
        </div>

        <div>
          <label>Staff Role</label>

          <select
            value={staffActivationForm.staffRole}
            onChange={e =>
              setStaffActivationForm(current => ({
                ...current,
                staffRole: e.target.value
              }))
            }
          >
            <option value="growth_officer">
              Growth Officer
            </option>

            <option value="manager">
              Manager
            </option>
          </select>
        </div>

        <div>
          <label>Commission Rate (%)</label>

          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={
              staffActivationForm.commissionRate
            }
            onChange={e =>
              setStaffActivationForm(current => ({
                ...current,
                commissionRate: e.target.value
              }))
            }
          />
        </div>

        <div>
          <label>Attribution Days</label>

          <input
            type="number"
            min="1"
            value={
              staffActivationForm.attributionDays
            }
            onChange={e =>
              setStaffActivationForm(current => ({
                ...current,
                attributionDays: e.target.value
              }))
            }
          />
        </div>
      </div>

      {staffActivationNotice && (
        <div
          className="notice"
          style={{ marginTop: '15px' }}
        >
          {staffActivationNotice}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '10px',
          flexWrap: 'wrap',
          marginTop: '20px'
        }}
      >
        <button
          type="button"
          className="smallbtn"
          disabled={staffActivationLoading}
          onClick={() => {
            setStaffActivationUser(null);
            setStaffActivationNotice('');
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          className="smallbtn"
          disabled={staffActivationLoading}
          onClick={activateStaff}
        >
          {staffActivationLoading
            ? 'Activating...'
            : 'Confirm Activation'}
        </button>
      </div>
    </div>
  </div>
)}
      <div
  className="admin-table-wrap"
  style={{ marginTop: '20px' }}
>
  <table className="admin-table">
    <thead>
      <tr>
        <th>Name</th>
        <th>Phone</th>
        <th>Status</th>
        <th>Action</th>
      </tr>
    </thead>

    <tbody>
      {profiles
        .filter(item => item.role === 'customer')
        .map(item => (
          <tr key={item.id}>
            <td>{item.full_name || '-'}</td>

            <td>{item.phone || '-'}</td>

            <td>
              {item.account_status || 'active'}
            </td>

            <td>
              <button
  type="button"
  className="smallbtn"
  onClick={() => {
    setStaffActivationUser(item);

    setStaffActivationForm({
      staffCode: '',
      staffRole: 'growth_officer',
      commissionRate: '20',
      attributionDays: '90'
    });

    setStaffActivationNotice('');
  }}
>
  Activate Staff
</button>
<button
  type="button"
  className="smallbtn"
  style={{ marginLeft: '8px' }}
  onClick={() => {
    setStaffAttributionUser(item);
    setStaffAttributionStaffId('');
    setStaffAttributionLeadId('');
    setStaffAttributionNotice('');
  }}
>
  Attribute
</button>
            </td>
          </tr>
        ))}
    </tbody>
  </table>
</div>
<div
  className="admin-section-header"
  style={{ marginTop: '30px' }}
>
  <div>
    <h3>Active Staff</h3>
    <p>
      ASARTUN staff accounts and their current settings.
    </p>
  </div>
</div>

{staffProfiles.length === 0 ? (
  <div className="form-card">
    <p>No staff accounts found.</p>
  </div>
) : (
  <div className="admin-table-wrap">
    <table className="admin-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Staff Code</th>
          <th>Role</th>
          <th>Status</th>
          <th>Commission</th>
          <th>Attribution</th>
          <th>Hire Date</th>
          <th>Actions</th>
        </tr>
      </thead>

      <tbody>
        {staffProfiles.map(staff => {
          const staffUser = profiles.find(
            profile => profile.id === staff.user_id
          );

          return (
            <tr key={staff.id}>
              <td>
                {staffUser?.full_name || '-'}
              </td>

              <td>
                <b>{staff.staff_code}</b>
              </td>

              <td>
                {staff.staff_role === 'growth_officer'
                  ? 'Growth Officer'
                  : staff.staff_role === 'manager'
                  ? 'Manager'
                  : staff.staff_role}
              </td>

              <td>
                {staff.employment_status}
              </td>

              <td>
                {Number(
                  staff.commission_rate || 0
                ).toLocaleString()}%
              </td>

              <td>
                {staff.attribution_days} days
              </td>

              <td>
                {staff.hire_date
                  ? new Date(
                      `${staff.hire_date}T00:00:00`
                    ).toLocaleDateString('en-NG')
                  : '-'}
              </td>
             
<td>
  <button
    type="button"
    className="smallbtn"
  
onClick={() => {
  setStaffPayoutTarget(staff);
  setStaffPayoutAmount('');
  setStaffPayoutReference('');
  setStaffPayoutError('');
  setStaffPayoutOpen(true);
  loadAdminStaffWallets();
}}

  >
    Pay Staff
  </button>
</td>
 
            </tr>
          );
        })}
      </tbody>
    </table>
  </div> 
)}
<div
  className="admin-section-header"
  style={{ marginTop: '30px' }}
>
  <div>
    <h3>Pending Staff Sales</h3>
    <p>
      Sales submitted by staff awaiting admin verification.
    </p>
    <div
  className="admin-section-header"
  style={{ marginTop: '30px' }}
>
  <div>
    <h3>Staff Commissions</h3>
    <p>
      Review staff commissions generated from
      verified sales.
    </p>
  </div>
</div>

{staffCommissions.length === 0 ? (
  <div className="form-card">
    <p>No staff commissions yet.</p>
  </div>
) : (
  <div className="admin-table-wrap">
    <table className="admin-table">
      <thead>
        <tr>
          <th>Staff</th>
          <th>Gross Profit</th>
          <th>Rate</th>
          <th>Commission</th>
          <th>Status</th>
          <th>Created</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {staffCommissions.map(
          commission => {
            const staffRecord =
              staffProfiles.find(
                staff =>
                  staff.id ===
                  commission.staff_id
              );

            return (
              <tr key={commission.id}>
                <td>
                  {staffRecord?.staff_code ||
                    '-'}
                </td>

                <td>
                  ₦{Number(
                    commission.gross_profit ||
                      0
                  ).toLocaleString()}
                </td>

                <td>
                  {Number(
                    commission.commission_rate ||
                      0
                  )}%
                </td>

                <td>
                  <strong>
                    ₦{Number(
                      commission.commission_amount ||
                        0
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
                      ).toLocaleString(
                        'en-NG'
                      )
                    : '-'}
                </td>
              <td>
  {commission.status === 'pending' ? (
    <button
      type="button"
      className="smallbtn"
      onClick={() =>
        approveStaffCommission(
          commission.id
        )
      }
    >
      Approve
    </button>
 
  ) : commission.status === 'approved' ? (
    commission.already_credited ? (
      <span
        style={{
          color: '#15803d',
          fontWeight: 600
        }}
      >
        ✓ Credited to Wallet
      </span>
    ) : (
      <div
        style={{
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap'
        }}
      >
        <button
          type="button"
          className="smallbtn"
          onClick={() =>
            creditStaffCommissionWallet(commission.id)
          }
        >
          Credit Wallet
        </button>

        <button
          type="button"
          className="smallbtn"
          onClick={() => {
            setStaffCommissionToPay(commission);
            setStaffCommissionPaymentReference('');
            setStaffCommissionPayNotice('');
            setStaffCommissionPayOpen(true);
          }}
        >
          Mark Paid
        </button>
      </div>
    )
  ) : commission.status === 'paid' ? (
    <span>Paid</span>
  ) : (
    '-'
  )}
</td>

              </tr>
            );
          }
        )}
      </tbody>
    </table>
  </div>
)}

  </div>
</div>

{staffSales.filter(
  sale => sale.status === 'pending'
).length === 0 ? (
  <div className="form-card">
    <p>No pending staff sales.</p>
  </div>
) : (
  <div className="admin-table-wrap">
    <table className="admin-table">
      <thead>
        <tr>
          <th>Staff</th>
          <th>Service</th>
          <th>Reference</th>
          <th>Sale Amount</th>
          <th>Status</th>
          <th>Submitted</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {staffSales
          .filter(
            sale => sale.status === 'pending'
          )
          .map(sale => {
            const staffRecord =
              staffProfiles.find(
                staff =>
                  staff.id === sale.staff_id
              );

            return (
              <tr key={sale.id}>
                <td>
                  {staffRecord?.staff_code || '-'}
                </td>

                <td>
                  {sale.service_type
                    ?.replaceAll('_', ' ') ||
                    '-'}
                </td>

                <td>
                  <b>{sale.reference}</b>
                </td>

                <td>
                  ₦{Number(
                    sale.sale_amount || 0
                  ).toLocaleString()}
                </td>

                <td>
                  {sale.status}
                </td>

                <td>
                  {sale.created_at
                    ? new Date(
                        sale.created_at
                      ).toLocaleString(
                        'en-NG'
                      )
                    : '-'}
                </td>
                <td>
  <button
    type="button"
    className="smallbtn"
    onClick={() => {
      setStaffSaleToVerify(sale);

      setStaffSaleVerifyForm({
        saleAmount:
          sale.sale_amount != null
            ? String(sale.sale_amount)
            : '',
        serviceCost: ''
      });

      setStaffSaleVerifyNotice('');
      setStaffSaleVerifyOpen(true);
    }}
  >
    Verify
  </button>
</td>
              </tr>
            );
          })}
      </tbody>
    </table>
  </div>
)}

{staffSaleVerifyOpen && staffSaleToVerify && (
  <div
    role="presentation"
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 12000,
      background: 'rgba(0, 0, 0, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}
    onClick={() => {
      if (!staffSaleVerifyLoading) {
        setStaffSaleVerifyOpen(false);
        setStaffSaleToVerify(null);
        setStaffSaleVerifyNotice('');
      }
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      className="form-card"
      style={{
        width: '100%',
        maxWidth: '520px',
        maxHeight: '90vh',
        overflowY: 'auto',
        margin: 0
      }}
      onClick={event =>
        event.stopPropagation()
      }
    >
      <h3>Verify Staff Sale</h3>

      <p className="muted">
        Service:{' '}
        <strong>
          {staffSaleToVerify.service_type
            ?.replaceAll('_', ' ')}
        </strong>
      </p>

      <p className="muted">
        Reference:{' '}
        <strong>
          {staffSaleToVerify.reference}
        </strong>
      </p>

      <label>
        Actual Sale Amount (₦)
      </label>

      <input
        type="number"
        min="0"
        step="0.01"
        value={
          staffSaleVerifyForm.saleAmount
        }
        onChange={event =>
          setStaffSaleVerifyForm(current => ({
            ...current,
            saleAmount: event.target.value
          }))
        }
        placeholder="Amount customer paid"
      />

      <label>
        Actual Service Cost (₦)
      </label>

      <input
        type="number"
        min="0"
        step="0.01"
        value={
          staffSaleVerifyForm.serviceCost
        }
        onChange={event =>
          setStaffSaleVerifyForm(current => ({
            ...current,
            serviceCost: event.target.value
          }))
        }
        placeholder="Actual cost to ASARTUN"
      />

      {staffSaleVerifyForm.saleAmount !== '' &&
        staffSaleVerifyForm.serviceCost !== '' && (
          <p style={{ marginTop: '15px' }}>
            Gross Profit:{' '}
            <strong>
              ₦{Math.max(
                0,
                Number(
                  staffSaleVerifyForm.saleAmount
                ) -
                  Number(
                    staffSaleVerifyForm.serviceCost
                  )
              ).toLocaleString()}
            </strong>
          </p>
        )}

      {staffSaleVerifyNotice && (
        <div
          className="notice"
          style={{ marginTop: '15px' }}
        >
          {staffSaleVerifyNotice}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '10px',
          marginTop: '20px'
        }}
      >
        <button
          type="button"
          className="smallbtn"
          disabled={staffSaleVerifyLoading}
          onClick={() => {
            setStaffSaleVerifyOpen(false);
            setStaffSaleToVerify(null);
            setStaffSaleVerifyNotice('');
          }}
        >
          Cancel
        </button>

       <button
  type="button"
  className="smallbtn"
  disabled={staffSaleVerifyLoading}
  onClick={verifyStaffSale}
>
  {staffSaleVerifyLoading
    ? 'Verifying...'
    : 'Confirm Verification'}
</button>

{staffSaleVerifyLoading && (
  <AsartunLoader message="Verifying staff sale..." />
)}
      </div>
    </div>
  </div>
)}
{staffAttributionUser && (
  <div
    role="presentation"
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 12000,
      background: 'rgba(0, 0, 0, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}
    onClick={() => {
      if (!staffAttributionLoading) {
        setStaffAttributionUser(null);
        setStaffAttributionStaffId('');
        setStaffAttributionLeadId('');
        setStaffAttributionNotice('');
      }
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      className="form-card"
      style={{
        width: '100%',
        maxWidth: '520px',
        maxHeight: '90vh',
        overflowY: 'auto',
        margin: 0
      }}
      onClick={event =>
        event.stopPropagation()
      }
    >
      <h3>Attribute Customer to Staff</h3>

      <p className="muted">
        Customer:{' '}
        <strong>
          {staffAttributionUser.full_name ||
            'Customer'}
        </strong>
      </p>

      <label>
        Staff Member
      </label>

      <select
        value={staffAttributionStaffId}
        onChange={event =>
          setStaffAttributionStaffId(
            event.target.value
          )
        }
      >
        <option value="">
          Select staff
        </option>

        {staffProfiles
          .filter(
            staff =>
              staff.employment_status === 'active'
          )
          .map(staff => {
            const staffUser = profiles.find(
              profile =>
                profile.id === staff.user_id
            );

            return (
              <option
                key={staff.id}
                value={staff.id}
              >
                {staff.staff_code}
                {' — '}
                {staffUser?.full_name ||
                  'Staff'}
              </option>
            );
          })}
            </select>

      <label style={{ marginTop: '15px' }}>
        Related Lead (Optional)
      </label>

      <select
        value={staffAttributionLeadId}
        onChange={event =>
          setStaffAttributionLeadId(
            event.target.value
          )
        }
        disabled={!staffAttributionStaffId}
      >
        <option value="">
          No related lead
        </option>

        {staffLeads
          .filter(
            lead =>
              lead.staff_id ===
                staffAttributionStaffId &&
              lead.status !== 'lost'
          )
          .map(lead => (
            <option
              key={lead.id}
              value={lead.id}
            >
              {lead.customer_name}
              {' — '}
              {lead.service_interest
                ?.replaceAll('_', ' ') ||
                'Lead'}
            </option>
          ))}
      </select>

      {staffAttributionNotice && (
        <div
          className="notice"
          style={{ marginTop: '15px' }}
        >
          {staffAttributionNotice}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '10px',
          marginTop: '20px'
        }}
      >
        <button
          type="button"
          className="smallbtn"
          disabled={staffAttributionLoading}
          onClick={() => {
            setStaffAttributionUser(null);
            setStaffAttributionStaffId('');
            setStaffAttributionLeadId('');
            setStaffAttributionNotice('');
          }}
        >
          Cancel
        </button>

       <button
  type="button"
  className="smallbtn"
  disabled={
    staffAttributionLoading ||
    !staffAttributionStaffId
  }
  onClick={createStaffAttribution}
>
  {staffAttributionLoading
    ? 'Creating...'
    : 'Create Attribution'}
</button>
      </div>
    </div>
  </div>
)}
    {staffCommissionPayOpen &&
  staffCommissionToPay && (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 12000,
        background: 'rgba(0, 0, 0, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={() => {
        if (!staffCommissionPayLoading) {
          setStaffCommissionPayOpen(false);
          setStaffCommissionToPay(null);
          setStaffCommissionPayNotice('');
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="form-card"
        style={{
          width: '100%',
          maxWidth: '500px',
          maxHeight: '90vh',
          overflowY: 'auto',
          margin: 0
        }}
        onClick={event =>
          event.stopPropagation()
        }
      >
        <h3>Mark Commission Paid</h3>

        <p>
          Staff:{' '}
          <strong>
            {staffProfiles.find(
              staff =>
                staff.id ===
                staffCommissionToPay.staff_id
            )?.staff_code || '-'}
          </strong>
        </p>

        <p>
          Commission:{' '}
          <strong>
            ₦{Number(
              staffCommissionToPay
                .commission_amount || 0
            ).toLocaleString()}
          </strong>
        </p>

        <label>
          Payment Reference
        </label>

        <input
          type="text"
          value={
            staffCommissionPaymentReference
          }
          onChange={event =>
            setStaffCommissionPaymentReference(
              event.target.value
            )
          }
          placeholder="e.g. TRANSFER-20261007-001"
        />

        {staffCommissionPayNotice && (
          <div
            className="notice"
            style={{ marginTop: '15px' }}
          >
            {staffCommissionPayNotice}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '20px'
          }}
        >
          <button
            type="button"
            className="smallbtn"
            disabled={
              staffCommissionPayLoading
            }
            onClick={() => {
              setStaffCommissionPayOpen(false);
              setStaffCommissionToPay(null);
              setStaffCommissionPayNotice('');
            }}
          >
            Cancel
          </button>
        <button
  type="button"
  className="smallbtn"
  disabled={staffCommissionPayLoading}
  onClick={payStaffCommission}
>
  {staffCommissionPayLoading
    ? 'Please wait...'
    : 'Confirm Payment'}
</button>
       
        </div>
      </div>
    </div>
  )}

  </div>
</div>
)}

{adminSection === 'bonus-settings' && (
  <BonusDiscountSettings />
)}    
 {adminSection === 'airtime-cash' && (
  <>
    <AirtimeCashSettings />
    <AirtimeCashReconciliation />
  </>
)}

{adminSection === 'users-wallets' && (
  <AdminUsersWallets
    onChangeStatus={changeUserAccountStatus}
  />
)}

{adminSection === 'customer-activity' && (
  <CustomerActivityMonitor />
)}
{adminSection === 'performance' && (
  <ProviderNetworkPerformance />
)}
      {adminSection === 'overview' && (
        <>
      {/* ======================================
          ADMIN STATS
      ====================================== */}
     <div className="admin-section">
  <div className="admin-section-header">
  <div>
    <h3>Daily Activity</h3>
    <p>
      ASARTUN business activity by selected period.
    </p>
  </div>

  <div
    style={{
      display: 'flex',
      gap: '8px',
      flexWrap: 'wrap'
    }}
  >
    {[
      ['today', 'Today'],
      ['yesterday', 'Yesterday'],
      ['week', 'This Week'],
      ['month', 'This Month'],
      ['all', 'All']
    ].map(([key, label]) => (
      <button
        key={key}
        type="button"
        className="smallbtn"
        onClick={() =>
          setActivityRange(key)
        }
        disabled={
          activityRange === key
        }
      >
        {label}
      </button>
    ))}
  </div>
</div>
  <div className="stats admin-stats">
    <Stat
      title="Data Purchases"
      value={rangeDataPurchases.length.toLocaleString()}
    />
    <Stat
  title="Airtime Purchases"
  value={rangeAirtimePurchases.length.toLocaleString()}
/>

    <Stat
      title="NIN"
      value={rangeNinRequests.length.toLocaleString()}
    />

    <Stat
      title="BVN"
      value={rangeBvnRequests.length.toLocaleString()}
    />

    <Stat
      title="Manual Services"
      value={rangeManualServices.length.toLocaleString()}
    />

    <Stat
      title="Successful"
      value={rangeSuccessfulCount.toLocaleString()}
    />

   <Stat
  title="Sales"
  value={money(rangeSales)}
/>

<Stat
  title="Profit"
  value={money(rangeProfit)}
/>
  </div>
</div>
      <div className="stats admin-stats">
        <Stat
          title="Total Users"
          value={totalUsers.toLocaleString()}
        />

        <Stat
          title="Active Users"
          value={activeUsers.toLocaleString()}
        />

        <Stat
          title="Wallet Balances"
          value={money(
            totalWalletBalance
          )}
        />

        <Stat
          title="Orders"
          value={totalOrders.toLocaleString()}
        />

        <Stat
          title="Successful Orders"
          value={totalSuccessful.toLocaleString()}
        />

        <Stat
          title="Wallet Funding"
          value={money(totalFunding)}
        />

        <Stat
          title="Total Sales"
          value={money(totalSales)}
        />

        <Stat
          title="Total Cost"
          value={money(totalCost)}
        />

        <Stat
          title="Total Profit"
          value={money(totalProfit)}
        />
      </div>

      {/* ======================================
          RECENT ACTIVITY
      ====================================== */}

      <div className="admin-section">
        <div className="admin-section-header">
          <div>
            <h3>Recent Activity</h3>
            <p>Latest orders and wallet transactions across ASARTUN.</p>
          </div>
        </div>

        {combinedActivity.length === 0 ? (
          <div className="form-card">
            <p>No activity yet.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Type</th>
                  <th>Network</th>
                  <th>Phone</th>
                  <th>Amount</th>
                  <th>Cost</th>
                  <th>Profit</th>
                  <th>Status</th>
                  <th>Reference</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {combinedActivity.map(
                  transaction => (
                    <tr
                      key={
                        transaction.id
                      }
                    >
                      <td>
                        {transaction.source}
                      </td>

                      <td>
                        {transaction.type}
                      </td>

                      <td>
                        {transaction.network}
                      </td>

                      <td>
                        {transaction.phone}
                      </td>

                      <td>
                        {money(
                          transaction.amount
                        )}
                      </td>

                      <td>
                        {money(
                          transaction.cost_price
                        )}
                      </td>

                      <td>
                        {money(
                          transaction.profit
                        )}
                      </td>

                      <td>
                        <span
                          className={`transaction-status status-${transaction.status?.toLowerCase()}`}
                        >
                          {
                            transaction.status
                          }
                        </span>
                      </td>

                      <td>
                        {
                          transaction.reference
                        }
                      </td>

                      <td>
                        {dateTime(
                          transaction.created_at
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

     {/* ======================================
    RECENT USERS
====================================== */}

<div className="admin-section">
  <div className="admin-section-header">
    <div>
      <h3>Recent Users</h3>

      <p>
        Latest customer accounts.
      </p>
    </div>
  </div>

  {profiles.length === 0 ? (
    <div className="form-card">
      <p>No users found.</p>
    </div>
  ) : (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Status</th>
            <th>Wallet</th>
            <th>Joined</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {profiles
            .slice(0, 20)
            .map(item => {
              const wallet =
                wallets.find(
                  walletItem =>
                    walletItem.user_id ===
                    item.id
                );

              const accountStatus =
                item.account_status ||
                'active';

              return (
                <tr key={item.id}>
                  <td>
                    {item.full_name}
                  </td>

                  <td>
                    {item.phone || '-'}
                  </td>

                  <td>
                    {item.role}
                  </td>

                  <td>
                    <strong>
                      {accountStatus}
                    </strong>

                    {item.account_status_reason && (
                      <div
                        className="muted"
                        style={{
                          marginTop: '4px'
                        }}
                      >
                        {
                          item.account_status_reason
                        }
                      </div>
                    )}
                  </td>

                  <td>
                    {money(
                      wallet?.balance || 0
                    )}
                  </td>

                  <td>
                    {dateTime(
                      item.created_at
                    )}
                  </td>

             <td>
  {item.is_super_admin ? (
    <span className="muted">
      Super Admin Protected
    </span>
  ) : (
    <div
      style={{
        display: 'flex',
        gap: '6px',
        flexWrap: 'wrap'
      }}
    >
      <button
        type="button"
        className="smallbtn"
        disabled={
          accountStatus === 'active'
        }
        onClick={() =>
          changeUserAccountStatus(
            item,
            'active'
          )
        }
      >
        Activate
      </button>

      <button
        type="button"
        className="smallbtn"
        disabled={
          accountStatus === 'deactivated'
        }
        onClick={() =>
          changeUserAccountStatus(
            item,
            'deactivated'
          )
        }
      >
        Deactivate
      </button>

      <button
        type="button"
        className="smallbtn"
        disabled={
          accountStatus === 'blocked'
        }
        onClick={() =>
          changeUserAccountStatus(
            item,
            'blocked'
          )
        }
      >
        Block
      </button>
          </div>
  )}
</td>
</tr>
);
})}
</tbody>
</table>
</div>
)}
</div>

</>
)}

{/* ======================================
    MANUAL FUNDING
====================================== */}

      
      {adminSection === 'funding' && (
      <div className="admin-section">

        <div className="admin-section-header">
          <div>
            <h3>Direct Wallet Adjustment</h3>
            <p>
              Find a customer by email, then credit or debit
              the wallet with a recorded reason.
            </p>
          </div>
        </div>

        <div className="form-card" style={{ marginBottom: '20px' }}>
          <div className="form-grid">
            <div>
              <label>Customer Email</label>
              <input
                type="email"
                placeholder="customer@example.com"
                value={walletAdjustEmail}
                onChange={e => {
                  setWalletAdjustEmail(e.target.value);
                  setWalletAdjustCustomer(null);
                }}
              />
            </div>

            <div style={{ alignSelf: 'end' }}>
              <button
                type="button"
                className="smallbtn"
                onClick={findWalletCustomer}
                disabled={walletAdjustLoading}
              >
                {walletAdjustLoading ? 'Please wait...' : 'Find Customer'}
              </button>
             
            </div>
          </div>

          {walletAdjustCustomer && (
            <>
              <div
                className="form-card"
                style={{ marginTop: '15px', marginBottom: '15px' }}
              >
                <strong>{walletAdjustCustomer.full_name}</strong>
                <p>Email: {walletAdjustCustomer.email}</p>
                <p>Phone: {walletAdjustCustomer.phone || '-'}</p>
                <p>Status: {walletAdjustCustomer.status || '-'}</p>
                <p>
                  Current Balance: {money(walletAdjustCustomer.balance)}
                </p>
              </div>

              <div className="form-grid">
                <div>
                  <label>Action</label>
                  <select
                    value={walletAdjustMode}
                    onChange={e =>
                      setWalletAdjustMode(e.target.value)
                    }
                  >
                    <option value="credit">Credit Wallet</option>
                    <option value="debit">Debit Wallet</option>
                  </select>
                </div>

                <div>
                  <label>Amount</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={walletAdjustAmount}
                    onChange={e =>
                      setWalletAdjustAmount(e.target.value)
                    }
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label>Reason</label>
                  <input
                    type="text"
                    value={walletAdjustReason}
                    onChange={e =>
                      setWalletAdjustReason(e.target.value)
                    }
                    placeholder="Example: Direct bank transfer"
                  />
                </div>

                <div>
                  <label>External Reference (Optional)</label>
                  <input
                    type="text"
                    value={walletAdjustExternalRef}
                    onChange={e =>
                      setWalletAdjustExternalRef(e.target.value)
                    }
                    placeholder="Bank transfer/reference"
                  />
                </div>
              </div>

             <button
  type="button"
  className="smallbtn"
  style={{ marginTop: '15px' }}
  onClick={submitWalletAdjustment}
  disabled={walletAdjustLoading}
>
  {walletAdjustLoading
    ? 'Please wait...'
    : walletAdjustMode === 'debit'
      ? 'Debit Wallet'
      : 'Credit Wallet'}
</button>
            </>
          )}
        </div>

        <div className="admin-section-header">
          <div>
            <h3>Wallet Adjustment History</h3>
            <p>
              Admin direct credits/debits and available credit reversals.
            </p>
            
          </div>
        </div>

        {walletAdjustHistory.length === 0 ? (
          <div className="form-card" style={{ marginBottom: '20px' }}>
            <p>No direct wallet adjustments yet.</p>
          </div>
        ) : (
          <div
            className="admin-table-wrap"
            style={{ marginBottom: '24px' }}
          >
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Reason</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {walletAdjustHistory.map(item => {
                  const customer = profiles.find(
                    profile => profile.id === item.user_id
                  );

                  const canReverse =
                    item.adjustment_type === 'credit' &&
                    !item.reversed_at &&
                    item.status === 'success';

                  return (
                    <tr key={item.id}>
                      <td>
                        {customer?.full_name || item.user_id}
                      </td>
                      <td>
                        {item.adjustment_type || 'credit'}
                      </td>
                      <td>{money(item.amount)}</td>
                      <td>{item.reason}</td>
                      <td>{item.reference}</td>
                      <td>{dateTime(item.created_at)}</td>
                      <td>
                        {canReverse ? (
                          <button
                            type="button"
                            className="smallbtn"
                            onClick={() => reverseAdminCredit(item)}
                            disabled={walletAdjustLoading}
                          >
                            Reverse
                          </button>
                        ) : item.reversed_at ? (
                          <span>Reversed</span>
                        ) : (
                          <span>-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-section-header">
          <div>
            <h3>
              Manual Funding Requests
            </h3>

            <p>
              Verify bank transfers before
              approving wallet funding.
            </p>
          </div>
        </div>

        {manualFunding.length === 0 ? (
          <div className="form-card">
            <p>
              No manual funding requests
              found.
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>
                    Transfer Reference
                  </th>
                  <th>Note</th>
                  <th>Status</th>
                  <th>
                    ASARTUN Reference
                  </th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {manualFunding.map(item => {
                  const customer =
                    profiles.find(
                      profile =>
                        profile.id ===
                        item.user_id
                    );

                  const isPending =
                    item.status?.toLowerCase() ===
                    'pending';

                  return (
                    <tr key={item.id}>
                      <td>
                        {customer?.full_name ||
                          item.user_id}
                      </td>

                      <td>
                        {money(
                          item.amount
                        )}
                      </td>

                      <td>
                        {
                          item.transfer_reference ||
                          '-'
                        }
                      </td>

                      <td>
                        {
                          item.transfer_note ||
                          '-'
                        }
                      </td>

                      <td>
                        <span
                          className={`transaction-status status-${item.status?.toLowerCase()}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>
                        {item.reference}
                      </td>

                      <td>
                        {dateTime(
                          item.created_at
                        )}
                      </td>

                      <td>
                        {isPending ? (
                          <button
                            type="button"
                            className="smallbtn"
                            onClick={() =>
                              approveManualFunding(
                                item.id
                              )
                            }
                            disabled={
                              fundingActionId ===
                              item.id
                            }
                          >
                            {fundingActionId ===
                            item.id
                              ? 'Approving...'
                              : 'Approve'}
                          </button>
                        ) : (
                          <span>
                            {item.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      )}

      {/* ======================================
          SERVICE MANAGEMENT
      ====================================== */}

      {adminSection === 'services' && (
      <div className="admin-section">
        <div className="admin-section-header">
          <div>
            <h3>
              Service Management
            </h3>

            <p>
              Manage ASARTUN manual services,
              prices and availability.
            </p>
          </div>
          <button
            type="button"
            className="smallbtn"
            onClick={() => setShowAddService(current => !current)}
          >
            {showAddService ? 'Close' : 'Add New Service'}
          </button>
        </div>
        {showAddService && (
  <div
    className="form-card"
    style={{
      marginBottom: '20px'
    }}
  >
    <h3>Add New Service</h3>

    <div className="form-grid">
      <div>
        <label>
          Service Category
        </label>

        <select
          value={
            newServiceProduct.service_id
          }
          onChange={e =>
            updateNewServiceProduct(
              'service_id',
              e.target.value
            )
          }
        >
          <option value="">
            Select category
          </option>

          {services.map(service => (
            <option
              key={service.id}
              value={service.id}
            >
              {service.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label>
          Service Name
        </label>

        <input
          type="text"
          placeholder="Example: CAC Status Report"
          value={
            newServiceProduct.name
          }
          onChange={e =>
            updateNewServiceProduct(
              'name',
              e.target.value
            )
          }
        />
      </div>

      <div>
        <label>
          Service Code
        </label>

        <input
          type="text"
          placeholder="cac_status_report"
          value={
            newServiceProduct.code
          }
          onChange={e =>
            updateNewServiceProduct(
              'code',
              e.target.value
            )
          }
        />
      </div>

      <div>
        <label>
          Cost Price
        </label>

        <input
          type="number"
          min="0"
          step="0.01"
          value={
            newServiceProduct.cost_price
          }
          onChange={e =>
            updateNewServiceProduct(
              'cost_price',
              e.target.value
            )
          }
        />
      </div>

      <div>
        <label>
          Selling Price
        </label>

        <input
          type="number"
          min="0"
          step="0.01"
          value={
            newServiceProduct.selling_price
          }
          onChange={e =>
            updateNewServiceProduct(
              'selling_price',
              e.target.value
            )
          }
        />
      </div>

      <div>
        <label>
          Active Immediately
        </label>

        <select
          value={
            newServiceProduct.active
              ? 'yes'
              : 'no'
          }
          onChange={e =>
            updateNewServiceProduct(
              'active',
              e.target.value === 'yes'
            )
          }
        >
          <option value="no">
            No
          </option>

          <option value="yes">
            Yes
          </option>
        </select>
      </div>
    </div>

    <h4
      style={{
        marginTop: '20px'
      }}
    >
      Customer Form Fields
    </h4>

    {newServiceFields.map(
      (field, index) => (
        <div
          key={index}
          className="form-card"
          style={{
            marginTop: '12px'
          }}
        >
          <div className="form-grid">
            <div>
              <label>
                Field Name
              </label>

              <input
                type="text"
                placeholder="phone"
                value={field.name}
                onChange={e =>
                  updateNewServiceField(
                    index,
                    'name',
                    e.target.value
                  )
                }
              />
            </div>

            <div>
              <label>
                Field Label
              </label>

              <input
                type="text"
                placeholder="Phone Number"
                value={field.label}
                onChange={e =>
                  updateNewServiceField(
                    index,
                    'label',
                    e.target.value
                  )
                }
              />
            </div>

            <div>
              <label>
                Field Type
              </label>

              <select
                value={field.type}
                onChange={e =>
                  updateNewServiceField(
                    index,
                    'type',
                    e.target.value
                  )
                }
              >
                <option value="text">
                  Text
                </option>

                <option value="tel">
                  Phone
                </option>

                <option value="email">
                  Email
                </option>

                <option value="number">
                  Number
                </option>

                <option value="textarea">
                  Long Text
                </option>

                <option value="select">
                  Dropdown
                </option>
                <option value="file">
  File / Document
</option>
              </select>
            </div>

            <div>
              <label>
                Required
              </label>

              <select
                value={
                  field.required
                    ? 'yes'
                    : 'no'
                }
                onChange={e =>
                  updateNewServiceField(
                    index,
                    'required',
                    e.target.value ===
                      'yes'
                  )
                }
              >
                <option value="yes">
                  Yes
                </option>

                <option value="no">
                  No
                </option>
              </select>
            </div>

            {field.type ===
              'select' && (
              <div>
                <label>
                  Options
                </label>

                <input
                  type="text"
                  placeholder="Yes, No, Other"
                  value={
                    field.options
                  }
                  onChange={e =>
                    updateNewServiceField(
                      index,
                      'options',
                      e.target.value
                    )
                  }
                />
              </div>
            )}
          </div>

          {newServiceFields.length >
            1 && (
            <button
              type="button"
              className="smallbtn"
              style={{
                marginTop: '10px'
              }}
              onClick={() =>
                removeNewServiceField(
                  index
                )
              }
            >
              Remove Field
            </button>
          )}
        </div>
      )
    )}

    <div
      style={{
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        marginTop: '15px'
      }}
    >
      <button
        type="button"
        className="smallbtn"
        onClick={
          addNewServiceField
        }
      >
        Add Field
      </button>

      <button
        type="button"
        className="smallbtn"
        onClick={
          createServiceProduct
        }
        disabled={creatingService}
      >
        {creatingService
          ? 'Creating...'
          : 'Create Service'}
      </button>
    </div>
  </div>
)}

        {services.length === 0 ? (
          <div className="form-card">
            <p>No services found.</p>
          </div>
        ) : (
          services.map(service => {
            const products =
              serviceProducts.filter(
                item =>
                  item.service_id ===
                  service.id
              );

            return (
              <div
                className="form-card"
                key={service.id}
                style={{
                  marginBottom: '20px'
                }}
              >
                <h3>
                  {service.name}
                </h3>

                <p>
                  {
                    service.description ||
                    ''
                  }
                </p>

                {products.length === 0 ? (
                  <p>
                    No products under this
                    service.
                  </p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Service</th>
                          <th>Cost Price</th>
                          <th>
                            Selling Price
                          </th>
                          <th>Status</th>
                          <th>Fields</th>
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {products.map(
                          product => (
                            <tr
                              key={
                                product.id
                              }
                            >
                              <td>
                                <strong>
                                  {
                                    product.name
                                  }
                                </strong>

                                <div>
                                  <small>
                                    {
                                      product.code
                                    }
                                  </small>
                                </div>
                              </td>

                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={
                                    product.cost_price ??
                                    0
                                  }
                                  onChange={e =>
                                    updateServiceProductLocal(
                                      product.id,
                                      'cost_price',
                                      e.target
                                        .value
                                    )
                                  }
                                  style={{
                                    width:
                                      '120px'
                                  }}
                                />
                                {IDENTITY_COST_CODES.includes(product.code) && (
                                  <div>
                                    <small>
                                      Also applied to every identity provider's cost.
                                    </small>
                                  </div>
                                )}
                              </td>

                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={
                                    product.selling_price ??
                                    0
                                  }
                                  onChange={e =>
                                    updateServiceProductLocal(
                                      product.id,
                                      'selling_price',
                                      e.target
                                        .value
                                    )
                                  }
                                  style={{
                                    width:
                                      '120px'
                                  }}
                                />
                              </td>

                              <td>
                                <span
                                  className={`transaction-status ${
                                    product.active
                                      ? 'status-success'
                                      : 'status-pending'
                                  }`}
                                >
                                  {product.active
                                    ? 'Active'
                                    : 'Inactive'}
                                </span>
                              </td>

                              <td>
                                {product
                                  .metadata
                                  ?.fields
                                  ?.length ||
                                  0}
                              </td>

                              <td>
                                <div
                                  style={{
                                    display:
                                      'flex',
                                    gap: '8px',
                                    flexWrap:
                                      'wrap'
                                  }}
                                >
                                  <button
                                    type="button"
                                    className="smallbtn"
                                    onClick={() =>
                                      saveServiceProduct(
                                        product
                                      )
                                    }
                                    disabled={
                                      serviceSavingId ===
                                      product.id
                                    }
                                  >
                                    {serviceSavingId ===
                                    product.id
                                      ? 'Saving...'
                                      : 'Save'}
                                  </button>

                                  <button
                                    type="button"
                                    className="smallbtn"
                                    onClick={() =>
                                      toggleServiceProduct(
                                        product
                                      )
                                    }
                                    disabled={
                                      serviceSavingId ===
                                      product.id
                                    }
                                  >
                                    {product.active
                                      ? 'Disable'
                                      : 'Activate'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      )}

      {adminSection === 'requests' && (
        <>
  <div className="admin-section">
  <div className="admin-section-header">
    <div>
      <h3>Service Requests</h3>
      <p>
        Review and process customer manual service requests.
      </p>
    </div>
  </div>

  {serviceRequests.length === 0 ? (
    <div className="form-card">
      <p>No service requests found.</p>
    </div>
  ) : (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Service</th>
            <th>Amount</th>
            <th>Details</th>
            <th>Status</th>
            <th>Reference</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
         {serviceRequests.map(item => {
  const customer = profiles.find(
    profile => profile.id === item.user_id
  );

  const product = serviceProducts.find(
    productItem =>
      productItem.id === item.product_id
  );

  const serviceType =
    item.request_payload?.service_type || '';

  const serviceName =
    serviceType === 'cac_business_name'
      ? 'CAC Business Name Registration'
      : serviceType === 'cac_company'
        ? 'CAC Company Registration'
          : product?.name || '-';

  const isCacRequest =
    serviceType === 'cac_business_name' ||
    serviceType === 'cac_company';

  const approvedDocuments =
    Array.isArray(
      item.response_payload?.approved_documents
    )
      ? item.response_payload.approved_documents
      : [];
     const requestDetails =
  item.request_payload?.details ||
  item.request_payload ||
  {};

const customerDocumentGroups = [];

// ==========================================
// TOP-LEVEL CUSTOMER DOCUMENTS
// ==========================================

const topLevelDocuments =
  Object.entries(requestDetails)
    .filter(
      ([key, value]) =>
        key !== 'additional_directors' &&
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        value.path &&
        value.name
    )
    .map(([fieldName, value]) => ({
      fieldName,
      ...value
    }));

if (topLevelDocuments.length > 0) {
  customerDocumentGroups.push({
    title: 'Customer Documents',
    documents: topLevelDocuments
  });
}

// ==========================================
// ADDITIONAL DIRECTORS / SHAREHOLDERS
// ==========================================

const additionalDirectors =
  Array.isArray(
    requestDetails.additional_directors
  )
    ? requestDetails.additional_directors
    : [];

additionalDirectors.forEach(
  (director, index) => {
    const directorDocuments = [
      {
        fieldName: 'nin_slip',
        ...director.nin_slip
      },
      {
        fieldName: 'picture',
        ...director.picture
      },
      {
        fieldName: 'signature',
        ...director.signature
      }
    ].filter(
      document =>
        document.path &&
        document.name
    );

    if (directorDocuments.length > 0) {
      customerDocumentGroups.push({
        title:
          `Director / Shareholder ${
            director.director_number ||
            index + 2
          }`,
        documents: directorDocuments
      });
    }
  }
);
  return (
    <tr key={item.id}>
      <td>
        {customer?.full_name || item.user_id}
      </td>

      <td>
        <strong>{serviceName}</strong>
      </td>

      <td>
        {Number(item.amount || 0) > 0
          ? money(item.amount)
          : '-'}
      </td>

     <td>
 <div
  style={{
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    maxWidth: '420px'
  }}
>
  {Object.entries(requestDetails)
    .filter(
      ([key, value]) =>
        key !== 'additional_directors' &&
        !(
          value &&
          typeof value === 'object' &&
          !Array.isArray(value) &&
          value.path &&
          value.name
        )
    )
    .map(([key, value]) => (
      <div key={key}>
        <strong
          style={{
            display: 'block',
            marginBottom: '2px'
          }}
        >
          {key
            .replaceAll('_', ' ')
            .replace(/\b\w/g, char =>
              char.toUpperCase()
            )}
        </strong>

        <span>
          {String(value ?? '-')}
        </span>
      </div>
    ))}

  {additionalDirectors.length > 0 && (
    <div
      style={{
        marginTop: '10px'
      }}
    >
      <strong>
        Additional Directors /
        Shareholders
      </strong>

      {additionalDirectors.map(
        (director, index) => (
          <div
            key={index}
            style={{
              marginTop: '10px',
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '8px'
            }}
          >
            <strong>
              Director / Shareholder{' '}
              {director.director_number ||
                index + 2}
            </strong>

            {Object.entries(director)
              .filter(
                ([key, value]) =>
                  key !==
                    'director_number' &&
                  !(
                    value &&
                    typeof value ===
                      'object' &&
                    value.path &&
                    value.name
                  )
              )
              .map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    marginTop: '5px'
                  }}
                >
                  <strong>
                    {key
                      .replaceAll('_', ' ')
                      .replace(
                        /\b\w/g,
                        char =>
                          char.toUpperCase()
                      )}
                    :
                  </strong>{' '}
                  {String(value ?? '-')}
                </div>
              ))}
          </div>
        )
      )}
    </div>
  )}
</div>

 {customerDocumentGroups.length > 0 && (
  <div
    style={{
      marginTop: '12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '14px'
    }}
  >
    {customerDocumentGroups.map(
      (group, groupIndex) => (
        <div
          key={`${group.title}-${groupIndex}`}
        >
          <strong>
            {group.title}
          </strong>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              marginTop: '6px'
            }}
          >
            {group.documents.map(
              (document, index) => (
                <button
                  key={`${document.path}-${index}`}
                  type="button"
                  className="smallbtn"
                  onClick={async () => {
                    const {
                      data,
                      error
                    } =
                      await supabase.storage
                        .from(
                          'service-documents'
                        )
                        .createSignedUrl(
                          document.path,
                          300
                        );

                    if (error) {
                      setRequestNotice(
                        error.message
                      );
                      return;
                    }

                    if (data?.signedUrl) {
                      window.open(
                        data.signedUrl,
                        '_blank',
                        'noopener,noreferrer'
                      );
                    }
                  }}
                >
                  📄{' '}
                  {document.name ||
                    document.fieldName}
                </button>
              )
            )}
          </div>
        </div>
      )
    )}
  </div>
)}
</td>

      <td>
        <span
          className={`transaction-status status-${item.status?.toLowerCase()}`}
        >
          {item.status}
        </span>
      </td>

      <td>{item.reference}</td>

      <td>{dateTime(item.created_at)}</td>

      <td>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            minWidth: '190px'
          }}
        >
          {item.status === 'pending' && (
            <button
              type="button"
              className="smallbtn"
              onClick={() =>
                claimServiceRequest(item.id)
              }
              disabled={
                requestActionId === item.id
              }
            >
              {requestActionId === item.id
                ? 'Starting...'
                : 'Start Processing'}
            </button>
          )}
{item.status === 'processing' &&
  (
    item.response_payload?.result_type === 'document' ||
    item.response_payload?.result_type === 'text_document' ||
    isCacRequest
  ) && (
    <>
      <button
        type="button"
        className="smallbtn"
        onClick={() => {
          if (cacDocumentOrderId === item.id) {
            setCacDocumentOrderId(null);

            setCacDocuments([
              {
                 name: '',
    file: null
              }
            ]);
          } else {
            setCacDocumentOrderId(item.id);

            setCacDocuments([
              {
                name: '',
    file: null
              }
            ]);
          }
        }}
      >
        {cacDocumentOrderId === item.id
  ? 'Cancel Upload'
  : 'Upload Result Document'}
      </button>

      {cacDocumentOrderId === item.id && (
        <div
          className="form-card"
          style={{
            padding: '12px',
            margin: 0
          }}
        >
          <h4
            style={{
              marginTop: 0,
              marginBottom: '12px'
            }}
          >
            Result Documents
          </h4>

          {cacDocuments.map(
            (document, documentIndex) => (
              <div
                key={documentIndex}
                style={{
                  paddingBottom: '14px',
                  marginBottom: '14px',
                  borderBottom:
                    documentIndex <
                    cacDocuments.length - 1
                      ? '1px solid rgba(0,0,0,0.12)'
                      : 'none'
                }}
              >
                <label>
                  Document Name
                </label>

                <input
                  type="text"
                  value={document.name}
                  placeholder="Example: Certificate, Slip or Result"
                  onChange={e => {
                    const value = e.target.value;

                    setCacDocuments(current =>
                      current.map(
                        (doc, index) =>
                          index === documentIndex
                            ? {
                                ...doc,
                                name: value
                              }
                            : doc
                      )
                    );
                  }}
                />

                <label
                  style={{
                    display: 'block',
                    marginTop: '10px'
                  }}
                >
                  Select Document
                </label>

                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                  onChange={e => {
                    const file =
                      e.target.files?.[0] ||
                      null;

                    setCacDocuments(current =>
                      current.map(
                        (doc, index) =>
                          index === documentIndex
                            ? {
                                ...doc,
                                file
                              }
                            : doc
                      )
                    );
                  }}
                />

                {document.file && (
                  <p
                    style={{
                      marginTop: '6px',
                      fontSize: '13px'
                    }}
                  >
                    Selected:{' '}
                    {document.file.name}
                  </p>
                )}

                {cacDocuments.length > 1 && (
                  <button
                    type="button"
                    className="smallbtn"
                    style={{
                      marginTop: '8px'
                    }}
                    disabled={
                      cacDocumentUploading
                    }
                    onClick={() => {
                      setCacDocuments(current =>
                        current.filter(
                          (_, index) =>
                            index !==
                            documentIndex
                        )
                      );
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            )
          )}

          <button
            type="button"
            className="smallbtn"
            disabled={cacDocumentUploading}
            onClick={() => {
              setCacDocuments(current => [
                ...current,
                {
                  name: '',
                  file: null
                }
              ]);
            }}
          >
            + Add Another Document
          </button>
          <button
  type="button"
  className="smallbtn"
  style={{
    marginTop: '10px',
    marginLeft: '8px'
  }}
  disabled={cacDocumentUploading}
  onClick={() =>
    uploadApprovedCacDocuments(item)
  }
>
  {cacDocumentUploading
    ? 'Uploading...'
    : `Upload ${
        cacDocuments.length
      } Document${
        cacDocuments.length === 1
          ? ''
          : 's'
      }`}
</button>

         
        </div>
      )}
    </>
  )}

          {approvedDocuments.length > 0 && (
            <div
              style={{
                marginTop: '4px',
                fontSize: '13px'
              }}
            >
              <strong>
                Approved Documents:
              </strong>

              {approvedDocuments.map(
                (document, index) => (
                  <div
                    key={`${document.path}-${index}`}
                    style={{
                      marginTop: '4px'
                    }}
                  >
                    ✓ {document.name}
                  </div>
                )
              )}
            </div>
          )}
         {item.status === 'processing' && (
  <>
    {/* =========================
        MANUAL SERVICE RESULT
       ========================= */}
    <button
      type="button"
      className="smallbtn"
      onClick={() => {
        if (manualResultOrderId === item.id) {
          setManualResultOrderId(null);
          setManualResultType('text');
          setManualResultText('');
        } else {
          setManualResultOrderId(item.id);

          const existingType =
            item.response_payload?.result_type ||
            'text';

          const existingText =
            item.response_payload?.result_text ||
            '';

          setManualResultType(existingType);
          setManualResultText(existingText);
        }
      }}
    >
      {manualResultOrderId === item.id
        ? 'Cancel Result'
        : 'Add Result'}
    </button>

    {manualResultOrderId === item.id && (
      <div
        className="form-card"
        style={{
          padding: '12px',
          margin: 0
        }}
      >
        <h4
          style={{
            marginTop: 0,
            marginBottom: '12px'
          }}
        >
          Service Result
        </h4>

        <label>Result Type</label>

        <select
          value={manualResultType}
          onChange={e =>
            setManualResultType(e.target.value)
          }
        >
          <option value="text">
            Text / Number
          </option>

          <option value="document">
            Document
          </option>

          <option value="text_document">
            Text + Document
          </option>

          <option value="none">
            No Result Required
          </option>
        </select>

        {(manualResultType === 'text' ||
          manualResultType ===
            'text_document') && (
          <>
            <label
              style={{
                display: 'block',
                marginTop: '10px'
              }}
            >
              Result
            </label>

            <textarea
              value={manualResultText}
              placeholder="Enter result, number, code or message"
              onChange={e =>
                setManualResultText(
                  e.target.value
                )
              }
              rows={3}
            />
          </>
        )}

        <button
          type="button"
          className="smallbtn"
          style={{
            marginTop: '10px'
          }}
          disabled={manualResultSaving}
          onClick={() =>
            saveManualServiceResult(item)
          }
        >
          {manualResultSaving
            ? 'Saving...'
            : 'Save Result'}
        </button>

        {(manualResultType === 'document' ||
          manualResultType ===
            'text_document') && (
          <p
            style={{
              marginTop: '10px',
              marginBottom: 0,
              fontSize: '13px'
            }}
          >
            Save the result type first, then
            upload the document.
          </p>
        )}
      </div>
    )}

    {/* =========================
        COMPLETE REQUEST
       ========================= */}
    <button
      type="button"
      className="smallbtn"
      onClick={() =>
        completeServiceRequest(item.id)
      }
      disabled={
        requestActionId === item.id ||
        cacDocumentUploading ||
        (
          isCacRequest &&
          approvedDocuments.length === 0
        )
      }
      title={
        isCacRequest &&
        approvedDocuments.length === 0
          ? 'Upload the approved CAC document first.'
          : ''
      }
    >
      {requestActionId === item.id
        ? 'Completing...'
        : isCacRequest &&
            approvedDocuments.length === 0
          ? 'Upload Document First'
          : 'Complete'}
    </button>
  </>
)}
{(item.status === 'pending' ||
  item.status === 'processing') && (
  <>
    <button
      type="button"
      className="smallbtn"
      onClick={() => {
        if (cancelRequestOrderId === item.id) {
          setCancelRequestOrderId(null);
          setCancelRequestReason('');
          setCancelRequestRefund(true);
        } else {
          setCancelRequestOrderId(item.id);
          setCancelRequestReason('');
          setCancelRequestRefund(true);
        }
      }}
    >
      {cancelRequestOrderId === item.id
        ? 'Close Cancel'
        : 'Cancel Request'}
    </button>

    {cancelRequestOrderId === item.id && (
      <div
        className="form-card"
        style={{
          padding: '12px',
          margin: 0
        }}
      >
        <h4
          style={{
            marginTop: 0,
            marginBottom: '12px'
          }}
        >
          Cancel Request
        </h4>

        <label>Reason</label>

        <select
          value={cancelRequestReason}
          onChange={e =>
            setCancelRequestReason(
              e.target.value
            )
          }
        >
          <option value="">
            Select reason
          </option>

          <option value="Invalid Tracked ID">
            Invalid Tracked ID
          </option>

          <option value="Unable to process request">
            Unable to process request
          </option>

          <option value="Duplicate request">
            Duplicate request
          </option>

          <option value="Service currently unavailable">
            Service currently unavailable
          </option>
        </select>

        <label
          style={{
            display: 'block',
            marginTop: '10px'
          }}
        >
          Or enter another reason
        </label>

        <textarea
          value={cancelRequestReason}
          placeholder="Example: Invalid NIN supplied"
          onChange={e =>
            setCancelRequestReason(
              e.target.value
            )
          }
          rows={2}
        />

        {Number(item.amount || 0) > 0 && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '12px'
            }}
          >
            <input
              type="checkbox"
              checked={cancelRequestRefund}
              onChange={e =>
                setCancelRequestRefund(
                  e.target.checked
                )
              }
            />

            Refund ₦
            {Number(
              item.amount || 0
            ).toLocaleString()} to customer wallet
          </label>
        )}

        <button
          type="button"
          className="smallbtn"
          style={{
            marginTop: '12px'
          }}
          disabled={cancelRequestSaving}
          onClick={() =>
            cancelManualServiceRequest(item)
          }
        >
          {cancelRequestSaving
            ? 'Cancelling...'
            : Number(item.amount || 0) > 0 &&
                cancelRequestRefund
              ? 'Cancel & Refund'
              : 'Cancel Request'}
        </button>
      </div>
    )}
  </>
)}
{(item.status === 'success' ||
  item.status === 'completed') && (
  <span>Completed</span>
)}
         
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
        </>
      )}
     {adminSection === 'product-management' && (
        <AdminProductManagement />
      )}

     {adminSection === 'customer-orders' && (
  <div className="admin-section">
    <div className="admin-section-header">
      <div>
        <h3>Customer Orders</h3>
        <p>
          Manage customer product requests from quotation
          through pickup and completion.
        </p>
      </div>
    </div>

    {customerOrderNotice && (
      <div className="form-card">
        <p>{customerOrderNotice}</p>
      </div>
    )}
    {selectedCustomerOrder && (
  <div
    className="form-card"
    style={{ marginBottom: '16px' }}
  >
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '12px',
        alignItems: 'center'
      }}
    >
      <div>
        <h4 style={{ margin: 0 }}>
         {selectedCustomerOrder.action === 'quote'
  ? 'Quote Order'
  : selectedCustomerOrder.action === 'confirm'
    ? 'Confirm Order'
    : selectedCustomerOrder.action === 'ordered'
      ? 'Supplier & Order Details'
      : selectedCustomerOrder.action === 'payment'
        ? 'Record Payment'
        : 'Cancel Order'}
        </h4>

        <p>
          <strong>
            {selectedCustomerOrder.product_name}
          </strong>
          {' — '}
          {selectedCustomerOrder.customer_name}
        </p>
      </div>

      <button
        type="button"
        className="smallbtn"
        onClick={closeCustomerOrderAction}
      >
        Close
      </button>
    </div>

    {/* QUOTE */}
    {selectedCustomerOrder.action === 'quote' && (
      <>
        <label>Customer Price</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={customerOrderForm.quotedPrice}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              quotedPrice: e.target.value
            }))
          }
        />

        <label>Cost Price</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={customerOrderForm.costPrice}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              costPrice: e.target.value
            }))
          }
        />

        {customerOrderForm.quotedPrice &&
          customerOrderForm.costPrice !== '' && (
            <p>
              Expected Profit:{' '}
              <strong>
                {money(
                  Number(customerOrderForm.quotedPrice) -
                    Number(customerOrderForm.costPrice)
                )}
              </strong>
            </p>
          )}

        <label>Staff Note</label>
        <textarea
          value={customerOrderForm.staffNote}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              staffNote: e.target.value
            }))
          }
        />

        <button
          type="button"
          className="smallbtn"
          disabled={
            customerOrderActionId ===
              selectedCustomerOrder.id ||
            !customerOrderForm.quotedPrice ||
            customerOrderForm.costPrice === ''
          }
          onClick={() =>
            quoteCustomerOrder(
              selectedCustomerOrder.id,
              customerOrderForm.quotedPrice,
              customerOrderForm.costPrice,
              customerOrderForm.staffNote
            )
          }
        >
          {customerOrderActionId ===
          selectedCustomerOrder.id
            ? 'Saving...'
            : 'Save Quotation'}
        </button>
      </>
    )}

    {/* CONFIRM */}
    {selectedCustomerOrder.action === 'confirm' && (
      <>
        <p>
          Quoted Price:{' '}
          <strong>
            {money(
              selectedCustomerOrder.quoted_price
            )}
          </strong>
        </p>

        <p>
          Already Paid:{' '}
          <strong>
            {money(selectedCustomerOrder.deposit_amount)}
          </strong>
        </p>

        <label>Additional Deposit Received (leave empty if none)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={customerOrderForm.depositAmount}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              depositAmount: e.target.value
            }))
          }
        />
        {Number(
  customerOrderForm.depositAmount || 0
) > 0 && (
  <>
    <label>Payment Method</label>

    <select
      value={
        customerOrderForm.paymentMethod
      }
      onChange={e =>
        setCustomerOrderForm(
          current => ({
            ...current,
            paymentMethod:
              e.target.value
          })
        )
      }
    >
      <option value="">
        Select payment method
      </option>

      <option value="cash">
        Cash
      </option>

      <option value="bank_transfer">
        Bank Transfer
      </option>

      <option value="pos">
        POS
      </option>

      <option value="wallet">
        Wallet
      </option>

      <option value="other">
        Other
      </option>
    </select>

    {[
      'bank_transfer',
      'pos'
    ].includes(
      customerOrderForm.paymentMethod
    ) && (
      <>
        <label>
          Payment Reference
        </label>

        <input
          type="text"
          placeholder="Transaction or payment reference"
          value={
            customerOrderForm.paymentReference
          }
          onChange={e =>
            setCustomerOrderForm(
              current => ({
                ...current,
                paymentReference:
                  e.target.value
              })
            )
          }
        />
      </>
    )}
  </>
)}

        <label>Staff Note</label>
        <textarea
          value={customerOrderForm.staffNote}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              staffNote: e.target.value
            }))
          }
        />

        <button
          type="button"
          className="smallbtn"
          disabled={
            customerOrderActionId ===
            selectedCustomerOrder.id
          }
          onClick={() =>
  confirmCustomerOrder(
    selectedCustomerOrder.id,
    customerOrderForm.depositAmount || 0,
    customerOrderForm.paymentMethod,
    customerOrderForm.paymentReference,
    customerOrderForm.staffNote
  )
}
        >
          {customerOrderActionId ===
          selectedCustomerOrder.id
            ? 'Confirming...'
            : 'Confirm Customer Order'}
        </button>
      </>
    )}

    {/* SUPPLIER / ORDER */}
    {selectedCustomerOrder.action === 'ordered' && (
      <>
        <label>Supplier</label>
        <input
          type="text"
          placeholder="Example: Jumia"
          value={customerOrderForm.supplier}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              supplier: e.target.value
            }))
          }
        />

        <label>Supplier Reference</label>
        <input
          type="text"
          value={customerOrderForm.supplierReference}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              supplierReference: e.target.value
            }))
          }
        />

        <label>Tracking Reference</label>
        <input
          type="text"
          value={customerOrderForm.trackingReference}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              trackingReference: e.target.value
            }))
          }
        />

        <label>Expected Arrival</label>
        <input
          type="datetime-local"
          value={customerOrderForm.expectedArrivalAt}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              expectedArrivalAt: e.target.value
            }))
          }
        />

        <label>Staff Note</label>
        <textarea
          value={customerOrderForm.staffNote}
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              staffNote: e.target.value
            }))
          }
        />

        <button
          type="button"
          className="smallbtn"
          disabled={
            customerOrderActionId ===
              selectedCustomerOrder.id ||
            !customerOrderForm.supplier.trim()
          }
          onClick={() =>
            markCustomerOrderOrdered(
              selectedCustomerOrder.id,
              customerOrderForm.supplier,
              customerOrderForm.supplierReference,
              customerOrderForm.trackingReference,
              customerOrderForm.expectedArrivalAt,
              customerOrderForm.staffNote
            )
          }
        >
          {customerOrderActionId ===
          selectedCustomerOrder.id
            ? 'Saving...'
            : 'Confirm Supplier Order'}
        </button>
      </>
    )}
    {selectedCustomerOrder.action === 'payment' && (
  <>
    <p>
      Quoted Price:{' '}
      <strong>
        {money(
          selectedCustomerOrder.quoted_price
        )}
      </strong>
    </p>

    <p>
      Paid:{' '}
      <strong>
        {money(
          selectedCustomerOrder.deposit_amount
        )}
      </strong>
    </p>

    <p>
      Outstanding Balance:{' '}
      <strong>
        {money(
          Math.max(
            Number(
              selectedCustomerOrder.quoted_price ||
                0
            ) -
              Number(
                selectedCustomerOrder.deposit_amount ||
                  0
              ),
            0
          )
        )}
      </strong>
    </p>

    <label>Payment Amount</label>

    <input
      type="number"
      min="0.01"
      step="0.01"
      max={Math.max(
        Number(
          selectedCustomerOrder.quoted_price ||
            0
        ) -
          Number(
            selectedCustomerOrder.deposit_amount ||
              0
          ),
        0
      )}
      value={
        customerOrderForm.depositAmount
      }
      onChange={e =>
        setCustomerOrderForm(current => ({
          ...current,
          depositAmount: e.target.value
        }))
      }
    />

    <label>Payment Method</label>

    <select
      value={
        customerOrderForm.paymentMethod
      }
      onChange={e =>
        setCustomerOrderForm(current => ({
          ...current,
          paymentMethod: e.target.value
        }))
      }
    >
      <option value="">
        Select payment method
      </option>
      <option value="cash">Cash</option>
      <option value="bank_transfer">
        Bank Transfer
      </option>
      <option value="pos">POS</option>
    
      <option value="other">Other</option>
    </select>

    {[
      'bank_transfer',
      'pos'
    ].includes(
      customerOrderForm.paymentMethod
    ) && (
      <>
        <label>
          Payment Reference
        </label>

        <input
          type="text"
          value={
            customerOrderForm.paymentReference
          }
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              paymentReference:
                e.target.value
            }))
          }
        />
      </>
    )}

    <label>Payment Note</label>

    <textarea
      value={customerOrderForm.staffNote}
      onChange={e =>
        setCustomerOrderForm(current => ({
          ...current,
          staffNote: e.target.value
        }))
      }
    />

    <button
      type="button"
      className="smallbtn"
      disabled={
        customerOrderActionId ===
          selectedCustomerOrder.id ||
        !customerOrderForm.depositAmount ||
        !customerOrderForm.paymentMethod
      }
      onClick={() =>
        recordCustomerOrderPayment(
          selectedCustomerOrder.id,
          customerOrderForm.depositAmount,
          customerOrderForm.paymentMethod,
          customerOrderForm.paymentReference,
          customerOrderForm.staffNote
        )
      }
    >
      {customerOrderActionId ===
      selectedCustomerOrder.id
        ? 'Recording...'
        : 'Record Payment'}
    </button>
  </>
)}

    {/* CANCEL */}
    {selectedCustomerOrder.action === 'cancel' && (
      <>
        <p>
          Cancellation does not automatically refund
          any recorded deposit.
        </p>

        <label>Cancellation Reason</label>
        <textarea
          value={
            customerOrderForm.cancellationReason
          }
          onChange={e =>
            setCustomerOrderForm(current => ({
              ...current,
              cancellationReason: e.target.value
            }))
          }
        />
<button
  type="button"
  className="smallbtn"
  disabled={
    customerOrderActionId ===
      selectedCustomerOrder.id ||
    !customerOrderForm.cancellationReason.trim()
  }
  onClick={() => {
    const confirmed = window.confirm(
      `Cancel this order for ${selectedCustomerOrder.customer_name}?\n\n` +
      `Product: ${selectedCustomerOrder.product_name}\n` +
      `Recorded Deposit: ${money(
        selectedCustomerOrder.deposit_amount || 0
      )}\n\n` +
      `This action will cancel the order. Any recorded deposit is NOT automatically refunded.`
    );

    if (!confirmed) {
      return;
    }

    cancelCustomerOrder(
      selectedCustomerOrder.id,
      customerOrderForm.cancellationReason
    );
  }}
>
  {customerOrderActionId ===
  selectedCustomerOrder.id
    ? 'Cancelling...'
    : 'Cancel Order'}
</button>
        
      </>
    )}
  </div>
)}

    {customerOrders.length === 0 ? (
      <div className="form-card">
        <p>No customer orders found.</p>
      </div>
    ) : (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Product</th>
              <th>Price</th>
              <th>Payment</th>
              <th>Supplier / Tracking</th>
              <th>Status</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {customerOrders.map(item => {
              const quotedPrice =
                Number(item.quoted_price || 0);

              const costPrice =
                Number(item.cost_price || 0);

              const deposit =
                Number(item.deposit_amount || 0);

              const balance =
                Math.max(
                  quotedPrice - deposit,
                  0
                );

              const profit =
                quotedPrice > 0
                  ? quotedPrice - costPrice
                  : 0;

              const busy =
                customerOrderActionId === item.id;

              return (
                <tr key={item.id}>
                  <td>
                    <strong>
                      {item.customer_name}
                    </strong>

                    <div>
                      {item.customer_phone}
                    </div>

                    <small>
                      {item.user_id
                        ? 'Registered Customer'
                        : 'Walk-in Customer'}
                    </small>
                  </td>

                  <td>
                    <strong>
                      {item.product_name}
                    </strong>

                    <div>
                      Qty: {item.quantity}
                    </div>

                    {item.product_description && (
                      <small>
                        {item.product_description}
                      </small>
                    )}

                    {item.customer_note && (
                      <div
                        style={{
                          marginTop: '6px'
                        }}
                      >
                        <small>
                          Note: {item.customer_note}
                        </small>
                      </div>
                    )}
                  </td>

                  <td>
                    {item.quoted_price != null ? (
                      <>
                        <div>
                          Customer:{' '}
                          <strong>
                            {money(quotedPrice)}
                          </strong>
                        </div>

                        <div>
                          Cost: {money(costPrice)}
                        </div>

                        <div>
                          Profit:{' '}
                          {money(profit)}
                        </div>
                      </>
                    ) : (
                      '-'
                    )}
                  </td>

                  <td>
                    {item.quoted_price != null ? (
                      <>
                        <div>
                          Deposit:{' '}
                          {money(deposit)}
                        </div>

                        <div>
                          Balance:{' '}
                          <strong>
                            {money(balance)}
                          </strong>
                        </div>
                      </>
                    ) : (
                      '-'
                    )}
                  </td>

                  <td>
                    {item.supplier ? (
                      <>
                        <strong>
                          {item.supplier}
                        </strong>

                        {item.supplier_reference && (
                          <div>
                            Ref:{' '}
                            {item.supplier_reference}
                          </div>
                        )}

                        {item.tracking_reference && (
                          <div>
                            Tracking:{' '}
                            {item.tracking_reference}
                          </div>
                        )}

                        {item.expected_arrival_at && (
                          <div>
                            Expected:{' '}
                            {dateTime(
                              item.expected_arrival_at
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      '-'
                    )}
                  </td>

                  <td>
                    <span
                      className={`transaction-status status-${item.status
                        ?.toLowerCase()
                        .replaceAll('_', '-')}`}
                    >
                      {item.status
                        ?.replaceAll('_', ' ')}
                    </span>
                  </td>

                  <td>
                    {dateTime(item.created_at)}
                  </td>

                  <td>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '7px',
                        minWidth: '180px'
                      }}
                    >
                   {item.status === 'requested' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      openCustomerOrderAction(
        item,
        'quote'
      )
    }
  >
    Quote Order
  </button>
)}

{item.status === 'quoted' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      openCustomerOrderAction(
        item,
        'confirm'
      )
    }
  >
    Confirm Order
  </button>
)}

{item.status === 'confirmed' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      openCustomerOrderAction(
        item,
        'ordered'
      )
    }
  >
    Mark Ordered
  </button>
)}

{item.status === 'ordered' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      advanceCustomerOrder(
        item.id,
        'in_transit'
      )
    }
  >
    {busy
      ? 'Updating...'
      : 'Mark In Transit'}
  </button>
)}

{item.status === 'in_transit' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      advanceCustomerOrder(
        item.id,
        'arrived'
      )
    }
  >
    {busy
      ? 'Updating...'
      : 'Mark Arrived'}
  </button>
)}

{item.status === 'arrived' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      advanceCustomerOrder(
        item.id,
        'ready_for_pickup'
      )
    }
  >
    {busy
      ? 'Updating...'
      : 'Ready for Pickup'}
  </button>
)}
{item.status === 'ready_for_pickup' && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() => {
      const confirmed = window.confirm(
        `Complete this order for ${item.customer_name}?\n\n` +
        `Product: ${item.product_name}\n\n` +
        `Only continue after confirming that the customer has received the product.`
      );

      if (!confirmed) {
        return;
      }

      advanceCustomerOrder(
        item.id,
        'completed',
        'Order completed after customer pickup confirmation'
      );
    }}
  >
    {busy
      ? 'Completing...'
      : 'Complete Order'}
      {[
  'confirmed',
  'ordered',
  'in_transit',
  'arrived',
  'ready_for_pickup'
].includes(item.status) &&
  balance > 0 && (
    <button
      type="button"
      className="smallbtn"
      disabled={busy}
      onClick={() =>
        openCustomerOrderAction(
          item,
          'payment'
        )
      }
    >
      Record Payment
    </button>
  )}
  </button>
  
)}


{item.status === 'completed' && (
  <span>✓ Completed</span>
)}

{item.status === 'cancelled' && (
  <span>Cancelled</span>
)}

{![
  'completed',
  'cancelled'
].includes(item.status) && (
  <button
    type="button"
    className="smallbtn"
    disabled={busy}
    onClick={() =>
      openCustomerOrderAction(
        item,
        'cancel'
      )
    }
  >
    Cancel
  </button>
  
)}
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
)}
      {/* ======================================
          EXISTING ADMIN TOOLS
      ====================================== */}

      {adminSection === 'providers' && (
  <>
    <ProviderWalletBalances />
    <ProviderManagement />
    <IdentityProviderManagement />
  </>
)}
{adminSection === 'payment-gateways' && (
  <>
    <WalletFundingChargesAdminCard />
    <PaymentGatewayManagement />
  </>
)}

{adminSection === 'techhub' && (
  <TechhubAdmin />
)}

      {adminSection === 'data' && (
        <>
          <PriceProposals />
          <DataPlansManagement />
          <BulkDataPriceUpdate />
          
        </>
      )}

      {adminSection === 'airtime' && <AirtimeProductsManagement />}

      {adminSection === 'orders' && (
  <AdminOrdersManagement navigateTo={navigateTo} />
)}

      {adminSection === 'notifications' && (
  <div className="admin-section">
    <div className="admin-section-header">
      <div>
        <h3>Notifications & Updates</h3>
        <p>
          Send announcements and updates to
          ASARTUN users.
        </p>
      </div>
    </div>

    <div
      className="form-card"
      style={{ marginBottom: '20px' }}
    >
      <div className="form-grid">
        <div>
          <label>Title</label>

          <input
            type="text"
            value={notificationTitle}
            onChange={e =>
              setNotificationTitle(
                e.target.value
              )
            }
            placeholder="Example: Service Update"
          />
        </div>

        <div>
          <label>Audience</label>

          <select
            value={notificationAudience}
            onChange={e => {
              setNotificationAudience(
                e.target.value
              );

              if (e.target.value === 'all') {
                setNotificationTargetUser('');
              }
            }}
          >
            <option value="all">
              All Users
            </option>

            <option value="user">
              Specific User
            </option>
          </select>
        </div>

        {notificationAudience === 'user' && (
          <div>
            <label>Customer</label>

            <select
              value={notificationTargetUser}
              onChange={e =>
                setNotificationTargetUser(
                  e.target.value
                )
              }
            >
              <option value="">
                Select customer
              </option>

              {profiles
                .filter(
                  item =>
                    item.status?.toLowerCase() ===
                    'active'
                )
                .map(item => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.full_name}
                    {item.phone
                      ? ` — ${item.phone}`
                      : ''}
                  </option>
                ))}
            </select>
          </div>
        )}

        <div>
          <label>Delivery Channel</label>

          <select
            value={notificationChannel}
            onChange={e =>
              setNotificationChannel(
                e.target.value
              )
            }
          >
            <option value="popup">
              In-App Popup
            </option>

            <option value="email">
              Email
            </option>

            <option value="both">
              Popup + Email
            </option>
          </select>
        </div>
      </div>

      <div style={{ marginTop: '15px' }}>
        <label>Message</label>

        <textarea
          rows={6}
          style={{
            width: '100%',
            minHeight: '130px',
            resize: 'vertical'
          }}
          value={notificationMessage}
          onChange={e =>
            setNotificationMessage(
              e.target.value
            )
          }
          placeholder="Write your update here..."
        />
      </div>

      {notificationNotice && (
        <div
          className="notice"
          style={{ marginTop: '15px' }}
        >
          {notificationNotice}
        </div>
      )}

      <button
        type="button"
        className="smallbtn"
        style={{ marginTop: '15px' }}
        onClick={sendAdminNotification}
        disabled={notificationSending}
      >
        {notificationSending
          ? 'Sending...'
          : 'Send Notification'}
      </button>
    </div>

    <div className="admin-section-header">
      <div>
        <h3>Notification History</h3>
        <p>
          Recently sent ASARTUN notifications.
        </p>
      </div>
    </div>

    {notificationHistory.length === 0 ? (
      <div className="form-card">
        <p>No notifications sent yet.</p>
      </div>
    ) : (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Audience</th>
              <th>Channel</th>
              <th>Recipients</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>

          <tbody>
            {notificationHistory.map(item => {
              const target =
                profiles.find(
                  profile =>
                    profile.id ===
                    item.target_user_id
                );

              return (
                <tr key={item.id}>
                  <td>{item.title}</td>

                  <td>
                    {item.audience_type === 'all'
                      ? 'All Users'
                      : target?.full_name ||
                        'Specific User'}
                  </td>

                  <td>{item.channel}</td>

                  <td>
                    {item.audience_type === 'all'
                      ? 'All active users'
                      : target?.full_name || '-'}
                  </td>

                  <td>{item.status}</td>

                  <td>
                    {dateTime(
                      item.sent_at ||
                      item.created_at
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </div>
)}
  {adminSection === 'admins' &&
  isSuperAdmin && (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Admin Management</h3>

          <p>
            Manage administrator access.
            Super Admin is protected.
          </p>
        </div>
      </div>

      <div
        className="admin-table-wrap"
        style={{ marginBottom: '24px' }}
      >
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>Admin Type</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {profiles
              .filter(
                item =>
                  item.role === 'admin'
              )
              .map(item => (
                <tr key={item.id}>
                  <td>
                    {item.full_name || '-'}
                  </td>

                  <td>
                    {item.phone || '-'}
                  </td>

                  <td>
                    {item.role}
                  </td>

                  <td>
                    {item.account_status}
                  </td>

                  <td>
                    {item.is_super_admin
                      ? 'Super Admin'
                      : 'Admin'}
                  </td>

                  <td>
                    {item.is_super_admin ? (
                      <span className="muted">
                        Protected
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="smallbtn"
                        onClick={() =>
                          changeAdminRole(
                            item,
                            'customer'
                          )
                        }
                      >
                        Remove Admin
                      </button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="admin-section-header">
        <div>
          <h3>Add Existing User as Admin</h3>

          <p>
            Select a customer and promote the
            account to administrator.
          </p>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {profiles
              .filter(
                item =>
                  item.role !== 'admin'
              )
              .map(item => (
                <tr key={item.id}>
                  <td>
                    {item.full_name || '-'}
                  </td>

                  <td>
                    {item.phone || '-'}
                  </td>

                  <td>
                    {item.account_status}
                  </td>

                  <td>
                    <button
                      type="button"
                      className="smallbtn"
                      onClick={() =>
                        changeAdminRole(
                          item,
                          'admin'
                        )
                      }
                    >
                      Make Admin
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div
      className="form-card"
      style={{ marginBottom: '24px' }}
    >
      <h3>Create New Admin Account</h3>

      <p className="muted">
        Create an administrator account directly.
        New admins are not Super Admins.
      </p>

      <div className="form-grid">
        <div>
          <label>Full Name</label>
          <input
            type="text"
            value={newAdminName}
            onChange={e =>
              setNewAdminName(e.target.value)
            }
            placeholder="Full name"
            disabled={creatingAdmin}
          />
        </div>

        <div>
          <label>Email</label>
          <input
            type="email"
            value={newAdminEmail}
            onChange={e =>
              setNewAdminEmail(e.target.value)
            }
            placeholder="admin@example.com"
            disabled={creatingAdmin}
          />
        </div>

        <div>
          <label>Phone</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={11}
            value={newAdminPhone}
            onChange={e =>
              setNewAdminPhone(
                e.target.value.replace(/\D/g, '')
              )
            }
            placeholder="08012345678"
            disabled={creatingAdmin}
          />
        </div>

        <div>
          <label>Temporary Password</label>
          <input
            type="password"
            value={newAdminPassword}
            onChange={e =>
              setNewAdminPassword(e.target.value)
            }
            placeholder="Minimum 8 characters"
            disabled={creatingAdmin}
          />
        </div>
      </div>

      {adminManagementNotice && (
        <div
          className="notice"
          style={{ marginTop: '15px' }}
        >
          {adminManagementNotice}
        </div>
      )}

      <button
        type="button"
        className="smallbtn"
        style={{ marginTop: '15px' }}
        onClick={createNewAdmin}
        disabled={
          creatingAdmin ||
          !newAdminName.trim() ||
          !newAdminEmail.trim() ||
          newAdminPhone.length !== 11 ||
          newAdminPassword.length < 8
        }
      >
        {creatingAdmin
          ? 'Creating...'
          : 'Create Admin'}
      </button>
    </div>
    </div>

  )}

    </div>
  );

}
