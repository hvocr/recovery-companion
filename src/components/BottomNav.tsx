import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material'
import { Home, EditNote, QrCodeScanner, Settings as SettingsIcon } from '@mui/icons-material'
import { useNavigate, useLocation } from 'react-router-dom'

const items = [
  { to: '/', label: 'Home', icon: <Home /> },
  { to: '/log', label: 'Log', icon: <EditNote /> },
  { to: '/scan', label: 'Scan', icon: <QrCodeScanner /> },
  { to: '/settings', label: 'Settings', icon: <SettingsIcon /> },
]

export default function BottomNav() {
  const nav = useNavigate()
  const loc = useLocation()
  const idx = items.findIndex((i) => i.to === loc.pathname)
  return (
    <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 10 }} elevation={3}>
      <BottomNavigation value={idx === -1 ? 0 : idx} onChange={(_, v) => nav(items[v].to)} showLabels>
        {items.map((i) => (
          <BottomNavigationAction key={i.to} label={i.label} icon={i.icon} />
        ))}
      </BottomNavigation>
    </Paper>
  )
}
