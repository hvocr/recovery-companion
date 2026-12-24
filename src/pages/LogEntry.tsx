import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveDailyLog, getDailyLog, saveFlag } from '../lib/db'
import { evaluateDay, todayKey } from '../lib/twin'
import { getPlan } from '../lib/db'
import { createVoiceRecognizer, isVoiceSupported } from '../lib/voice'
import type { DailyLog } from '../types'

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
        setHealthScore(log.healthScore)
        setMedAdherence(log.medAdherence)
        setPain(log.pain)
        setSleepHours(log.sleepHours)
        setSteps(log.steps)
        setMealsCount(log.mealsCount)
        setMoodScore(log.moodScore)
        setMood(log.mood)
        setNotes(log.notes ?? '')
      }
    })
  }, [today])

  function toggleVoice() {
    if (!isVoiceSupported()) {
      setError('Voice input not supported in this browser.')
      return
    }
    const rec = createVoiceRecognizer(
      lang,
      (text, isFinal) => {
        if (isFinal) setNotes((n) => (n ? n + ' ' : '') + text)
      },
      (m) => setError(m),
    )
    if (listening) {
      rec.stop()
      setListening(false)
    } else {
      rec.start()
      setListening(true)
      setTimeout(() => {
        rec.stop()
        setListening(false)
      }, 15000)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const log: DailyLog = {
        date: today,
        healthScore,
        medAdherence,
        pain,
        sleepHours,
        steps,
        mealsCount,
        moodScore,
        mood,
        notes,
        loggedAt: new Date().toISOString(),
      }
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

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-bold">Daily log — {today}</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="text-sm">Health score (0-100)
          <input type="range" min={0} max={100} value={healthScore} onChange={(e) => setHealthScore(+e.target.value)} className="w-full" />
          <span className="text-xs text-slate-400">{healthScore}</span>
        </label>
        <label className="text-sm">Medication adherence (%)
          <input type="number" min={0} max={100} value={medAdherence} onChange={(e) => setMedAdherence(+e.target.value)} className="w-full rounded bg-slate-800 p-2" />
        </label>
        <label className="text-sm">Pain (0-10)
          <input type="range" min={0} max={10} value={pain} onChange={(e) => setPain(+e.target.value)} className="w-full" />
          <span className="text-xs text-slate-400">{pain}</span>
        </label>
        <label className="text-sm">Sleep (hours)
          <input type="number" step={0.5} value={sleepHours} onChange={(e) => setSleepHours(+e.target.value)} className="w-full rounded bg-slate-800 p-2" />
        </label>
        <label className="text-sm">Steps
          <input type="number" value={steps} onChange={(e) => setSteps(+e.target.value)} className="w-full rounded bg-slate-800 p-2" />
        </label>
        <label className="text-sm">Meals
          <input type="number" value={mealsCount} onChange={(e) => setMealsCount(+e.target.value)} className="w-full rounded bg-slate-800 p-2" />
        </label>
        <label className="text-sm">Mood score (0-10)
          <input type="range" min={0} max={10} value={moodScore} onChange={(e) => setMoodScore(+e.target.value)} className="w-full" />
          <span className="text-xs text-slate-400">{moodScore}</span>
        </label>
        <label className="text-sm">Mood
          <select value={mood} onChange={(e) => setMood(e.target.value)} className="w-full rounded bg-slate-800 p-2">
            <option value="great">Great</option>
            <option value="good">Good</option>
            <option value="okay">Okay</option>
            <option value="low">Low</option>
            <option value="bad">Bad</option>
          </select>
        </label>
        <div className="flex items-center gap-2">
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded bg-slate-800 p-2 text-sm">
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <button type="button" onClick={toggleVoice} className={`rounded p-2 text-sm font-semibold ${listening ? 'bg-red-600' : 'bg-slate-700'}`}>
            {listening ? 'Stop voice' : 'Voice input'}
          </button>
        </div>
        <textarea className="rounded bg-slate-800 p-2" placeholder="Notes / voice transcript" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="rounded bg-cyan-600 p-2 font-semibold" disabled={busy}>
          {busy ? 'Saving…' : 'Save daily log'}
        </button>
      </form>
    </div>
  )
}
