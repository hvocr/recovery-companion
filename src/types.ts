export type MetricId = 'steps' | 'medAdherence' | 'pain' | 'sleep' | 'meals' | 'mood'

export interface PlanTarget {
  metric: MetricId
  label: string
  min: number
  max: number
  unit: string
}

export interface OptimalPlan {
  id: string
  condition: string
  targets: PlanTarget[]
  generatedAt: string
  source: 'ai' | 'manual'
}

export interface DailyLog {
  date: string // yyyy-mm-dd
  healthScore: number // 0-100
  medAdherence: number // 0-100
  pain: number // 0-10
  sleepHours: number
  steps: number
  mealsCount: number
  moodScore: number // 0-10
  mood: string
  notes?: string
  voiceTranscript?: string
  loggedAt: string
}

export interface ScanLog {
  id: string
  barcode: string
  type: 'food' | 'medicine'
  productName?: string
  scannedAt: string
}

export type FlagMetric = MetricId | 'risk'

export interface Flag {
  id: string
  date: string
  metric: FlagMetric
  actual: number
  target: string
  severity: 'warning' | 'critical'
  message: string
  createdAt: string
  acknowledged: boolean
}

export interface RiskResult {
  riskLevel: 'low' | 'medium' | 'high'
  score: number
  confidence: number
  factors: string[]
  recommendation: string
}

export interface RiskSummary {
  days: DailyLog[]
  flags: Flag[]
}

export interface Profile {
  uid: string
  displayName: string
  condition: string
  startDate: string
  createdAt: string
  onboarded: boolean
}
