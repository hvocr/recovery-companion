import { useEffect, useState } from 'react'
import { requestNotificationPermission, scheduleDailyReminder, cancelReminder, notificationsSupported } from '../lib/notifications'
import { Box, Card, Button, Typography, TextField, Alert, Switch, FormControlLabel } from '@mui/material'
import { Notifications, NotificationsOff, Palette } from '@mui/icons-material'

export default function Settings({ setThemeMode }: { setThemeMode: (m: 'light' | 'dark') => void }) {
  const [enabled, setEnabled] = useState(false)
  const [hour, setHour] = useState(20)
  const [minute, setMinute] = useState(0)
  const [timerId, setTimerId] = useState<number | null>(null)
  const [status, setStatus] = useState('')
  const [dark, setDark] = useState(() => localStorage.getItem('theme-mode') === 'dark')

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

  function toggleTheme() {
    setThemeMode(dark ? 'light' : 'dark')
    setDark(!dark)
  }

  if (!notificationsSupported()) {
    return <Box sx={{ maxWidth: 480, mx: 'auto', p: 2 }}><Typography>Notifications not supported in this browser.</Typography></Box>
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', p: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>Settings</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Preferences and reminders</Typography>

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {enabled ? <Notifications /> : <NotificationsOff />}
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Daily log reminder</Typography>
          </Box>
          <Button variant={enabled ? 'outlined' : 'contained'} color={enabled ? 'error' : 'primary'} onClick={toggle} sx={{ borderRadius: 6 }}>
            {enabled ? 'Disable' : 'Enable'}
          </Button>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField label="Hour (0-23)" type="number" value={hour} onChange={(e) => setHour(+e.target.value)} sx={{ flex: 1 }} />
          <TextField label="Minute (0-59)" type="number" value={minute} onChange={(e) => setMinute(+e.target.value)} sx={{ flex: 1 }} />
        </Box>
        {status && <Alert severity="info" sx={{ mt: 2 }}>{status}</Alert>}
      </Card>

      <Card sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Palette />
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Dark mode</Typography>
          </Box>
          <FormControlLabel control={<Switch checked={dark} onChange={toggleTheme} />} label="" />
        </Box>
      </Card>
    </Box>
  )
}
