import { useEffect, useState } from 'react'
import { requestNotificationPermission, scheduleDailyReminder, cancelReminder, notificationsSupported } from '../lib/notifications'
import { Card, Button, PageHeader, Input } from '../components/ui'
import { Bell, BellOff } from 'lucide-react'

export default function Settings() {
  const [enabled, setEnabled] = useState(false)
  const [hour, setHour] = useState(20)
  const [minute, setMinute] = useState(0)
  const [timerId, setTimerId] = useState<number | null>(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('reminder')
    if (saved) {
      const { enabled: e, hour: h, minute: m, timerId: t } = JSON.parse(saved)
      setEnabled(e); setHour(h); setMinute(m); setTimerId(t ?? null)
    }
  }, [])

  async function toggle() {
    if (!enabled) {
      const perm = await requestNotificationPermission()
      if (perm !== 'granted') { setStatus('Notification permission denied.'); return }
      const id = scheduleDailyReminder(hour, minute, 'Time to log your daily recovery status.')
      setTimerId(id); setEnabled(true)
      localStorage.setItem('reminder', JSON.stringify({ enabled: true, hour, minute, timerId: id }))
      setStatus('Reminder scheduled.')
    } else {
      if (timerId) cancelReminder(timerId)
      setTimerId(null); setEnabled(false)
      localStorage.setItem('reminder', JSON.stringify({ enabled: false, hour, minute }))
      setStatus('Reminder cancelled.')
    }
  }

  if (!notificationsSupported()) {
    return <div className="mx-auto max-w-md p-6"><p className="text-sm text-slate-400">Notifications not supported in this browser.</p></div>
  }

  return (
    <div className="mx-auto max-w-md p-5">
      <PageHeader title="Settings" subtitle="Preferences and reminders" />
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold"><Bell size={18} /> Daily log reminder</div>
          <Button variant={enabled ? 'danger' : 'primary'} onClick={toggle} className="px-3 py-1.5 text-sm">
            {enabled ? <><BellOff size={14} /> Disable</> : <><Bell size={14} /> Enable</>}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Hour (0-23)</label>
            <Input type="number" min={0} max={23} value={hour} onChange={(e) => setHour(+e.target.value)} />
          </div>
          <div>
            <label className="label">Minute (0-59)</label>
            <Input type="number" min={0} max={59} value={minute} onChange={(e) => setMinute(+e.target.value)} />
          </div>
        </div>
        {status && <p className="mt-3 text-sm text-slate-400">{status}</p>}
      </Card>
    </div>
  )
}
