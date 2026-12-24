import type { DailyLog, Flag, OptimalPlan, Profile, ScanLog } from '../types'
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
  return auth.currentUser?.uid ?? ''
}

export async function getProfile(): Promise<Profile | null> {
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db, 'profiles', u))
  return snap.exists() ? (snap.data() as Profile) : null
}

export async function saveProfile(profile: Profile): Promise<void> {
  const u = uid()
  await setDoc(doc(db, 'profiles', u), profile, { merge: true })
}

export async function getPlan(): Promise<OptimalPlan | null> {
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db, 'plans', u))
  return snap.exists() ? (snap.data() as OptimalPlan) : null
}

export async function savePlan(plan: OptimalPlan): Promise<void> {
  const u = uid()
  await setDoc(doc(db, 'plans', u), plan, { merge: true })
}

export async function saveDailyLog(log: DailyLog): Promise<void> {
  const u = uid()
  await setDoc(doc(db, 'dailyLogs', u, 'days', log.date), log, { merge: true })
}

export async function getDailyLog(date: string): Promise<DailyLog | null> {
  const u = uid()
  if (!u) return null
  const snap = await getDoc(doc(db, 'dailyLogs', u, 'days', date))
  return snap.exists() ? (snap.data() as DailyLog) : null
}

export async function getRecentDays(limitCount = 30): Promise<DailyLog[]> {
  const u = uid()
  if (!u) return []
  const q = query(collection(db, 'dailyLogs', u, 'days'), orderBy('date', 'desc'), limit(limitCount))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as DailyLog)
}

export async function saveScan(scan: ScanLog): Promise<void> {
  const u = uid()
  await setDoc(doc(db, 'scanLogs', u, 'scans', scan.id), scan, { merge: true })
}

export async function getRecentScans(limitCount = 20): Promise<ScanLog[]> {
  const u = uid()
  if (!u) return []
  const q = query(collection(db, 'scanLogs', u, 'scans'), orderBy('scannedAt', 'desc'), limit(limitCount))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as ScanLog)
}

export async function saveFlag(flag: Flag): Promise<void> {
  const u = uid()
  await setDoc(doc(db, 'flags', u, 'flags', flag.id), flag, { merge: true })
}

export async function getFlags(limitCount = 50): Promise<Flag[]> {
  const u = uid()
  if (!u) return []
  const q = query(collection(db, 'flags', u, 'flags'), orderBy('createdAt', 'desc'), limit(limitCount))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as Flag)
}

export async function acknowledgeFlag(id: string): Promise<void> {
  const u = uid()
  const ref = doc(db, 'flags', u, 'flags', id)
  const snap = await getDoc(ref)
  if (snap.exists()) {
    await setDoc(ref, { ...snap.data(), acknowledged: true }, { merge: true })
  }
}
