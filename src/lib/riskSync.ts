import { ensureRiskFlag, getFlags, getRecentDays, saveRisk } from './db'
import { buildSummary, predictRisk } from './risk'
import type { RiskResult } from '../types'

export async function refreshRiskFor(date: string): Promise<RiskResult> {
  const [days, flags] = await Promise.all([getRecentDays(14), getFlags(50)])
  const open = flags.filter((f) => !f.acknowledged)
  const risk = await predictRisk(buildSummary(days, open))
  await saveRisk(date, risk)
  if (risk.riskLevel === 'high') await ensureRiskFlag(date, risk)
  return risk
}
