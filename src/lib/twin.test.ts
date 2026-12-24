import { describe, expect, it } from 'vitest'
import type { DailyLog, OptimalPlan } from '../types'
import { evaluateDay } from './twin'

function log(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: '2026-12-24',
    healthScore: 80,
    medAdherence: 100,
    pain: 2,
    sleepHours: 7,
    steps: 6000,
    mealsCount: 3,
    moodScore: 7,
    mood: 'good',
    loggedAt: new Date().toISOString(),
    ...overrides,
  }
}

function plan(overrides: Partial<OptimalPlan> = {}): OptimalPlan {
  return {
    id: 'plan1',
    condition: 'post-surgery',
    generatedAt: '2026-12-20T00:00:00.000Z',
    source: 'manual',
    targets: [
      { metric: 'medAdherence', label: 'Medication adherence', min: 80, max: 100, unit: '%' },
      { metric: 'pain', label: 'Pain level', min: 0, max: 5, unit: '/10' },
      { metric: 'steps', label: 'Daily steps', min: 3000, max: 12000, unit: '' },
      { metric: 'sleep', label: 'Sleep', min: 6, max: 9, unit: 'h' },
      { metric: 'meals', label: 'Meals', min: 2, max: 4, unit: '' },
      { metric: 'mood', label: 'Mood', min: 5, max: 10, unit: '/10' },
    ],
    ...overrides,
  }
}

describe('evaluateDay', () => {
  it('produces no flags when the day matches the plan', () => {
    expect(evaluateDay(log(), plan())).toEqual([])
  })

  it('flags missed medication adherence as a warning', () => {
    const flags = evaluateDay(log({ medAdherence: 60 }), plan())
    expect(flags).toHaveLength(1)
    expect(flags[0].metric).toBe('medAdherence')
    expect(flags[0].severity).toBe('warning')
  })

  it('flags severe medication non-adherence as critical', () => {
    const flags = evaluateDay(log({ medAdherence: 20 }), plan())
    const f = flags.find((x) => x.metric === 'medAdherence')
    expect(f?.severity).toBe('critical')
  })

  it('flags high pain as a warning', () => {
    const flags = evaluateDay(log({ pain: 7 }), plan())
    const f = flags.find((x) => x.metric === 'pain')
    expect(f?.severity).toBe('warning')
  })

  it('flags severe pain as critical', () => {
    const flags = evaluateDay(log({ pain: 9 }), plan())
    expect(flags.find((x) => x.metric === 'pain')?.severity).toBe('critical')
  })

  it('flags too few steps as critical', () => {
    const flags = evaluateDay(log({ steps: 500 }), plan())
    expect(flags.find((x) => x.metric === 'steps')?.severity).toBe('critical')
  })

  it('flags low mood as critical', () => {
    const flags = evaluateDay(log({ moodScore: 1 }), plan())
    expect(flags.find((x) => x.metric === 'mood')?.severity).toBe('critical')
  })

  it('returns multiple flags when several metrics deviate', () => {
    const flags = evaluateDay(log({ medAdherence: 30, pain: 9, moodScore: 1 }), plan())
    expect(flags.length).toBe(3)
  })

  it('works when the plan has a single target', () => {
    const p = plan({ targets: [plan().targets[0]] })
    expect(evaluateDay(log({ medAdherence: 100 }), p)).toEqual([])
    expect(evaluateDay(log({ medAdherence: 50 }), p)).toHaveLength(1)
  })
})
