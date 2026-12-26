import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveDailyLog, getDailyLog, saveFlag, getPlan } from '../lib/db'
import { evaluateDay, todayKey } from '../lib/twin'
import { createVoiceRecognizer, isVoiceSupported } from '../lib/voice'
import type { DailyLog } from '../types'
import { Card, Button, Input, Textarea, Select, PageHeader } from '../components/ui'
import { Mic, MicOff, Save, Heart, Pill, Moon, Footprints, Utensils, Smile } from 'lucide-react'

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
    else {
      rec.start(); setListening(true)
      setTimeout(() => { rec.stop(); setListening(false) }, 15000)
    }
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
      nav('/')
    } catch (err: any) {
      setError(err?.message ?? 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  const slider = (label: string, icon: React.ReactNode, value: number, set: (n: number) => void, min: number, max: number) => (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm text-slate-300">
        <span className="flex items-center gap-2">{icon}{label}</span>
        <span className="font-semibold text-cyan-400">{value}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => set(+e.target.value)} className="w-full accent-cyan-500" />
    </div>
  )

  return (
    <div className="mx-auto max-w-md p-5">
      <PageHeader title="Daily log" subtitle={today} />
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {slider('Health score', <Heart size={14} />, healthScore, setHealthScore, 0, 100)}
          <div>
            <label className="label"><Pill size={14} className="inline mr-1" />Medication adherence (%)</label>
            <Input type="number" min={0} max={100} value={medAdherence} onChange={(e) => setMedAdherence(+e.target.value)} />
          </div>
          {slider('Pain level', <Heart size={14} />, pain, setPain, 0, 10)}
          <div>
            <label className="label"><Moon size={14} className="inline mr-1" />Sleep (hours)</label>
            <Input type="number" step={0.5} value={sleepHours} onChange={(e) => setSleepHours(+e.target.value)} />
          </div>
          <div>
            <label className="label"><Footprints size={14} className="inline mr-1" />Steps</label>
            <Input type="number" value={steps} onChange={(e) => setSteps(+e.target.value)} />
          </div>
          <div>
            <label className="label"><Utensils size={14} className="inline mr-1" />Meals</label>
            <Input type="number" value={mealsCount} onChange={(e) => setMealsCount(+e.target.value)} />
          </div>
          {slider('Mood score', <Smile size={14} />, moodScore, setMoodScore, 0, 10)}
          <div>
            <label className="label">Mood</label>
            <Select value={mood} onChange={(e) => setMood(e.target.value)}>
              <option value="great">Great</option>
              <option value="good">Good</option>
              <option value="okay">Okay</option>
              <option value="low">Low</option>
              <option value="bad">Bad</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Select value={lang} onChange={(e) => setLang(e.target.value)} className="w-32">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </Select>
            <Button type="button" variant={listening ? 'danger' : 'ghost'} onClick={toggleVoice} className="flex-1">
              {listening ? <><MicOff size={16} /> Stop voice</> : <><Mic size={16} /> Voice input</>}
            </Button>
          </div>
          <div>
            <label className="label">Notes</label>
            <Textarea placeholder="Notes / voice transcript" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            <Save size={16} /> {busy ? 'Saving…' : 'Save daily log'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
