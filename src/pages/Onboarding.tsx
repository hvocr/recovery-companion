import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { saveProfile, savePlan } from '../lib/db'
import { generateOptimalPlan } from '../lib/ai'
import type { Profile } from '../types'
import { Card, Button, Input, Textarea, PageHeader } from '../components/ui'
import { User, Stethoscope, Calendar, Target } from 'lucide-react'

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
      const profile: Profile = { uid: user.uid, displayName, condition, startDate, createdAt: new Date().toISOString(), onboarded: true }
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
    <div className="mx-auto max-w-md p-5">
      <PageHeader title="Welcome" subtitle="Let's set up your recovery plan" />
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <label className="label">Your name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <Input placeholder="Jane Doe" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="pl-9" required />
            </div>
          </div>
          <div>
            <label className="label">Condition</label>
            <div className="relative">
              <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <Input placeholder="e.g. post-surgery, cardiac rehab" value={condition} onChange={(e) => setCondition(e.target.value)} className="pl-9" required />
            </div>
          </div>
          <div>
            <label className="label">Start date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="pl-9" required />
            </div>
          </div>
          <div>
            <label className="label">Recovery goals</label>
            <div className="relative">
              <Target className="absolute left-3 top-3 text-slate-500" size={16} />
              <Textarea placeholder="What does recovery look like for you?" value={goals} onChange={(e) => setGoals(e.target.value)} className="pl-9" rows={3} />
            </div>
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Generating plan…' : 'Save and continue'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
