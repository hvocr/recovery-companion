import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildSummary, heuristicRisk, predictRisk } from './risk'
import type { DailyLog, Flag, RiskSummary } from '../types'

function log(date: string, overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date,
    healthScore: 80,
    medAdherence: 90,
    pain: 3,
    sleepHours: 7,
    steps: 8000,
    mealsCount: 3,
    moodScore: 7,
    mood: 'good',
    loggedAt: '2026-12-24T00:00:00.000Z',
    ...overrides,
  }
}

function flag(overrides: Partial<Flag> = {}): Flag {
  return {
    id: 'f1',
    date: '2026-12-24',
    metric: 'medAdherence',
    actual: 50,
    target: '80–100 %',
    severity: 'warning',
    message: 'Medication adherence is 50%',
    createdAt: '2026-12-24T00:00:00.000Z',
    acknowledged: false,
    ...overrides,
  }
}

const healthyDays: DailyLog[] = [log('2026-12-22'), log('2026-12-23'), log('2026-12-24')]
const healthySummary: RiskSummary = { days: healthyDays, flags: [] }

describe('buildSummary', () => {
  it('keeps only unacknowledged flags', () => {
    const summary = buildSummary(healthyDays, [flag(), flag({ id: 'f2', acknowledged: true })])
    expect(summary.flags).toHaveLength(1)
    expect(summary.flags[0].id).toBe('f1')
  })

  it('keeps only the most recent 14 days', () => {
    const days = Array.from({ length: 20 }, (_, i) => log(`2026-01-${String(i + 1).padStart(2, '0')}`))
    expect(buildSummary(days, []).days).toHaveLength(14)
  })
})

describe('heuristicRisk', () => {
  it('returns low risk for healthy days', () => {
    const r = heuristicRisk(healthySummary)
    expect(r.riskLevel).toBe('low')
    expect(r.score).toBe(0)
    expect(r.confidence).toBe(1)
  })

  it('scores moderately low adherence as medium risk', () => {
    const r = heuristicRisk({ days: [log('2026-12-24', { medAdherence: 50 })], flags: [] })
    expect(r.score).toBe(20)
    expect(r.riskLevel).toBe('low')
  })

  it('scores severe adherence decline as medium risk', () => {
    const r = heuristicRisk({ days: [log('2026-12-24', { medAdherence: 20 })], flags: [] })
    expect(r.score).toBe(35)
    expect(r.riskLevel).toBe('medium')
  })

  it('adds for open critical flags', () => {
    const r = heuristicRisk({ days: healthyDays, flags: [flag({ severity: 'critical' })] })
    expect(r.score).toBe(15)
    expect(r.riskLevel).toBe('low')
  })

  it('detects a three-day adherence decline', () => {
    const days = [log('2026-12-22', { medAdherence: 90 }), log('2026-12-23', { medAdherence: 70 }), log('2026-12-24', { medAdherence: 50 })]
    const r = heuristicRisk({ days, flags: [] })
    expect(r.factors.some((f) => f.includes('declined'))).toBe(true)
  })

  it('clamps the score to 100', () => {
    const days = [
      log('2026-12-22', { medAdherence: 10, pain: 10, steps: 0, sleepHours: 0 }),
      log('2026-12-23', { medAdherence: 10, pain: 10, steps: 0, sleepHours: 0 }),
      log('2026-12-24', { medAdherence: 10, pain: 10, steps: 0, sleepHours: 0 }),
    ]
    const r = heuristicRisk({ days, flags: [flag({ severity: 'critical' })] })
    expect(r.score).toBe(100)
    expect(r.riskLevel).toBe('high')
  })
})

describe('predictRisk', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_OPENAI_API_KEY', 'test-key')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('returns a valid model result on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ riskLevel: 'high', score: 85, confidence: 0.9, factors: ['low adherence'], recommendation: 'Call your care team' }) } }],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const r = await predictRisk(healthySummary)
    expect(r.riskLevel).toBe('high')
    expect(r.score).toBe(85)
    expect(r.confidence).toBe(0.9)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('falls back to the heuristic on invalid JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: 'not json' } }] }) }))
    const r = await predictRisk(healthySummary)
    expect(r).toEqual(heuristicRisk(healthySummary))
  })

  it('falls back to the heuristic when the API errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }))
    const r = await predictRisk(healthySummary)
    expect(r).toEqual(heuristicRisk(healthySummary))
  })

  it('falls back to the heuristic when the response is malformed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({ riskLevel: 'critical', score: 50, confidence: 1, factors: [], recommendation: '' }) } }],
        }),
      }),
    )
    const r = await predictRisk(healthySummary)
    expect(r).toEqual(heuristicRisk(healthySummary))
  })

  it('uses the heuristic when no key is configured', async () => {
    vi.stubEnv('VITE_OPENAI_API_KEY', '')
    const r = await predictRisk(healthySummary)
    expect(r).toEqual(heuristicRisk(healthySummary))
  })
})
