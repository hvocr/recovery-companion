import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { saveProfile, savePlan } from '../lib/db'
import { generateOptimalPlan } from '../lib/ai'
import type { Profile } from '../types'
import { Box, Card, CardContent, TextField, Button, Typography, Alert, CircularProgress } from '@mui/material'
import { Person, MedicalServices, Event, Flag } from '@mui/icons-material'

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
    setBusy(true); setError(null)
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
    <Box sx={{ maxWidth: 520, mx: 'auto', p: 2, backgroundImage: 'radial-gradient(800px 400px at 100% 0%, rgba(169,122,52,0.14), transparent 60%)' }}>
      <Typography variant="h4" sx={{ fontFamily: "'Fraunces', Georgia, serif", mb: 0.5 }}>Welcome</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Let's set up your recovery plan — it only takes a moment.</Typography>
      <Card>
        <CardContent>
          <Box component="form" onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Your name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required
              slotProps={{ input: { startAdornment: <Person fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
            <TextField label="Condition" value={condition} onChange={(e) => setCondition(e.target.value)} required
              slotProps={{ input: { startAdornment: <MedicalServices fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
            <TextField label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required
              slotProps={{ input: { startAdornment: <Event fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }, inputLabel: { shrink: true } }} />
            <TextField label="Recovery goals" value={goals} onChange={(e) => setGoals(e.target.value)} multiline rows={3}
              slotProps={{ input: { startAdornment: <Flag fontSize="small" sx={{ mr: 1, color: 'text.secondary', alignSelf: 'flex-start', mt: 1 }} /> } }} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button variant="contained" type="submit" disabled={busy} fullWidth size="large" sx={{ borderRadius: 6, mt: 1 }}>
              {busy ? <CircularProgress size={20} color="inherit" /> : 'Save and continue'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
