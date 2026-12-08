import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { ArrowRightLeft, BadgeCheck, IdCard, Package, Phone, Plus, Receipt, Search, Wallet, Wifi } from 'lucide-react';
import { Action, Stat } from '../components/ui';
import { VirtualAccountCard } from './VirtualAccountCard';

export function Dashboard({
  profile,
  wallet,
  bonusWallet,
  setWallet,
  setBonusWallet,
  minimumBonusTransfer,
  navigateTo,
  setNotice
}) {
  const [dashboardAvatarUrl, setDashboardAvatarUrl] =
  useState('');

const dashboardInitials = (
  profile?.full_name || 'Customer'
)
  .trim()
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map(name => name[0]?.toUpperCase())
  .join('');

useEffect(() => {
  let active = true;

  async function loadDashboardAvatar() {
    if (!profile?.avatar_path) {
      setDashboardAvatarUrl('');
      return;
    }

    try {
      const { data, error } =
        await supabase.storage
          .from('profile-avatars')
          .createSignedUrl(
            profile.avatar_path,
            60 * 60
          );

      if (error) throw error;

      if (active) {
        setDashboardAvatarUrl(
          data?.signedUrl || ''
        );
      }
    } catch (error) {
      console.error(
        'Dashboard avatar load error:',
        error
      );

      if (active) {
        setDashboardAvatarUrl('');
      }
    }
  }

  loadDashboardAvatar();

  return () => {
    active = false;
  };
}, [profile?.avatar_path]);
  const [transferringBonus, setTransferringBonus] = useState(false);

  const handleBonusTransfer = async () => {
    if (transferringBonus) return;

    if (
      !Number.isFinite(minimumBonusTransfer) ||
      minimumBonusTransfer <= 0 ||
      bonusWallet < minimumBonusTransfer
    ) {
      setNotice('Your bonus has not reached the transfer minimum.');
      return;
    }

    const confirmed = window.confirm(
      `Transfer ₦${bonusWallet.toLocaleString()} to your Main Wallet?`
    );

    if (!confirmed) return;

    setTransferringBonus(true);

    try {
      const { data, error } = await supabase.rpc(
        'transfer_bonus_to_main'
      );

      if (error) throw error;

      if (data?.success !== true) {
        throw new Error('Bonus transfer was not completed.');
      }

      setWallet(Number(data.main_balance));
      setBonusWallet(Number(data.bonus_balance));

      setNotice(
        `₦${Number(data.amount).toLocaleString()} transferred successfully.`
      );
    } catch (error) {
      console.error('Bonus transfer error:', error);

      setNotice(
        error?.message || 'Unable to transfer bonus.'
      );
    } finally {
      setTransferringBonus(false);
    }
  };

  return (

   <>
  <div className="hero">
    <div className="dashboard-user">
      <div className="dashboard-avatar">
        {dashboardAvatarUrl ? (
          <img
            src={dashboardAvatarUrl}
            alt="Profile"
          />
        ) : (
          <span>{dashboardInitials || 'C'}</span>
        )}
      </div>

      <div>
        <span>
          Welcome, {profile?.full_name || 'Customer'}
        </span>

        <h1>Buy Data & Airtime</h1>

        <p>
          Fast, simple and reliable digital services.
        </p>
      </div>
    </div>

        <button
          className="primary"
          onClick={() => navigateTo('wallet')}
        >
          <Plus size={18} />
          Fund Wallet
        </button>
      </div>

      <div className="stats">
        
<Stat
  title="Main Wallet"
  value={'₦' + wallet.toLocaleString()}
/>

<Stat
  title="Bonus Wallet"
  value={'₦' + Number(bonusWallet ?? 0).toLocaleString()}
  action={handleBonusTransfer}
  actionDisabled={
    transferringBonus ||
    !Number.isFinite(minimumBonusTransfer) ||
    minimumBonusTransfer <= 0 ||
    bonusWallet < minimumBonusTransfer
  }
/>



        <Stat
          title="Account"
          value="Customer"
        />

        <Stat
          title="Status"
          value="Active"
        />
      </div>
     
    
    <VirtualAccountCard
  showCreateForm={false}
  navigateTo={navigateTo}
/>  
{profile?.referral_code && (
  <div style={{ marginTop: 20 }}>
    <h3>My Referral Link</h3>

    <p style={{ overflowWrap: 'anywhere' }}>
      {`https://www.asartun.com.ng/?ref=${profile.referral_code}`}
    </p>

    <button
      type="button"
      onClick={async () => {
        const link =
          `https://www.asartun.com.ng/?ref=${profile.referral_code}`;

        try {
          await navigator.clipboard.writeText(link);
          setNotice('Referral link copied!');
        } catch (error) {
          setNotice('Unable to copy link. Please copy it manually.');
        }
      }}
    >
      Copy Referral Link
    </button>

    <p>
      Earn ₦20 when your referred customer completes
      their first successful data purchase.
    </p>
  </div>
)}

 
   <div className="cards">
  <Action
    icon={<Phone />}
    title="Airtime"
    text="Buy airtime instantly"
    onClick={() => navigateTo('airtime')}
  />
  <Action
  icon={<ArrowRightLeft />}
  title="Airtime to Cash"
  text="Convert airtime to wallet cash"
  onClick={() => navigateTo('airtime-cash')}
/>

  <Action
    icon={<Wifi />}
    title="Data"
    text="Buy affordable data"
    onClick={() => navigateTo('data')}
  />

  <Action
    icon={<IdCard />}
    title="NIN"
    text="NIN verification slips"
    onClick={() => navigateTo('nin')}
  />

  <Action
    icon={<BadgeCheck />}
    title="BVN"
    text="BVN verification slips"
    onClick={() => navigateTo('bvn')}
  />

  <Action
    icon={<Search />}
    title="Verification & Business Services"
    text="BVN, NIN, TIN, CAC, bank and vehicle checks"
    onClick={() => navigateTo('techhub')}
  />

  <Action
    icon={<Plus />}
    title="Services"
    text="Submit service requests"
    onClick={() => navigateTo('services')}
  />

  <Action
    icon={
      <span style={{ fontSize: '22px' }}>
        📋
      </span>
    }
    title="My Requests"
    text="Track service requests"
    onClick={() => navigateTo('my-requests')}
  />

  <Action
    icon={<Package />}
    title="Product Orders"
    text="Order and track products"
    onClick={() => navigateTo('product-orders')}
  />

  <Action
    icon={<Receipt />}
    title="Transactions"
    text="Transaction history"
    onClick={() => navigateTo('transactions')}
  />

  <Action
    icon={<Wallet />}
    title="Fund Wallet"
    text="Add money to wallet"
    onClick={() => navigateTo('wallet')}
  />

 <Action
  icon={
    <span style={{ fontSize: '22px' }}>
      🔔
    </span>
  }
  title="Notifications"
  text="ASARTUN updates"
  onClick={() => navigateTo('notifications')}
/>
</div>
    </>
  );
}
