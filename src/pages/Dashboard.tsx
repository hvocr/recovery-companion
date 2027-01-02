import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { getProfile, getRecentDays, getFlags, getRisk, acknowledgeFlag } from '../lib/db'
import { refreshRiskFor } from '../lib/riskSync'
import { todayKey } from '../lib/twin'
import type { Flag, RiskResult } from '../types'
import { Box, Card, Typography, Button, Grid, List, ListItem, ListItemText, IconButton, CircularProgress, Chip, LinearProgress } from '@mui/material'
import { Favorite, Logout, Add, QrCodeScanner, TrackChanges, Warning, CheckCircle, TrendingUp, Refresh } from '@mui/icons-material'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts'

export default function Dashboard() {
  const nav = useNavigate()
  const [profileName, setProfileName] = useState('')
  const [onboarded, setOnboarded] = useState(true)
  const [days, setDays] = useState<Awaited<ReturnType<typeof getRecentDays>>>([])
  const [flags, setFlags] = useState<Flag[]>([])
  const [avgAdherence, setAvgAdherence] = useState(0)
  const [risk, setRisk] = useState<RiskResult | null>(null)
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
      const today = todayKey()
      const cached = await getRisk(today)
      setRisk(cached ?? (await refreshRiskFor(today)))
      setLoading(false)
    }
    load()
  }, [])

  async function refreshRisk() {
    setRisk(await refreshRiskFor(todayKey()))
  }

  async function ack(id: string) {
    await acknowledgeFlag(id)
    setFlags((f) => f.filter((x) => x.id !== id))
  }

  if (!onboarded) {
    return (
      <Box sx={{ maxWidth: 480, mx: 'auto', p: 2, textAlign: 'center', mt: 6 }}>
        <Favorite sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
        <Typography variant="h6" sx={{ mb: 1 }}>Complete onboarding</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Set up your recovery profile to get started.</Typography>
        <Button variant="contained" onClick={() => nav('/onboard')} sx={{ borderRadius: 6 }}>Onboard now</Button>
      </Box>
    )
  }

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>Hi, {profileName || 'there'}</Typography>
          <Typography variant="body2" color="text.secondary">Your recovery overview</Typography>
        </Box>
        <IconButton onClick={async () => { if (auth) await signOut(auth); nav('/login') }} size="small">
          <Logout />
        </IconButton>
      </Box>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 6 }}>
          <Card sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', mb: 0.5 }}>
              <TrendingUp fontSize="small" /><Typography variant="caption">Avg adherence</Typography>
            </Box>
            <Typography variant="h4" color="primary" sx={{ fontWeight: 600 }}>{avgAdherence}%</Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <Card sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', mb: 0.5 }}>
              <CheckCircle fontSize="small" /><Typography variant="caption">Days logged</Typography>
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>{days.length}</Typography>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <Button variant="contained" onClick={() => nav('/log')} startIcon={<Add />} sx={{ flex: 1, borderRadius: 6 }}>Log today</Button>
        <Button variant="outlined" onClick={() => nav('/scan')} startIcon={<QrCodeScanner />} sx={{ flex: 1, borderRadius: 6 }}>Scan</Button>
        <Button variant="outlined" onClick={() => nav('/onboard')} startIcon={<TrackChanges />} sx={{ borderRadius: 6 }} />
      </Box>

      <Card sx={{ mb: 2, p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Warning fontSize="small" color={risk?.riskLevel === 'high' ? 'error' : risk?.riskLevel === 'medium' ? 'warning' : 'success'} />
            <Typography variant="subtitle1" sx={{ fontFamily: "'Fraunces', Georgia, serif" }}>Risk assessment</Typography>
          </Box>
          <IconButton size="small" onClick={refreshRisk} aria-label="Refresh risk assessment">
            <Refresh fontSize="small" />
          </IconButton>
        </Box>
        {risk ? (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Chip label={risk.riskLevel} color={risk.riskLevel === 'high' ? 'error' : risk.riskLevel === 'medium' ? 'warning' : 'success'} size="small" />
              <Typography variant="h4" sx={{ fontWeight: 600 }}>{risk.score}</Typography>
              <Typography variant="caption" color="text.secondary">/100 · confidence {Math.round(risk.confidence * 100)}%</Typography>
            </Box>
            <LinearProgress variant="determinate" value={risk.score} sx={{ mb: 1 }} />
            <Typography variant="body2" sx={{ mb: 1 }}>{risk.recommendation}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Contributing factors</Typography>
            <List dense disablePadding>
              {risk.factors.map((f) => (
                <ListItem key={f} sx={{ px: 0, py: 0.25 }}>
                  <Typography variant="body2">{f}</Typography>
                </ListItem>
              ))}
            </List>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Decision support only — not medical advice.
            </Typography>
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">Computing risk…</Typography>
        )}
      </Card>

      {flags.length > 0 && (
        <Card sx={{ mb: 2, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Warning color="warning" fontSize="small" />
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Open flags ({flags.length})</Typography>
          </Box>
          <List dense disablePadding>
            {flags.slice(0, 5).map((f) => (
              <ListItem key={f.id} sx={{ px: 0, py: 0.5, flexDirection: 'column', alignItems: 'stretch' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{f.message}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">{f.date} · {f.severity}</Typography>
                  <Button size="small" onClick={() => ack(f.id)}>Ack</Button>
                </Box>
              </ListItem>
            ))}
          </List>
        </Card>
      )}

      {chartData.length > 0 && (
        <Card sx={{ mb: 2, p: 2 }}>
          <Typography variant="subtitle1" sx={{ fontFamily: "'Fraunces', Georgia, serif", mb: 1 }}>Medication adherence</Typography>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="med" stroke="#4a5b3d" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {chartData.length > 0 && (
        <Card sx={{ mb: 2, p: 2 }}>
          <Typography variant="subtitle1" sx={{ fontFamily: "'Fraunces', Georgia, serif", mb: 1 }}>Pain level</Typography>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="pain" fill="#b3392e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>Recent days</Typography>
        {days.length === 0 && <Typography variant="body2" color="text.secondary">No logs yet. Tap "Log today" to start.</Typography>}
        <List dense disablePadding>
          {days.map((d) => (
            <ListItem key={d.date} divider>
              <ListItemText primary={d.date} secondary={`med ${d.medAdherence}% · pain ${d.pain}`} />
            </ListItem>
          ))}
        </List>
      </Card>
    </Box>
  )
}
