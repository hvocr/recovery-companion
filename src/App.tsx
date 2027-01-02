import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { Container, Box, CircularProgress } from '@mui/material'
import BottomNav from './components/BottomNav'
import { firebaseConfigured } from './lib/firebase'

const Login = lazy(() => import('./pages/Login'))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const LogEntry = lazy(() => import('./pages/LogEntry'))
const Scanner = lazy(() => import('./pages/Scanner'))
const Settings = lazy(() => import('./pages/Settings'))

type Props = { setThemeMode: (m: 'light' | 'dark') => void }

function Fallback() {
  return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
}

export default function App({ setThemeMode }: Props) {
  const { user, loading } = useAuth()
  if (!firebaseConfigured) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <h1>Recovery Companion</h1>
        <p>Firebase is not configured. Add keys to .env.local (see .env.example), then restart.</p>
      </Container>
    )
  }
  if (loading) return <Fallback />
  return (
    <BrowserRouter>
      <Box sx={{ pb: 8, minHeight: '100vh', bgcolor: 'background.default' }}>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
            <Route path="/onboard" element={user ? <Onboarding /> : <Navigate to="/login" replace />} />
            <Route path="/log" element={user ? <LogEntry /> : <Navigate to="/login" replace />} />
            <Route path="/scan" element={user ? <Scanner /> : <Navigate to="/login" replace />} />
            <Route path="/settings" element={user ? <Settings setThemeMode={setThemeMode} /> : <Navigate to="/login" replace />} />
            <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </Box>
      {user && <BottomNav />}
    </BrowserRouter>
  )
}
