import React, { useState } from 'react';
import { supabase } from '../supabase';

export function ResetPassword({
  onComplete,
  notice,
  setNotice
}) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] =
    useState('');
  const [saving, setSaving] = useState(false);

  async function updatePassword() {
    setNotice('');

    if (password.length < 6) {
      setNotice(
        'Password must contain at least 6 characters.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setNotice('Passwords do not match.');
      return;
    }

    setSaving(true);

    try {
      const { error } =
        await supabase.auth.updateUser({
          password
        });

      if (error) {
        throw error;
      }

      setNotice(
        'Password changed successfully. Please login with your new password.'
      );

      await supabase.auth.signOut();

      onComplete();
    } catch (error) {
      console.error(
        'Update password error:',
        error
      );

      setNotice(
        error?.message ||
          'Unable to change password.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="logo big">A</div>

        <h1>Reset Password</h1>

        <p>
          Create a new password for your
          ASARTUN account.
        </p>

        {notice && (
          <div className="notice login-notice">
            {notice}
          </div>
        )}

        <label>
          New Password
          <input
            type="password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            placeholder="Enter new password"
          />
        </label>

        <label>
          Confirm Password
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(
                e.target.value
              )
            }
            placeholder="Confirm new password"
          />
        </label>

        <button
          className="primary full"
          onClick={updatePassword}
          disabled={saving}
        >
          {saving
            ? 'Updating...'
            : 'Change Password'}
        </button>
      </div>
    </div>
  );
}
