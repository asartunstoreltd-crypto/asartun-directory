import React, { useState } from 'react';

export function Login({
  onLogin,
  loginNeedsVerification = false,
  onRegister,
  onPasswordReset,
  resendingVerification = false,
  resendVerificationEmail = () => {},
  loading,
  notice,
  initialMode = 'login'
}){
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  function submit() {
    if (mode === 'forgot') {
      if (!email) return;

      onPasswordReset(email);
      return;
    }

    if (!email || !password) return;

    if (mode === 'login') {
      onLogin(email, password);
    } else {
      if (!fullName || !phone) return;

      onRegister(
        fullName,
        phone,
        email,
        password
      );
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <img
  src="/asartun-logo.jpg"
  alt="ASARTUN STORE LIMITED"
  style={{
    width: '110px',
    height: '110px',
    objectFit: 'cover',
    borderRadius: '50%',
    marginBottom: '14px'
  }}
/>

<h1>ASARTUN DATA LINK</h1>

        <p>
          {mode === 'forgot'
            ? 'Reset your account password.'
            : 'Data and digital services made simple.'}
        </p>

        {notice && (
          <div className="notice login-notice">
            {notice}
          </div>
        )}

        {mode === 'register' && (
          <>
            <label>
              Full Name
              <input
                value={fullName}
                onChange={(e) =>
                  setFullName(e.target.value)
                }
                placeholder="Your full name"
              />
            </label>

            <label>
              Phone Number
              <input
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value)
                }
                placeholder="08012345678"
              />
            </label>
          </>
        )}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            placeholder="you@example.com"
          />
        </label>

        {mode !== 'forgot' && (
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              placeholder={
                mode === 'register'
                  ? 'Create a password'
                  : 'Enter your password'
              }
            />
          </label>
        )}

        <button
          className="primary full"
          onClick={submit}
          disabled={loading}
        >
          {loading
            ? 'Please wait...'
            : mode === 'forgot'
            ? 'Send Reset Link'
            : mode === 'login'
            ? 'Login'
            : 'Create Account'}
      </button>

{mode === 'login' && (
  <button
    type="button"
    className="smallbtn"
    style={{
      width: '100%',
      marginTop: '10px'
    }}
    onClick={() => setMode('forgot')}
  >
    Forgot Password?
  </button>
)}

{mode === 'login' && loginNeedsVerification === true && (
  <button
    type="button"
    className="smallbtn"
    style={{
      width: '100%',
      marginTop: '10px'
    }}
    disabled={resendingVerification}
    onClick={() => resendVerificationEmail(email)}
  >
    {resendingVerification
      ? 'Sending Verification Email...'
      : 'Resend Verification Email'}
  </button>
)}
     


        {mode === 'forgot' && (
          <button
            className="smallbtn"
            style={{
              width: '100%',
              marginTop: '10px'
            }}
            onClick={() =>
              setMode('login')
            }
          >
            Back to Login
          </button>
        )}

        {mode !== 'forgot' && (
          <button
            className="smallbtn"
            style={{
              width: '100%',
              marginTop: '10px'
            }}
            onClick={() =>
              setMode(
                mode === 'login'
                  ? 'register'
                  : 'login'
              )
            }
          >
            {mode === 'login'
              ? 'Create a new account'
              : 'Already have an account? Login'}
          </button>
          
        )}
      </div>
    </div>
  );
}
