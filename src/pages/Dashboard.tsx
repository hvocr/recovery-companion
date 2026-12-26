import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { getProfile, getRecentDays, getFlags, acknowledgeFlag } from '../lib/db'
import type { Flag } from '../types'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts'

export default function Dashboard() {
  const nav = useNavigate()
  const [profileName, setProfileName] = useState('')
  const [onboarded, setOnboarded] = useState(true)
  const [days, setDays] = useState<Awaited<ReturnType<typeof getRecentDays>>>([])
  const [flags, setFlags] = useState<Flag[]>([])
  const [avgAdherence, setAvgAdherence] = useState(0)
  const [chartData, setChartData] = useState<{ date: string; med: number; pain: number }[]>([])

  useEffect(() => {
    async function load() {
      const p = await getProfile()
      if (!p || !p.onboarded) {
        setOnboarded(false)
        return
      }
      setProfileName(p.displayName)
      const [ds, fs] = await Promise.all([getRecentDays(14), getFlags(50)])
      setDays(ds)
      setFlags(fs.filter((f) => !f.acknowledged))
      if (ds.length) setAvgAdherence(Math.round(ds.reduce((a, d) => a + d.medAdherence, 0) / ds.length))
      setChartData([...ds].reverse().map((d) => ({ date: d.date.slice(5), med: d.medAdherence, pain: d.pain })))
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
        <p className="mb-3">Please complete onboarding first.</p>
        <button onClick={() => nav('/onboard')} className="rounded bg-cyan-600 p-2">Onboard</button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hi {profileName}</h1>
        <button
          onClick={async () => { if (auth) await signOut(auth); nav('/login') }}
          className="text-sm text-slate-400"
        >
          Sign out
        </button>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded bg-slate-800 p-3">
          <div className="text-xs text-slate-400">Avg med adherence (14d)</div>
          <div className="text-xl font-bold">{avgAdherence}%</div>
        </div>
        <div className="rounded bg-slate-800 p-3">
          <div className="text-xs text-slate-400">Days logged</div>
          <div className="text-xl font-bold">{days.length}</div>
        </div>
      </div>
      <div className="mb-4 flex gap-2">
        <button onClick={() => nav('/log')} className="rounded bg-cyan-600 p-2 text-sm font-semibold">Log today</button>
        <button onClick={() => nav('/scan')} className="rounded bg-slate-700 p-2 text-sm">Scan</button>
        <button onClick={() => nav('/onboard')} className="rounded bg-slate-700 p-2 text-sm">Plan</button>
      </div>
      <section className="mb-4">
        <h2 className="mb-2 text-lg font-semibold">Open flags</h2>
        {flags.length === 0 && <p className="text-sm text-slate-400">No open flags.</p>}
        {flags.map((f) => (
          <div key={f.id} className={`mb-2 rounded p-2 text-sm ${f.severity === 'critical' ? 'bg-red-900/40' : 'bg-amber-900/40'}`}>
            <div className="font-semibold">{f.message}</div>
            <div className="text-xs text-slate-400">{f.date} · {f.severity}</div>
            <button onClick={() => ack(f.id)} className="mt-1 text-xs text-cyan-400">Acknowledge</button>
          </div>
        ))}
      </section>
      <section className="mb-4">
        <h2 className="mb-2 text-lg font-semibold">Trends (14 days)</h2>
        {chartData.length === 0 && <p className="text-sm text-slate-400">No data yet.</p>}
        {chartData.length > 0 && (
          <>
            <div className="mb-3 rounded bg-slate-800 p-2">
              <div className="mb-1 text-xs text-slate-400">Medication adherence %</div>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="med" stroke="#22d3ee" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded bg-slate-800 p-2">
              <div className="mb-1 text-xs text-slate-400">Pain level</div>
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Bar dataKey="pain" fill="#f87171" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-lg font-semibold">Recent days</h2>
        {days.length === 0 && <p className="text-sm text-slate-400">No logs yet.</p>}
        {days.map((d) => (
          <div key={d.date} className="mb-1 flex justify-between rounded bg-slate-800 p-2 text-sm">
            <span>{d.date}</span>
            <span>med {d.medAdherence}% · pain {d.pain}</span>
          </div>
        ))}
      </section>
    </div>
  )
}
