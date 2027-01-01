import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Box, Card, CardContent, TextField, Button, Typography, InputAdornment, Alert, CircularProgress } from '@mui/material'
import { Favorite, Mail, Lock } from '@mui/icons-material'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const nav = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      if (mode === 'in') await signIn(email, password)
      else await signUp(email, password)
      nav('/')
    } catch (err: any) {
      setError(err?.message ?? 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: 'background.default' }}>
      <Card sx={{ width: '100%', maxWidth: 420, p: 1 }}>
        <CardContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
            <Box sx={{ width: 56, height: 56, borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', mb: 1.5 }}>
              <Favorite />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>Recovery Companion</Typography>
            <Typography variant="body2" color="text.secondary">Your daily recovery, tracked.</Typography>
          </Box>
          <Box component="form" onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Mail fontSize="small" /></InputAdornment> } }} />
            <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Lock fontSize="small" /></InputAdornment> } }} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button variant="contained" type="submit" disabled={busy} fullWidth size="large" sx={{ mt: 1, borderRadius: 6 }}>
              {busy ? <CircularProgress size={20} color="inherit" /> : mode === 'in' ? 'Sign in' : 'Create account'}
            </Button>
            <Button variant="text" onClick={() => setMode(mode === 'in' ? 'up' : 'in')} fullWidth>
              {mode === 'in' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
