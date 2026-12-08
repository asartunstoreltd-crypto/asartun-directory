import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Trash2 } from 'lucide-react';

export function AdminUsersWallets({ onChangeStatus }) {
  const PAGE_SIZE = 20;

  const [users, setUsers] = useState([]);
  
const [refreshKey, setRefreshKey] = useState(0);
const [changingUserId, setChangingUserId] = useState(null);
const [deletingUserId, setDeletingUserId] = useState(null);
  const [walletBalances, setWalletBalances] = useState({});
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState('');

  useEffect(() => {
    setPageNumber(0);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoadingUsers(true);
      setUsersError('');

      try {
        const term = search.trim();

        let query = supabase
          .from('profiles')
          .select(
            'id, full_name, phone, role, account_status, created_at',
            { count: 'exact' }
          );

        if (term) {
          // Escape characters that could change PostgREST filter syntax.
          const safeTerm = term.replace(
            /[%_,()."\\]/g,
            ''
          );

          if (safeTerm) {
            query = query.or(
              `full_name.ilike.%${safeTerm}%,phone.ilike.%${safeTerm}%`
            );
          }
        }

        const start = pageNumber * PAGE_SIZE;

        const { data: profilesData, error: profilesError, count } =
          await query
            .order('created_at', { ascending: false })
            .range(start, start + PAGE_SIZE - 1);

        if (profilesError) throw profilesError;

        const currentUsers = profilesData || [];
        const ids = currentUsers.map(item => item.id);

        let balances = {};

        if (ids.length > 0) {
          const { data: walletsData, error: walletsError } =
            await supabase
              .from('wallets')
              .select('user_id, balance')
              .in('user_id', ids);

          if (walletsError) throw walletsError;

          balances = Object.fromEntries(
            (walletsData || []).map(item => [
              item.user_id,
              Number(item.balance)
            ])
          );
        }

        if (!cancelled) {
          setUsers(currentUsers);
          setWalletBalances(balances);
          setTotalUsers(count || 0);
        }
      } catch (error) {
        console.error('Admin users error:', error);

        if (!cancelled) {
          setUsers([]);
          setWalletBalances({});
          setUsersError(
            error?.message || 'Unable to load users.'
          );
        }
      } finally {
        if (!cancelled) setLoadingUsers(false);
      }
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  
}, [pageNumber, search, refreshKey]);

  const totalPages = Math.ceil(totalUsers / PAGE_SIZE);

async function handleChangeStatus(item, newStatus) {
  if (changingUserId) return;

  setChangingUserId(item.id);

  try {
    const success = await onChangeStatus(item, newStatus);

    if (success === true) {
      setRefreshKey(previous => previous + 1);
    }
  } catch (error) {
    console.error('Change user status error:', error);
    setUsersError(
      error?.message || 'Unable to change user status.'
    );
  } finally {
    setChangingUserId(null);
  }
}

async function handleDeleteUser(item) {
  if (!item?.id || changingUserId || deletingUserId) return;

  const confirmed = window.confirm(
    `Delete ${item.full_name || "this user"} permanently?\n\n` +
    "This action is only allowed for unconfirmed email accounts " +
    "with no protected financial or order history. It cannot be undone."
  );

  if (!confirmed) return;

  setDeletingUserId(item.id);
  setUsersError("");

  try {
    const { data, error } = await supabase.functions.invoke(
      "admin-delete-unconfirmed-user",
      {
        body: { userId: item.id },
      }
    );

    if (error) {
      let details = error.message || "Request failed.";

      try {
        const response = error.context;
        if (response && typeof response.json === "function") {
          const payload = await response.json();
          details = payload?.error || details;
        }
      } catch {
        // Keep the original error message.
      }

      throw new Error(details);
    }

    if (!data?.ok) {
      throw new Error(data?.error || "Account deletion failed.");
    }

    setUsersError("");
    window.alert("Unconfirmed account deleted successfully.");
    setRefreshKey(previous => previous + 1);
  } catch (error) {
    console.error("Delete unconfirmed user error:", error);
    setUsersError(
      error?.message || "Unable to delete this account."
    );
  } finally {
    setDeletingUserId(null);
  }
}

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>All Users & Wallets</h3>
          <p>View customer accounts and wallet balances.</p>
        </div>
      </div>

      <div className="form-card">
        <label>Search by name or phone</label>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Enter customer name or phone"
        />

        <p className="muted">
          Matching users: {totalUsers}
        </p>
      </div>

      {usersError && (
        <div className="notice">{usersError}</div>
      )}

      {loadingUsers ? (
        <div className="form-card">
          <p>Loading users...</p>
        </div>
      ) : users.length === 0 ? (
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
                
<th>Wallet Balance</th>
<th>Joined</th>
<th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {users.map(item => (
                <tr key={item.id}>
                  <td>{item.full_name || '-'}</td>
                  <td>{item.phone || '-'}</td>
                  <td>{item.role || '-'}</td>
                  <td>{item.account_status || 'active'}</td>
                  <td>
                    {Object.prototype.hasOwnProperty.call(
                      walletBalances,
                      item.id
                    )
                      ? `₦${walletBalances[item.id].toLocaleString(
                          'en-NG',
                          { minimumFractionDigits: 2 }
                        )}`
                      : 'No wallet record'}
                  </td>
                  <td>
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString('en-NG')
                      : '-'}
                  </td>
                  
<td>
  {item.role === 'admin' ? (
    <span className="muted">Admin protected</span>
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
        disabled={item.account_status === 'active'}
        onClick={() => onChangeStatus(item, 'active')}
      >
        Activate
      </button>

      <button
        type="button"
        className="smallbtn"
        disabled={item.account_status === 'deactivated'}
        onClick={() => onChangeStatus(item, 'deactivated')}
      >
        Deactivate
      </button>

      <button
        type="button"
        className="smallbtn"
        disabled={item.account_status === 'blocked'}
        onClick={() => onChangeStatus(item, 'blocked')}
      >
        Block
      </button>
      
<button
  type="button"
  className="smallbtn"
  title="Delete unconfirmed account"
  aria-label={`Delete account for ${item.full_name || "user"}`}
  disabled={Boolean(changingUserId || deletingUserId)}
  onClick={() => handleDeleteUser(item)}
  style={{
    color: "#b91c1c",
    borderColor: "#b91c1c",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px"
  }}
>
  <Trash2 size={15} />
  {deletingUserId === item.id ? "Deleting..." : "Delete"}
</button>

    </div>
  )}
</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          gap: '10px',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '16px'
        }}
      >
        <button
          type="button"
          className="smallbtn"
          disabled={loadingUsers || pageNumber === 0}
          onClick={() => setPageNumber(p => Math.max(0, p - 1))}
        >
          Previous
        </button>

        <span>
          Page {totalPages ? pageNumber + 1 : 0} of {totalPages}
        </span>

        <button
          type="button"
          className="smallbtn"
          disabled={
            loadingUsers ||
            totalPages === 0 ||
            pageNumber + 1 >= totalPages
          }
          onClick={() => setPageNumber(p => p + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
