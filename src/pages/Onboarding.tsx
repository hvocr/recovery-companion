import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { saveProfile, savePlan } from '../lib/db'
import { generateOptimalPlan } from '../lib/ai'
import type { Profile } from '../types'

export default function Onboarding() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [condition, setCondition] = useState('')
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10))
  const [goals, setGoals] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      const profile: Profile = {
        uid: user.uid,
        displayName,
        condition,
        startDate,
        createdAt: new Date().toISOString(),
        onboarded: true,
      }
      await saveProfile(profile)
      const plan = await generateOptimalPlan(profile, goals)
      await savePlan(plan)
      nav('/')
    } catch (err: any) {
      setError(err?.message ?? 'Onboarding failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-bold">Welcome — set up your recovery</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input className="rounded bg-slate-800 p-2" placeholder="Your name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
        <input className="rounded bg-slate-800 p-2" placeholder="Condition (e.g. post-surgery)" value={condition} onChange={(e) => setCondition(e.target.value)} required />
        <input className="rounded bg-slate-800 p-2" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        <textarea className="rounded bg-slate-800 p-2" placeholder="Recovery goals" value={goals} onChange={(e) => setGoals(e.target.value)} rows={3} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="rounded bg-cyan-600 p-2 font-semibold" disabled={busy}>
          {busy ? 'Generating plan…' : 'Save and continue'}
        </button>
      </form>
    </div>
  )
}
