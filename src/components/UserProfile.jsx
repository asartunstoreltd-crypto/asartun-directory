import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function UserProfile({ profile, user, onProfileUpdated }) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(
    profile?.full_name || ''
  );
  const [phone, setPhone] = useState(
    profile?.phone || ''
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
const [avatarUploading, setAvatarUploading] =
  useState(false);
  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
  }, [profile]);
  useEffect(() => {
  let active = true;

  async function loadAvatar() {
    if (!profile?.avatar_path) {
      setAvatarUrl('');
      return;
    }

    try {
      const { data, error } = await supabase.storage
        .from('profile-avatars')
        .createSignedUrl(
          profile.avatar_path,
          60 * 60
        );

      if (error) throw error;

      if (active) {
        setAvatarUrl(data?.signedUrl || '');
      }
    } catch (error) {
      console.error(
        'Avatar load error:',
        error
      );

      if (active) {
        setAvatarUrl('');
      }
    }
  }

  loadAvatar();

  return () => {
    active = false;
  };
}, [profile?.avatar_path]);
const initials = (profile?.full_name || 'Customer')
  .trim()
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map(name => name[0]?.toUpperCase())
  .join('');
   useEffect(() => {
  if (!message) return;

  const timer = setTimeout(() => {
    setMessage('');
  }, 4000);

  return () => clearTimeout(timer);
}, [message]);
async function uploadAvatar(event) {
  const file = event.target.files?.[0];

  // Allow selecting the same file again later
  event.target.value = '';

  if (!file || !user?.id || avatarUploading) {
    return;
  }

  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  if (!allowedTypes.includes(file.type)) {
    setMessage(
      'Please select a JPG, PNG or WebP image.'
    );
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    setMessage(
      'Profile photo must not exceed 2MB.'
    );
    return;
  }

  setAvatarUploading(true);
  setMessage('');

  try {
    const extension =
      file.name.split('.').pop()?.toLowerCase() ||
      'jpg';

    const avatarPath =
      `${user.id}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } =
      await supabase.storage
        .from('profile-avatars')
        .upload(avatarPath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

    if (uploadError) {
      throw uploadError;
    }

    const { error: rpcError } =
      await supabase.rpc(
        'set_my_avatar_path',
        {
          p_avatar_path: avatarPath
        }
      );

    if (rpcError) {
      // Avoid leaving an unused file if DB update fails
      await supabase.storage
        .from('profile-avatars')
        .remove([avatarPath]);

      throw rpcError;
    }

    const oldAvatarPath = profile?.avatar_path;

    onProfileUpdated({
      avatar_path: avatarPath
    });

    // Remove previous image after the new one is safely saved
    if (
      oldAvatarPath &&
      oldAvatarPath !== avatarPath
    ) {
      const { error: removeOldError } =
        await supabase.storage
          .from('profile-avatars')
          .remove([oldAvatarPath]);

      if (removeOldError) {
        console.error(
          'Old avatar cleanup error:',
          removeOldError
        );
      }
    }

    setMessage(
      'Profile photo updated successfully.'
    );
  } catch (error) {
    console.error(
      'Avatar upload error:',
      error
    );

    setMessage(
      error?.message ||
        'Unable to update profile photo.'
    );
  } finally {
    setAvatarUploading(false);
  }
}
async function removeAvatar() {
  if (!profile?.avatar_path || avatarUploading) {
    return;
  }

  const oldAvatarPath = profile.avatar_path;

  setAvatarUploading(true);
  setMessage('');

  try {
    // First remove avatar path from profile
    const { error: rpcError } = await supabase.rpc(
      'set_my_avatar_path',
      {
        p_avatar_path: null
      }
    );

    if (rpcError) {
      throw rpcError;
    }

    // Update app immediately
    onProfileUpdated({
      avatar_path: null
    });

    setAvatarUrl('');

    // Then remove old image from Storage
    const { error: removeError } =
      await supabase.storage
        .from('profile-avatars')
        .remove([oldAvatarPath]);

    if (removeError) {
      console.error(
        'Avatar cleanup error:',
        removeError
      );
    }

    setMessage(
      'Profile photo removed successfully.'
    );
  } catch (error) {
    console.error(
      'Avatar remove error:',
      error
    );

    setMessage(
      error?.message ||
        'Unable to remove profile photo.'
    );
  } finally {
    setAvatarUploading(false);
  }
}
  async function saveProfile() {
    const name = fullName.trim();
    const phoneNumber = phone.replace(/\D/g, '');

    if (name.length < 2) {
      setMessage('Please enter your full name.');
      return;
    }

    if (!/^0[0-9]{10}$/.test(phoneNumber)) {
      setMessage(
        'Please enter a valid 11-digit phone number.'
      );
      return;
    }

    if (!user?.id || saving) return;

    setSaving(true);
    setMessage('');

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: name,
          phone: phoneNumber
        })
        .eq('id', user.id)
        .select('full_name, phone, updated_at')
        .single();

      if (error) throw error;

      onProfileUpdated(data);
      setEditing(false);
      setMessage('Profile updated successfully.');
    } catch (error) {
      setMessage(
        error?.message || 'Unable to update profile.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="section-title">
        <div>
          <h2>My Profile</h2>
          <p>View and manage your personal information.</p>
        </div>
      </div>

      <div className="card">
        <h3>Personal Information</h3>
        <div className="profile-avatar-section">
  <div className="profile-avatar">
    {avatarUrl ? (
      <img
        src={avatarUrl}
        alt="Profile"
      />
    ) : (
      <span>{initials || 'C'}</span>
    )}
  </div>
<div>
  <strong>
    {profile?.full_name || 'Customer'}
  </strong>

  <p className="muted">
    Profile photo
  </p>

  <label
    className="smallbtn"
    style={{
      display: 'inline-block',
      marginTop: '8px',
      cursor: avatarUploading
        ? 'not-allowed'
        : 'pointer'
    }}
  >
    {avatarUploading
      ? 'Uploading...'
      : avatarUrl
        ? 'Change Photo'
        : 'Choose Photo'}

    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      onChange={uploadAvatar}
      disabled={avatarUploading}
      style={{ display: 'none' }}
    />
  </label>
  {profile?.avatar_path && (
  <button
    type="button"
    className="smallbtn"
    onClick={removeAvatar}
    disabled={avatarUploading}
    style={{
      marginTop: '8px',
      marginLeft: '8px'
    }}
  >
    Remove Photo
  </button>
)}
</div>
 
</div>

        {editing ? (
          <>
            <label>
              Full Name
              <input
                value={fullName}
                maxLength={100}
                onChange={e =>
                  setFullName(e.target.value)
                }
              />
            </label>

            <label>
              Phone Number
              <input
                value={phone}
                inputMode="numeric"
                maxLength={11}
                onChange={e =>
                  setPhone(
                    e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 11)
                  )
                }
              />
            </label>

            <button
              type="button"
              className="primary"
              disabled={saving}
              onClick={saveProfile}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setFullName(profile?.full_name || '');
                setPhone(profile?.phone || '');
                setMessage('');
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <p>
              <strong>Full Name:</strong>{' '}
              {profile?.full_name || '-'}
            </p>

            <p>
              <strong>Email:</strong>{' '}
              {user?.email || '-'}
            </p>

            <p>
              <strong>Phone Number:</strong>{' '}
              {profile?.phone || '-'}
            </p>

            <p>
              <strong>Account Created:</strong>{' '}
              {profile?.created_at
                ? new Date(
                    profile.created_at
                  ).toLocaleDateString('en-NG')
                : '-'}
            </p>

            <p>
              <strong>Referral Code:</strong>{' '}
              {profile?.referral_code || '-'}
            </p>

            <button
              type="button"
              className="primary"
              onClick={() => {
                setMessage('');
                setEditing(true);
              }}
            >
              Edit Profile
            </button>
          </>
        )}

        {message && (
  <p
    role="status"
    style={{
      textAlign: 'center',
      marginTop: '12px',
      fontWeight: 600
    }}
  >
    {message}
  </p>
)}
      </div>
            <div
        className="card"
        style={{ marginTop: '16px' }}
      >
        <h3>ASARTUN App</h3>

        <p className="muted">
          Keep your ASARTUN DATA LINK app up to date.
        </p>

        <p>
          <strong>Current Version:</strong>{' '}
          1.0
        </p>

        <a
  href="/downloads/ASARTUN-DATA-LINK.apk"
  download="ASARTUN-DATA-LINK.apk"
          className="primary"
          style={{
            display: 'inline-block',
            textDecoration: 'none',
            marginTop: '8px'
          }}
        >
          Download Latest APK
        </a>
      </div>
    </div>
    
  );
}
