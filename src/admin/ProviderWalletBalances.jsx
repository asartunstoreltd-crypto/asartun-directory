import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function ProviderWalletBalances() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const refresh = async () => {
    setLoading(true)
    setError('')
    try {
      const { data, error: requestError } = await supabase.functions.invoke('get-provider-balances', { body: {} })
      if (requestError || !data?.success) throw new Error('Unable to fetch provider balances')
      setItems(data.providers || [])
    } catch (e) {
      setError(e.message || 'Unable to fetch balances')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { refresh() }, [])
  const money = (n) => '₦' + Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return (
    <section className="admin-card" style={{ padding: 16, marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div><h3>Provider Wallet Balances</h3><p className="muted">Live values are fetched securely from provider APIs. Unavailable is not zero.</p></div>
        <button className="smallbtn" type="button" disabled={loading} onClick={refresh}>{loading ? 'Refreshing...' : 'Refresh Balances'}</button>
      </div>
      {error && <p role="alert" style={{ color: '#b42318' }}>{error}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginTop: 12 }}>
        {items.map(item => (
          <div key={item.id} style={{ padding: 14, border: '1px solid #ddd', borderRadius: 12 }}>
            <strong>{item.name}</strong>
            <div style={{ fontSize: 23, fontWeight: 700, marginTop: 8 }}>{item.status === 'live' && item.balance !== null ? money(item.balance) : '₦—'}</div>
            <div style={{ fontSize: 12, marginTop: 5 }}>{item.status === 'live' ? 'Live Balance' : item.status === 'not_configured' ? 'Not Configured' : 'Unavailable'}</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{item.message}</div>
            <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>{item.checked_at ? new Date(item.checked_at).toLocaleString() : ''}</div>
          </div>
        ))}
      </div>
      {!loading && items.length === 0 && !error && <p className="muted">No supported providers found.</p>}
    </section>
  )
}
