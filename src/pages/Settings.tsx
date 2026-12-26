import { useEffect, useState } from 'react'
import { requestNotificationPermission, scheduleDailyReminder, cancelReminder, notificationsSupported } from '../lib/notifications'

export default function Settings() {
  const [enabled, setEnabled] = useState(false)
  const [hour, setHour] = useState(20)
  const [minute, setMinute] = useState(0)
  const [timerId, setTimerId] = useState<number | null>(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('reminder')
    if (saved) {
      const { enabled: e, hour: h, minute: m } = JSON.parse(saved)
      setEnabled(e)
      setHour(h)
      setMinute(m)
    }
  }, [])

  async function toggle() {
    if (!enabled) {
      const perm = await requestNotificationPermission()
      if (perm !== 'granted') {
        setStatus('Notification permission denied.')
        return
      }
      const id = scheduleDailyReminder(hour, minute, 'Time to log your daily recovery status.')
      setTimerId(id)
      setEnabled(true)
      localStorage.setItem('reminder', JSON.stringify({ enabled: true, hour, minute }))
      setStatus('Reminder scheduled.')
    } else {
      if (timerId) cancelReminder(timerId)
      setTimerId(null)
      setEnabled(false)
      localStorage.setItem('reminder', JSON.stringify({ enabled: false, hour, minute }))
      setStatus('Reminder cancelled.')
    }
  }

  if (!notificationsSupported()) {
    return <div className="mx-auto max-w-md p-6"><p className="text-sm text-slate-400">Notifications not supported in this browser.</p></div>
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-bold">Settings</h1>
      <div className="mb-3 flex items-center justify-between rounded bg-slate-800 p-3">
        <span>Daily log reminder</span>
        <button onClick={toggle} className={`rounded px-3 py-1 text-sm ${enabled ? 'bg-red-600' : 'bg-cyan-600'}`}>
          {enabled ? 'Disable' : 'Enable'}
        </button>
      </div>
      <div className="mb-3 flex gap-2">
        <label className="text-sm">Hour
          <input type="number" min={0} max={23} value={hour} onChange={(e) => setHour(+e.target.value)} className="ml-2 w-16 rounded bg-slate-800 p-1" />
        </label>
        <label className="text-sm">Minute
          <input type="number" min={0} max={59} value={minute} onChange={(e) => setMinute(+e.target.value)} className="ml-2 w-16 rounded bg-slate-800 p-1" />
        </label>
      </div>
      {status && <p className="text-sm text-slate-400">{status}</p>}
    </div>
  )
}
