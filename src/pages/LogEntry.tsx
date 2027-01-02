import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveDailyLog, getDailyLog, saveFlag, getPlan } from '../lib/db'
import { refreshRiskFor } from '../lib/riskSync'
import { evaluateDay, todayKey } from '../lib/twin'
import { createVoiceRecognizer, isVoiceSupported } from '../lib/voice'
import type { DailyLog } from '../types'
import { Box, Card, CardContent, TextField, Button, Typography, Slider, Select, MenuItem, FormControl, InputLabel, Alert, CircularProgress } from '@mui/material'
import { Mic, MicOff, Save, Favorite, Medication, NightsStay, DirectionsWalk, Restaurant, SentimentSatisfied } from '@mui/icons-material'

const LANGUAGES = [
  { code: 'en-US', label: 'English' },
  { code: 'es-ES', label: 'Español' },
  { code: 'fr-FR', label: 'Français' },
  { code: 'hi-IN', label: 'Hindi' },
]

export default function LogEntry() {
  const nav = useNavigate()
  const today = todayKey()
  const [healthScore, setHealthScore] = useState(75)
  const [medAdherence, setMedAdherence] = useState(100)
  const [pain, setPain] = useState(2)
  const [sleepHours, setSleepHours] = useState(7)
  const [steps, setSteps] = useState(5000)
  const [mealsCount, setMealsCount] = useState(3)
  const [moodScore, setMoodScore] = useState(7)
  const [mood, setMood] = useState('good')
  const [notes, setNotes] = useState('')
  const [lang, setLang] = useState('en-US')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getDailyLog(today).then((log) => {
      if (log) {
        setHealthScore(log.healthScore); setMedAdherence(log.medAdherence); setPain(log.pain)
        setSleepHours(log.sleepHours); setSteps(log.steps); setMealsCount(log.mealsCount)
        setMoodScore(log.moodScore); setMood(log.mood); setNotes(log.notes ?? '')
      }
    })
  }, [today])

  function toggleVoice() {
    if (!isVoiceSupported()) { setError('Voice input not supported in this browser.'); return }
    const rec = createVoiceRecognizer(lang, (text, isFinal) => {
      if (isFinal) setNotes((n) => (n ? n + ' ' : '') + text)
    }, (m) => setError(m))
    if (listening) { rec.stop(); setListening(false) }
    else { rec.start(); setListening(true); setTimeout(() => { rec.stop(); setListening(false) }, 15000) }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      const log: DailyLog = { date: today, healthScore, medAdherence, pain, sleepHours, steps, mealsCount, moodScore, mood, notes, loggedAt: new Date().toISOString() }
      await saveDailyLog(log)
      const plan = await getPlan()
      if (plan) {
        const flags = evaluateDay(log, plan)
        await Promise.all(flags.map((f) => saveFlag(f)))
      }
      await refreshRiskFor(today)
      nav('/')
    } catch (err: any) {
      setError(err?.message ?? 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', p: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>Daily log</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{today}</Typography>
      <Card>
        <CardContent>
          <Box component="form" onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}><Favorite fontSize="small" /> Health score: {healthScore}</Typography>
              <Slider value={healthScore} onChange={(_, v) => setHealthScore(v as number)} min={0} max={100} />
            </Box>
            <TextField label="Medication adherence (%)" type="number" value={medAdherence} onChange={(e) => setMedAdherence(+e.target.value)}
              slotProps={{ input: { startAdornment: <Medication fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
            <Box>
              <Typography variant="body2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}><Favorite fontSize="small" /> Pain level: {pain}</Typography>
              <Slider value={pain} onChange={(_, v) => setPain(v as number)} min={0} max={10} />
            </Box>
            <TextField label="Sleep (hours)" type="number" value={sleepHours} onChange={(e) => setSleepHours(+e.target.value)}
              slotProps={{ input: { startAdornment: <NightsStay fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
            <TextField label="Steps" type="number" value={steps} onChange={(e) => setSteps(+e.target.value)}
              slotProps={{ input: { startAdornment: <DirectionsWalk fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
            <TextField label="Meals" type="number" value={mealsCount} onChange={(e) => setMealsCount(+e.target.value)}
              slotProps={{ input: { startAdornment: <Restaurant fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
            <Box>
              <Typography variant="body2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}><SentimentSatisfied fontSize="small" /> Mood score: {moodScore}</Typography>
              <Slider value={moodScore} onChange={(_, v) => setMoodScore(v as number)} min={0} max={10} />
            </Box>
            <FormControl fullWidth>
              <InputLabel>Mood</InputLabel>
              <Select value={mood} label="Mood" onChange={(e) => setMood(e.target.value)}>
                <MenuItem value="great">Great</MenuItem>
                <MenuItem value="good">Good</MenuItem>
                <MenuItem value="okay">Okay</MenuItem>
                <MenuItem value="low">Low</MenuItem>
                <MenuItem value="bad">Bad</MenuItem>
              </Select>
            </FormControl>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <FormControl sx={{ minWidth: 120 }}>
                <InputLabel>Lang</InputLabel>
                <Select value={lang} label="Lang" onChange={(e) => setLang(e.target.value)}>
                  {LANGUAGES.map((l) => <MenuItem key={l.code} value={l.code}>{l.label}</MenuItem>)}
                </Select>
              </FormControl>
              <Button variant={listening ? 'contained' : 'outlined'} color={listening ? 'error' : 'primary'} onClick={toggleVoice} sx={{ flex: 1, borderRadius: 6 }}>
                {listening ? <><MicOff sx={{ mr: 1 }} /> Stop voice</> : <><Mic sx={{ mr: 1 }} /> Voice input</>}
              </Button>
            </Box>
            <TextField label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} multiline rows={4} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button variant="contained" type="submit" disabled={busy} fullWidth size="large" sx={{ borderRadius: 6 }}>
              {busy ? <CircularProgress size={20} color="inherit" /> : <><Save sx={{ mr: 1 }} /> Save daily log</>}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
