import type { DailyLog, Flag, MetricId, OptimalPlan, PlanTarget } from '../types'

const METRIC_VALUE: Record<MetricId, (log: DailyLog) => number> = {
  steps: (l) => l.steps,
  medAdherence: (l) => l.medAdherence,
  pain: (l) => l.pain,
  sleep: (l) => l.sleepHours,
  meals: (l) => l.mealsCount,
  mood: (l) => l.moodScore,
}

const CRITICAL_RULES: Partial<Record<MetricId, (actual: number) => boolean>> = {
  steps: (a) => a < 1000,
  medAdherence: (a) => a < 40,
  pain: (a) => a > 8,
  sleep: (a) => a < 2 || a > 12,
  meals: (a) => a < 1,
  mood: (a) => a < 2,
}

function inRange(t: PlanTarget, actual: number): boolean {
  return actual >= t.min && actual <= t.max
}

export function evaluateDay(log: DailyLog, plan: OptimalPlan): Flag[] {
  const flags: Flag[] = []
  const now = new Date().toISOString()

  for (const target of plan.targets) {
    const actual = METRIC_VALUE[target.metric](log)
    if (inRange(target, actual)) continue

    const critical = CRITICAL_RULES[target.metric]?.(actual) ?? false
    const severity: Flag['severity'] = critical ? 'critical' : 'warning'
    const range = `${target.min}–${target.max} ${target.unit}`.trim()

    flags.push({
      id: crypto.randomUUID(),
      date: log.date,
      metric: target.metric,
      actual,
      target: range,
      severity,
      message: `${target.label} is ${actual}${target.unit} (target ${range})`,
      createdAt: now,
      acknowledged: false,
    })
  }

  return flags
}

export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isSameDay(a: string, b: string): boolean {
  return a === b
}
