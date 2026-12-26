import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { getProfile, getRecentDays, getFlags, acknowledgeFlag } from '../lib/db'
import type { Flag } from '../types'
import { Card, PageHeader, Button, EmptyState } from '../components/ui'
import { HeartPulse, LogIn, ScanLine, Target, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts'

export default function Dashboard() {
  const nav = useNavigate()
  const [profileName, setProfileName] = useState('')
  const [onboarded, setOnboarded] = useState(true)
  const [days, setDays] = useState<Awaited<ReturnType<typeof getRecentDays>>>([])
  const [flags, setFlags] = useState<Flag[]>([])
  const [avgAdherence, setAvgAdherence] = useState(0)
  const [chartData, setChartData] = useState<{ date: string; med: number; pain: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const p = await getProfile()
      if (!p || !p.onboarded) { setOnboarded(false); setLoading(false); return }
      setProfileName(p.displayName)
      const [ds, fs] = await Promise.all([getRecentDays(14), getFlags(50)])
      setDays(ds)
      setFlags(fs.filter((f) => !f.acknowledged))
      if (ds.length) setAvgAdherence(Math.round(ds.reduce((a, d) => a + d.medAdherence, 0) / ds.length))
      setChartData([...ds].reverse().map((d) => ({ date: d.date.slice(5), med: d.medAdherence, pain: d.pain })))
      setLoading(false)
    }
    load()
  }, [])

  async function ack(id: string) {
    await acknowledgeFlag(id)
    setFlags((f) => f.filter((x) => x.id !== id))
  }

  if (!onboarded) {
    return (
      <div className="mx-auto max-w-md p-6">
        <Card>
          <EmptyState title="Complete onboarding" description="Set up your recovery profile to get started." icon={<HeartPulse size={40} />} />
          <Button onClick={() => nav('/onboard')} className="mt-4 w-full">Onboard now</Button>
        </Card>
      </div>
    )
  }

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" /></div>
  }

  return (
    <div className="mx-auto max-w-md p-5">
      <PageHeader title={`Hi, ${profileName || 'there'}`} subtitle="Here's your recovery overview" action={
        <button onClick={async () => { if (auth) await signOut(auth); nav('/login') }} className="text-sm text-slate-400 hover:text-slate-200">Sign out</button>
      } />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Card className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs text-slate-400"><TrendingUp size={14} /> Avg adherence</div>
          <div className="text-2xl font-bold text-cyan-400">{avgAdherence}%</div>
        </Card>
        <Card className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs text-slate-400"><CheckCircle2 size={14} /> Days logged</div>
          <div className="text-2xl font-bold">{days.length}</div>
        </Card>
      </div>

      <div className="mb-4 flex gap-2">
        <Button onClick={() => nav('/log')} className="flex-1"><LogIn size={16} /> Log today</Button>
        <Button variant="ghost" onClick={() => nav('/scan')} className="flex-1"><ScanLine size={16} /> Scan</Button>
        <Button variant="ghost" onClick={() => nav('/onboard')}><Target size={16} /></Button>
      </div>

      {flags.length > 0 && (
        <Card className="mb-4">
          <div className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle size={16} className="text-amber-400" /> Open flags ({flags.length})</div>
          <div className="flex flex-col gap-2">
            {flags.slice(0, 5).map((f) => (
              <div key={f.id} className={`rounded-xl p-2 text-sm ${f.severity === 'critical' ? 'bg-red-900/30 border border-red-800' : 'bg-amber-900/30 border border-amber-800'}`}>
                <div className="font-medium">{f.message}</div>
                <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                  <span>{f.date} · {f.severity}</span>
                  <button onClick={() => ack(f.id)} className="text-cyan-400 hover:underline">Ack</button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {chartData.length > 0 && (
        <Card className="mb-4">
          <div className="mb-2 text-sm font-semibold text-slate-300">Medication adherence</div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Line type="monotone" dataKey="med" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3, fill: '#22d3ee' }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {chartData.length > 0 && (
        <Card className="mb-4">
          <div className="mb-2 text-sm font-semibold text-slate-300">Pain level</div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="pain" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card>
        <div className="mb-2 text-sm font-semibold text-slate-300">Recent days</div>
        {days.length === 0 && <EmptyState title="No logs yet" description="Tap 'Log today' to start tracking." />}
        <div className="flex flex-col gap-2">
          {days.map((d) => (
            <div key={d.date} className="flex items-center justify-between rounded-xl bg-slate-800/60 px-3 py-2 text-sm">
              <span className="font-medium">{d.date}</span>
              <span className="text-slate-400">med {d.medAdherence}% · pain {d.pain}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
