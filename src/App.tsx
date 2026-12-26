import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import LogEntry from './pages/LogEntry'
import Scanner from './pages/Scanner'
import Settings from './pages/Settings'

import { firebaseConfigured } from './lib/firebase'

import BottomNav from './components/BottomNav'

export default function App() {
  const { user, loading } = useAuth()
  if (!firebaseConfigured) {
    return (
      <div className="mx-auto max-w-md p-6">
        <h1 className="mb-2 text-2xl font-bold">Recovery Companion</h1>
        <p className="mb-3 text-sm text-slate-300">
          Firebase is not configured. To enable login and sync, add your Firebase keys to <code>.env.local</code>
          (see <code>.env.example</code>), then restart the dev server.
        </p>
        <p className="text-xs text-slate-500">The app will run in offline/demo mode without auth.</p>
      </div>
    )
  }
  if (loading) return <div className="flex min-h-screen items-center justify-center">Loading…</div>
  return (
    <BrowserRouter>
      <div className="mx-auto max-w-md pb-16">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/onboard" element={user ? <Onboarding /> : <Navigate to="/login" replace />} />
          <Route path="/log" element={user ? <LogEntry /> : <Navigate to="/login" replace />} />
          <Route path="/scan" element={user ? <Scanner /> : <Navigate to="/login" replace />} />
          <Route path="/settings" element={user ? <Settings /> : <Navigate to="/login" replace />} />
          <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" replace />} />
        </Routes>
      </div>
      {user && <BottomNav />}
    </BrowserRouter>
  )
}
