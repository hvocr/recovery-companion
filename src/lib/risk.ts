import { z } from 'zod'
import type { DailyLog, Flag, RiskResult, RiskSummary } from '../types'

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions'
const MODEL = 'gpt-4o-mini'
const MAX_DAYS = 14

const riskSchema = z.object({
  riskLevel: z.enum(['low', 'medium', 'high']),
  score: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  factors: z.array(z.string()).min(1),
  recommendation: z.string().min(1),
})

export function buildSummary(days: DailyLog[], flags: Flag[]): RiskSummary {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_DAYS)
  return { days: sorted, flags: flags.filter((f) => !f.acknowledged) }
}

const clampScore = (n: number): number => Math.max(0, Math.min(100, Math.round(n)))

export function heuristicRisk(summary: RiskSummary): RiskResult {
  const days = [...summary.days].sort((a, b) => a.date.localeCompare(b.date))
  const factors: string[] = []
  let score = 0

  if (days.length) {
    const avgAdherence = days.reduce((a, d) => a + d.medAdherence, 0) / days.length
    if (avgAdherence < 40) {
      score += 35
      factors.push(`Average medication adherence is low (${Math.round(avgAdherence)}%)`)
    } else if (avgAdherence < 60) {
      score += 20
      factors.push(`Average medication adherence is below target (${Math.round(avgAdherence)}%)`)
    }

    const avgPain = days.reduce((a, d) => a + d.pain, 0) / days.length
    if (avgPain > 9) {
      score += 30
      factors.push(`Pain is severe on average (${avgPain.toFixed(1)}/10)`)
    } else if (avgPain > 7) {
      score += 20
      factors.push(`Pain is high on average (${avgPain.toFixed(1)}/10)`)
    }

    const lowSteps = days.filter((d) => d.steps < 1000).length
    if (lowSteps > 0) {
      score += 15
      factors.push(`${lowSteps} day(s) with fewer than 1,000 steps`)
    }

    const lowSleep = days.filter((d) => d.sleepHours < 4).length
    if (lowSleep > 0) {
      score += 15
      factors.push(`${lowSleep} day(s) with fewer than 4 hours of sleep`)
    }

    const recent = days.slice(-3)
    const declining = recent.length === 3 && recent[0].medAdherence > recent[1].medAdherence && recent[1].medAdherence > recent[2].medAdherence
    if (declining) {
      score += 15
      factors.push('Medication adherence has declined over the last 3 days')
    }
  }

  if (summary.flags.some((f) => f.severity === 'critical')) {
    score += 15
    factors.push('There are open critical flags')
  }

  score = clampScore(score)
  const riskLevel: RiskResult['riskLevel'] = score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low'

  const recommendation =
    riskLevel === 'high'
      ? "Contact your care team today and review this day's data with them."
      : riskLevel === 'medium'
        ? 'Focus on the contributing factors above and log again tomorrow.'
        : 'Keep up the current routine and continue logging daily.'

  return { riskLevel, score, confidence: 1, factors, recommendation }
}

export async function predictRisk(summary: RiskSummary): Promise<RiskResult> {
  const key = import.meta.env.VITE_OPENAI_API_KEY
  if (!key) return heuristicRisk(summary)

  try {
    const res = await fetch(OPENAI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a clinical deterioration-risk assistant. Given daily recovery metrics and open flags, return JSON with riskLevel (low|medium|high), score (0-100), confidence (0-1), factors (array of short strings), recommendation (short string). Return only JSON.',
          },
          { role: 'user', content: JSON.stringify(summary) },
        ],
      }),
    })
    if (!res.ok) return heuristicRisk(summary)

    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string') return heuristicRisk(summary)

    const parsed = JSON.parse(content.replace(/```json|```/g, '').trim())
    const result = riskSchema.safeParse(parsed)
    if (!result.success) return heuristicRisk(summary)

    return {
      riskLevel: result.data.riskLevel,
      score: result.data.score,
      confidence: result.data.confidence,
      factors: result.data.factors,
      recommendation: result.data.recommendation,
    }
  } catch {
    return heuristicRisk(summary)
  }
}
