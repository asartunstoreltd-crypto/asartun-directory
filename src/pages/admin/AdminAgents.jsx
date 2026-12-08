/**
 * Admin: Agents - totals, mark as paid, payment history, add / remove agents
 * Location: src/pages/admin/AdminAgents.jsx
 * Route: /admin/agents
 *
 * The app NEVER moves money. "Pay" only records that you paid the agent
 * (cash or transfer) outside the app.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import { formatNaira, formatPhone } from '../../utils/format'
import AdminPage from '../../components/admin/AdminPage'
import LoadingSpinner from '../../components/common/LoadingSpinner'

function AdminAgents() {
  const { t } = useLanguage()
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.rpc('admin_agent_overview')
    if (err) {
      console.error('Agent overview error:', err.message)
      setError(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      setAgents([])
    } else {
      setAgents(data || [])
    }
    setLoading(false)
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  const handleDone = async (message) => {
    setNotice(message)
    await load()
  }

  const totalUnpaid = agents.reduce((sum, a) => sum + Number(a.unpaid || 0), 0)

  return (
    <AdminPage title={t('admAgentsTitle')}>
      <div className="rounded-2xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3">
        <span className="text-gray-600">{t('admTotalUnpaid')}</span>
        <span className="text-xl font-bold text-gray-900">{formatNaira(totalUnpaid)}</span>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{error}</div>}
      {notice && <div className="p-3 rounded-xl bg-green-50 text-green-800 text-sm" role="status">{notice}</div>}

      {loading ? (
        <div className="flex justify-center py-10"><LoadingSpinner /></div>
      ) : agents.length === 0 ? (
        <p className="text-center text-gray-500 py-6">{t('admNoAgents')}</p>
      ) : (
        <ul className="space-y-3">
          {agents.map((agent) => (
            <AgentCard key={agent.agent_id} agent={agent} onDone={handleDone} />
          ))}
        </ul>
      )}

      <AddAgent onDone={handleDone} />
    </AdminPage>
  )
}

function AgentCard({ agent, onDone }) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState(null) // null = closed

  const unpaid = Number(agent.unpaid || 0)

  const pay = async () => {
    if (!window.confirm(`${t('admConfirmPay')} ${formatNaira(unpaid)}\n${agent.full_name}`)) return
    const note = window.prompt(t('admPayNotePrompt'), '')
    if (note === null) return // cancelled

    setBusy(true)
    setMessage('')
    const { error } = await supabase.rpc('pay_agent', { p_agent: agent.agent_id, p_note: note.trim() || null })
    setBusy(false)
    if (error) {
      console.error('Pay agent error:', error.message)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      return
    }
    setHistory(null)
    await onDone(`${agent.full_name}: ${t('admSaved')}`)
  }

  const removeAgent = async () => {
    if (!window.confirm(t('admConfirmRemoveAgent'))) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.rpc('admin_set_role', { p_user: agent.agent_id, p_role: 'owner' })
    setBusy(false)
    if (error) {
      console.error('Remove agent error:', error.message)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      return
    }
    await onDone(`${agent.full_name}: ${t('admSaved')}`)
  }

  const toggleHistory = async () => {
    if (history) {
      setHistory(null)
      return
    }
    const { data, error } = await supabase
      .from('payouts')
      .select('id, amount, note, paid_at')
      .eq('agent_id', agent.agent_id)
      .order('paid_at', { ascending: false })
      .limit(20)
    if (error) {
      console.error('Payout history error:', error.message)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      return
    }
    setHistory(data || [])
  }

  return (
    <li className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <div>
        <p className="text-lg font-bold text-gray-900">{agent.full_name}</p>
        <p className="text-sm text-gray-500 break-words">
          {[agent.email, agent.phone && formatPhone(agent.phone)].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <Stat label={t('agentStatRegistered')} value={Number(agent.registered)} />
        <Stat label={t('agentStatApproved')} value={Number(agent.approved)} />
        <Stat label={t('unpaidCommission')} value={formatNaira(unpaid)} tone="bg-yellow-50 border-yellow-200" />
        <Stat label={t('paidCommission')} value={formatNaira(Number(agent.paid || 0))} tone="bg-green-50 border-green-200" />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || unpaid <= 0}
          onClick={pay}
          className="px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-40"
        >
          {t('admPay')} {formatNaira(unpaid)}
        </button>
        <button
          type="button"
          onClick={toggleHistory}
          className="px-5 py-3 rounded-xl bg-white border-2 border-gray-200 font-semibold text-gray-800 hover:bg-gray-50"
        >
          {t('admPaymentsHistory')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={removeAgent}
          className="px-5 py-3 rounded-xl bg-white border-2 border-red-200 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          {t('admRemoveAgent')}
        </button>
      </div>

      {history && (
        history.length === 0 ? (
          <p className="text-sm text-gray-500">{t('admNoPayments')}</p>
        ) : (
          <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl text-sm">
            {history.map((p) => (
              <li key={p.id} className="p-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{formatNaira(Number(p.amount))}</p>
                  {p.note && <p className="text-gray-500 break-words">{p.note}</p>}
                </div>
                <span className="text-gray-400 flex-shrink-0">{new Date(p.paid_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )
      )}

      {message && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{message}</div>}
    </li>
  )
}

function Stat({ label, value, tone = 'bg-gray-50 border-gray-200' }) {
  return (
    <div className={`rounded-xl border p-2 ${tone}`}>
      <div className="font-bold text-gray-900">{value}</div>
      <div className="text-xs text-gray-600">{label}</div>
    </div>
  )
}

/** Find a person who already signed up, and make him an agent. */
function AddAgent({ onDone }) {
  const { t } = useLanguage()
  const [term, setTerm] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const find = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const { data, error } = await supabase.rpc('admin_find_user', { p_term: term })
    setBusy(false)
    if (error) {
      console.error('Find user error:', error.message)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      return
    }
    setResults(data || [])
  }

  const makeAgent = async (user) => {
    if (!window.confirm(`${t('admConfirmMakeAgent')}\n${user.full_name}`)) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.rpc('admin_set_role', { p_user: user.user_id, p_role: 'agent' })
    setBusy(false)
    if (error) {
      console.error('Make agent error:', error.message)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      return
    }
    setResults(null)
    setTerm('')
    await onDone(`${user.full_name}: ${t('admSaved')}`)
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <h2 className="text-lg font-bold text-gray-900">{t('admAddAgent')}</h2>
      <p className="text-sm text-gray-500">{t('admAddAgentHelp')}</p>

      <form onSubmit={find} className="flex gap-2">
        <label htmlFor="agent-find" className="sr-only">{t('admFindUser')}</label>
        <input
          id="agent-find"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t('admFindUser')}
          className="flex-1 min-w-0 px-4 py-3 bg-white border-2 border-gray-200 rounded-xl"
        />
        <button type="submit" disabled={busy || term.trim().length < 4} className="px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold disabled:opacity-50">
          {t('admFind')}
        </button>
      </form>

      {results && results.length === 0 && <p className="text-sm text-gray-500">{t('admNoUserFound')}</p>}
      {results && results.length > 0 && (
        <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
          {results.map((u) => (
            <li key={u.user_id} className="p-3 flex items-center justify-between gap-3">
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-gray-900 truncate">{u.full_name}</p>
                <p className="text-gray-500 truncate">{[u.email, u.phone && formatPhone(u.phone)].filter(Boolean).join(' · ')}</p>
                <p className="text-xs text-gray-400">{u.role}</p>
              </div>
              {u.role === 'owner' && (
                <button type="button" disabled={busy} onClick={() => makeAgent(u)} className="flex-shrink-0 px-4 py-3 rounded-xl bg-primary-600 text-white font-semibold disabled:opacity-50">
                  {t('admMakeAgent')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {message && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{message}</div>}
    </section>
  )
}

export default AdminAgents
