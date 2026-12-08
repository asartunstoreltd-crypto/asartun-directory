import React from 'react';
import { supabase } from '../supabase';

export function UnverifiedCustomersPanel() {
  const [users, setUsers] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');

    try {
      const { data, error: rpcError } = await supabase.rpc(
        'admin_get_unverified_customers'
      );

      if (rpcError) throw rpcError;

      setUsers(data || []);
    } catch (err) {
      setError(err.message || 'Unable to load customers');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadUsers();
  }, []);

  return (
    <section className="card" style={{ padding: 16, marginTop: 20 }}>
      <h3>Unverified Customers ({users.length})</h3>

      <p className="muted">
        Customers who have not confirmed their email addresses.
      </p>

      <button
        type="button"
        className="smallbtn"
        onClick={loadUsers}
        disabled={loading}
      >
        {loading ? 'Loading...' : 'Refresh'}
      </button>

      {error && <p style={{ color: '#b42318' }}>{error}</p>}

      <div style={{ overflowX: 'auto', marginTop: 12 }}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Registered</th>
              <th>Profile</th>
              <th>Wallet</th>
              <th>Contact</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <tr key={user.user_id}>
                <td>{user.full_name || '—'}</td>
                <td>{user.email || '—'}</td>
                <td>{user.phone || '—'}</td>
                <td>
                  {user.registered_at
                    ? new Date(user.registered_at).toLocaleDateString()
                    : '—'}
                </td>
                <td>{user.has_profile ? 'Yes' : 'No'}</td>
                <td>{user.has_wallet ? 'Yes' : 'No'}</td>
                <td>
                  {user.email ? (
                    <a
                      href={`mailto:${user.email}?subject=${encodeURIComponent(
                        'ASARTUN DATA LINK - Email Verification Support'
                      )}`}
                    >
                      Send Email
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}

            {!loading && !error && users.length === 0 && (
              <tr>
                <td colSpan={7}>No unverified customers found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
