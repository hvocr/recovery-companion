import type { DailyLog, Flag, OptimalPlan, Profile, RiskResult, ScanLog } from '../types'
import { auth, db } from './firebase'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore'

function uid(): string {
  return auth?.currentUser?.uid ?? ''
}

const NO_DB = !db

export async function getProfile(): Promise<Profile | null> {
  if (NO_DB) return null
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db!, 'profiles', u))
  return snap.exists() ? (snap.data() as Profile) : null
}

export async function saveProfile(profile: Profile): Promise<void> {
  if (NO_DB) return
  const u = uid() || profile.uid
  await setDoc(doc(db!, 'profiles', u), profile, { merge: true })
}

export async function getPlan(): Promise<OptimalPlan | null> {
  if (NO_DB) return null
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db!, 'plans', u))
  return snap.exists() ? (snap.data() as OptimalPlan) : null
}

export async function savePlan(plan: OptimalPlan): Promise<void> {
  if (NO_DB) return
  const u = uid()
  if (!u) return
  await setDoc(doc(db!, 'plans', u), plan, { merge: true })
}

export async function saveDailyLog(log: DailyLog): Promise<void> {
  if (NO_DB) return
  const u = uid()
  if (!u) return
  await setDoc(doc(db!, 'dailyLogs', u, 'days', log.date), log, { merge: true })
}

export async function getDailyLog(date: string): Promise<DailyLog | null> {
  if (NO_DB) return null
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db!, 'dailyLogs', u, 'days', date))
  return snap.exists() ? (snap.data() as DailyLog) : null
}

export async function getRecentDays(limitCount = 30): Promise<DailyLog[]> {
  if (NO_DB) return []
  const u = uid()
  if (!u) return []
  const q = query(collection(db!, 'dailyLogs', u, 'days'), orderBy('date', 'desc'), limit(limitCount))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as DailyLog)
}

export async function saveScan(scan: ScanLog): Promise<void> {
  if (NO_DB) return
  const u = uid()
  if (!u) return
  await setDoc(doc(db!, 'scanLogs', u, 'scans', scan.id), scan, { merge: true })
}

export async function getRecentScans(limitCount = 20): Promise<ScanLog[]> {
  if (NO_DB) return []
  const u = uid()
  if (!u) return []
  const q = query(collection(db!, 'scanLogs', u, 'scans'), orderBy('scannedAt', 'desc'), limit(limitCount))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as ScanLog)
}

export async function saveFlag(flag: Flag): Promise<void> {
  if (NO_DB) return
  const u = uid()
  if (!u) return
  await setDoc(doc(db!, 'flags', u, 'flags', flag.id), flag, { merge: true })
}

export async function getFlags(limitCount = 50): Promise<Flag[]> {
  if (NO_DB) return []
  const u = uid()
  if (!u) return []
  const q = query(collection(db!, 'flags', u, 'flags'), orderBy('createdAt', 'desc'), limit(limitCount))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as Flag)
}

export async function acknowledgeFlag(id: string): Promise<void> {
  if (NO_DB) return
  const u = uid()
  if (!u) return
  const ref = doc(db!, 'flags', u, 'flags', id)
  const snap = await getDoc(ref)
  if (snap.exists()) {
    await setDoc(ref, { ...snap.data(), acknowledged: true }, { merge: true })
  }
}

export async function getRisk(date: string): Promise<RiskResult | null> {
  if (NO_DB) return null
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db!, 'riskDocs', u, 'days', date))
  return snap.exists() ? (snap.data() as RiskResult) : null
}

export async function saveRisk(date: string, result: RiskResult): Promise<void> {
  if (NO_DB) return
  const u = uid()
  if (!u) return
  await setDoc(doc(db!, 'riskDocs', u, 'days', date), { ...result, date, updatedAt: new Date().toISOString() }, { merge: true })
}

export async function ensureRiskFlag(date: string, result: RiskResult): Promise<void> {
  if (result.riskLevel !== 'high') return
  if (NO_DB) return
  const u = uid()
  if (!u) return
  const existing = await getFlags(50)
  if (existing.some((f) => f.metric === 'risk' && f.date === date && !f.acknowledged)) return
  await saveFlag({
    id: crypto.randomUUID(),
    date,
    metric: 'risk',
    actual: result.score,
    target: 'high risk (score >= 60)',
    severity: 'critical',
    message: `Predicted high deterioration risk (score ${result.score}). ${result.recommendation}`,
    createdAt: new Date().toISOString(),
    acknowledged: false,
  })
}
