import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function VirtualAccountCard({
  showCreateForm = true,
  navigateTo
}) {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [idType, setIdType] = useState('nin');
  const [idNumber, setIdNumber] = useState('');
  const [message, setMessage] = useState('');
  
useEffect(() => {
  if (!message) return;

  const timer = setTimeout(() => {
    setMessage('');
  }, 4000);

  return () => clearTimeout(timer);
}, [message]);
  useEffect(() => {
    let mounted = true;

    async function initVirtualAccount() {
      try {
        const {
          data: { session },
          error
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (error) {
          console.error(
            'Virtual account session error:',
            error
          );

          setLoading(false);
          return;
        }

        if (!session?.user) {
          setAccount(null);
          setLoading(false);
          return;
        }

        await loadVirtualAccount(session.user);
      } catch (error) {
        console.error(
          'Virtual account initialization error:',
          error
        );

        if (mounted) {
          setLoading(false);
        }
      }
    }

    initVirtualAccount();

    const {
      data: authListener
    } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        if (
          event === 'SIGNED_IN' &&
          session?.user
        ) {
          await loadVirtualAccount(
            session.user
          );
        }

        if (event === 'SIGNED_OUT') {
          setAccount(null);
          setMessage('');
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;

      authListener?.subscription?.unsubscribe();
    };
  }, []);

  async function loadVirtualAccount(
    currentUser = null
  ) {
    setLoading(true);
    setMessage('');

    try {
      let user = currentUser;

      if (!user) {
        const {
          data: { session },
          error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error(
            'Virtual account session error:',
            sessionError
          );

          setAccount(null);
          return;
        }

        user = session?.user || null;
      }

      if (!user?.id) {
        setAccount(null);
        return;
      }

      const {
        data,
        error
      } = await supabase
        .from('virtual_accounts')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order(
          'created_at',
          {
            ascending: false
          }
        )
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error(
          'Load virtual account error:',
          error
        );

        setMessage(
          'Unable to load virtual account.'
        );

        setAccount(null);
        return;
      }

      if (!data) {
        setAccount(null);
        return;
      }

      /*
        Older virtual accounts created before
        tx_ref was stored locally.

        Ask backend to recover the account
        only when tx_ref is missing.
      */
      if (!data.tx_ref) {
        const {
          data: recovered,
          error: recoverError
        } = await supabase.functions.invoke(
          'create-virtual-account',
          {
            body: {}
          }
        );

        if (
          !recoverError &&
          recovered?.success &&
          recovered?.account
        ) {
          setAccount(
            recovered.account
          );

          return;
        }

        if (recoverError) {
          console.error(
            'Virtual account recovery error:',
            recoverError
          );
        }
      }

      setAccount(data);

    } catch (error) {
      console.error(
        'Virtual account loading error:',
        error
      );

      setMessage(
        'Unable to load virtual account.'
      );

      setAccount(null);

    } finally {
      setLoading(false);
    }
  }

  async function createVirtualAccount() {
    const cleanNumber =
      idNumber.replace(/\D/g, '');

    if (cleanNumber.length !== 11) {
      setMessage(
        'NIN or BVN must be exactly 11 digits.'
      );

      return;
    }

    try {
      setCreating(true);
      setMessage('');

      const {
        data: { session },
        error: sessionError
      } = await supabase.auth.getSession();

      if (
        sessionError ||
        !session?.user
      ) {
        setMessage(
          'Your session has expired. Please sign in again.'
        );

        return;
      }

      const {
        data,
        error
      } = await supabase.functions.invoke(
        'create-virtual-account',
        {
          body: {
            identification_type:
              idType,

            identification_number:
              cleanNumber
          }
        }
      );

      if (error) {
        let errorMessage =
          'Unable to create virtual account.';

        try {
          if (error.context) {
            const body =
              await error.context.json();

            errorMessage =
              body?.error ||
              body?.message ||
              errorMessage;
          }
        } catch {
          // Keep default message
        }

        throw new Error(
          errorMessage
        );
      }

      if (!data?.success) {
        throw new Error(
          data?.error ||
          'Unable to create virtual account.'
        );
      }

      setAccount(
        data.account
      );

      setMessage(
        data.existing
          ? 'Virtual account loaded.'
          : 'Virtual account created successfully.'
      );

      setIdNumber('');

    } catch (error) {
      console.error(
        'Create virtual account error:',
        error
      );

      setMessage(
        error?.message ||
        'Unable to create virtual account.'
      );

    } finally {
      setCreating(false);
    }
  }

  async function copyAccountNumber() {
    if (!account?.account_number) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        account.account_number
      );

      setMessage(
        'Account number copied.'
      );
    } catch (error) {
      console.error(
        'Copy account number error:',
        error
      );

      setMessage(
        'Unable to copy account number.'
      );
    }
  }

  if (loading) {
    return (
      <div className="form-card">
        <p>
          Loading virtual account...
        </p>
      </div>
    );
  }

  if (account) {
    return (
      <div className="form-card virtual-account-card">
        <small>
          Your Virtual Account
        </small>

        <h3>
          {account.bank_name}
        </h3>

        <div className="virtual-account-number">
          {account.account_number}
        </div>

       

        <p>
          {account.account_name}
        </p>

        <button
          type="button"
          className="smallbtn"
          onClick={copyAccountNumber}
        >
          Copy 
        </button>

        {message && (
          <p className="muted">
            {message}
          </p>
        )}
      </div>
    );
  }
if (!showCreateForm) {
  return (
    <div style={{ marginTop: '16px', marginBottom: '20px' }}>
      <button
        type="button"
        className="primary"
        onClick={() => navigateTo('permanent-account')}
      >
        Create Permanent Account
      </button>
    </div>
  );
}
  return (
    <div className="form-card virtual-account-card">
      <h3>
        Virtual Account
      </h3>

      <p>
        Create your permanent account
        for wallet funding.
      </p>

      <select
        value={idType}
        onChange={e => {
          setIdType(
            e.target.value
          );

          setMessage('');
          setIdNumber('');
        }}
        disabled={creating}
      >
        <option value="nin">
          Use NIN
        </option>

        <option value="bvn">
          Use BVN
        </option>
      </select>

      <input
        type="text"
        inputMode="numeric"
        maxLength={11}
        placeholder={
          idType === 'nin'
            ? 'Enter 11-digit NIN'
            : 'Enter 11-digit BVN'
        }
        value={idNumber}
        onChange={e => {
          setIdNumber(
            e.target.value
              .replace(/\D/g, '')
              .slice(0, 11)
          );

          setMessage('');
        }}
        disabled={creating}
      />

      <button
        type="button"
        className="primary"
        disabled={
          creating ||
          idNumber.length !== 11
        }
        onClick={createVirtualAccount}
      >
        {creating
          ? 'Creating...'
          : 'Create Permanent Account'}
      </button>

      {message && (
        <p className="muted">
          {message}
        </p>
      )}
    </div>
  );
}
