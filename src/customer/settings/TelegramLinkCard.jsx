import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabase';

const TELEGRAM_BOT_USERNAME = 'asartunDatabBot';

export function TelegramLinkCard() {
  const [linked, setLinked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [code, setCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [message, setMessage] = useState('');

  async function loadStatus() {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_my_telegram_link');
      if (error) throw error;
      setLinked(data?.linked === true);
    } catch (error) {
      console.error('Telegram status error:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function createCode() {
    try {
      setWorking(true);
      setMessage('');
      const { data, error } = await supabase.rpc('create_telegram_link_code');
      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.error || 'Unable to create code.');
      }
      setCode(data.code);
      setExpiresAt(data.expires_at);
    } catch (error) {
      setMessage(error?.message || 'Unable to create code.');
    } finally {
      setWorking(false);
    }
  }

  async function unlink() {
    if (!window.confirm('Unlink Telegram?')) return;
    try {
      setWorking(true);
      setMessage('');
      const { error } = await supabase.rpc('unlink_my_telegram');
      if (error) throw error;
      setLinked(false);
      setCode('');
      setMessage('Telegram has been unlinked.');
    } catch (error) {
      setMessage(error?.message || 'Unable to unlink.');
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="form-card" style={{ marginTop: '16px' }}>
      <h3>Telegram</h3>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : linked ? (
        <>
          <p>
            ✅ Your Telegram is connected. You will receive a notification
            when your data purchase succeeds or your money is refunded, and
            you can use /balance and /orders in the bot.
          </p>
          <button
            type="button"
            className="smallbtn"
            onClick={unlink}
            disabled={working}
          >
            Unlink Telegram
          </button>
        </>
      ) : (
        <>
          <p className="muted">
            Connect Telegram to receive notifications when your data purchase
            succeeds or your money is refunded, and to check your balance in
            the bot.
          </p>

          {code ? (
            <div style={{ marginTop: '12px' }}>
              <p>
                Open{' '}
                <a
                  href={`https://t.me/${TELEGRAM_BOT_USERNAME}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  @{TELEGRAM_BOT_USERNAME}
                </a>{' '}
                and send:
              </p>
              <p
                style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  letterSpacing: '2px',
                  wordBreak: 'break-all'
                }}
              >
                /link {code}
              </p>
              <p className="muted">
                This code is valid for 10 minutes
                {expiresAt
                  ? ` (until ${new Date(expiresAt).toLocaleTimeString('en-NG', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })})`
                  : ''}
                . Do not share it with anyone.
              </p>
              <button
                type="button"
                className="smallbtn"
                onClick={loadStatus}
              >
                I sent it, check
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="primary"
              onClick={createCode}
              disabled={working}
            >
              {working ? 'Please wait...' : 'Connect Telegram'}
            </button>
          )}
        </>
      )}

      {message && (
        <p role="status" style={{ marginTop: '10px' }}>
          {message}
        </p>
      )}
    </div>
  );
}
