# Plan: Patient Recovery PWA

**Location:** `.kilo/plans/1797921323473-patient-recovery-pwa.md`
**Goal:** Mobile-first PWA helping recovering patients log daily status, verify against an optimal recovery plan (digital twin), and view a simple recovery dashboard. Local-first with Firebase auth/sync, near-zero custom API.

---

## Resolved decisions

| Decision | Chosen | Rationale |
|---|---|---|
| Frontend | React + TypeScript + Vite | Mobile-friendly, large PWA/voice/scanning ecosystem |
| Local storage | Dexie.js (IndexedDB) | Offline-first, works without network |
| Backend / auth / sync | Firebase (Auth + Firestore offline persistence + Hosting) | BaaS = minimal custom backend code, built-in offline sync, free tier |
| Voice logging | Web Speech API (browser-native) + manual text fallback | Free, no API key, multilingual (browser/OS dependent); fallback covers iOS Safari |
| Scanning | ZXing barcode scanning (local) | Free, scans medicine/packaged-food barcodes; no vision API |
| Optimal status source | AI-generated plan (OpenAI, gpt-4o-mini) at onboarding only | Generates target values/plan once; daily twin check is deterministic comparison (no daily API cost) |
| Auth model | Firebase Auth accounts + cloud sync | Per user request; enables backup/multi-device/caregiver later |
| Deployment | Firebase Hosting (PWA) | Static hosting, service worker, HTTPS |
| Digital twin cadence | Run on app open / day change (not a cron) | Avoids scheduled-function cost; compares latest daily log vs optimal plan, flags mismatches |

## Data model (Firestore)

- `users/{uid}` — Firebase Auth user
- `profiles/{uid}` — patient profile (name, condition, start date, onboarding answers)
- `optimalPlans/{uid}` — AI-generated target plan: per-metric target ranges (steps, med adherence %, pain/symptom range, meals/day, etc.) + `generatedAt`
- `dailyLogs/{uid}/{date}` — one doc per day: health score, med adherence, feelings/symptoms, voice transcript, scan refs, `loggedAt`
- `scanLogs/{uid}/{scanId}` — barcode scans: type (food/medicine), barcode, product name, `scannedAt`
- `flags/{uid}/{flagId}` — twin mismatch flags: date, metric, actual vs target, severity, `acknowledged`

## Failure modes & mitigations

- Web Speech API unsupported/blocked (esp. iOS Safari) → fall back to manual text input; never block logging.
- Firestore offline-write conflicts → last-write-wins by `loggedAt`/`updatedAt` timestamps; surface sync status in UI.
- LLM API unavailable/rate-limited at onboarding → allow manual target-plan entry as fallback; mark plan as "pending AI."
- Camera/barcode permission denied → allow manual entry of medicine/food name.

## Rollout / migration

- v1: single patient per account, local-first PWA, Firebase sync, AI plan at onboarding, deterministic twin check on app open.
- v2 (out of scope): caregiver/clinician role, Firebase scheduled function for daily twin check, push notifications, food image recognition (vision API).

## Ordered implementation tasks

1. Scaffold repo: React + TS + Vite, Firebase SDK, Dexie.js, ESLint/Prettier, Tailwind CSS (mobile-first).
2. Firebase config + Auth (email/password) + protected routes.
3. Patient onboarding: profile + condition/goals → write `profiles/{uid}`.
4. Daily logging form: health, med adherence, feelings/symptoms; voice input via Web Speech API with text fallback; write `dailyLogs`.
5. Barcode scanner (ZXing) for food/medicine → `scanLogs`, link to daily log.
6. Optimal plan generation: call OpenAI once at onboarding/plan-update → store `optimalPlans/{uid}`; allow manual override.
7. Digital twin: on app open / day change, compare latest `dailyLogs` vs `optimalPlans`, write `flags` for mismatches.
8. Dashboard: recovery trend charts, adherence %, flag list, progress vs plan.
9. PWA: `manifest.json`, service worker (Workbox/Vite PWA plugin), offline caching, install prompt; deploy to Firebase Hosting.
10. Tests (Vitest + React Testing Library) for twin logic, logging, scanning; manual device testing for voice/scanning/PWA install.

## Validation plan

- PWA installs and runs offline on Android + iOS; service worker caches shell.
- Voice logging transcribes in ≥2 languages; text fallback works when mic denied.
- Barcode scan of a medicine/food package creates a `scanLog` and attaches to today's daily log.
- When a daily log deviates from the optimal plan (e.g., med adherence below target), a `flag` is created and shown on the dashboard.
- Dashboard renders adherence %, symptom trend, and open flags.
- `npm run lint` and `npm run typecheck` (tsc --noEmit) pass.

## Open questions (confirm before implementation)

1. **LLM provider:** default OpenAI `gpt-4o-mini` — confirm or swap (Gemini/Claude). API key stored in Firebase Hosting env / runtime config, never committed.
2. **Daily twin trigger:** app-open/day-change (chosen, zero cost) vs Firebase scheduled function (reliable daily but adds backend) — proceeding with app-open.
3. **Condition templates:** ship a small built-in set (post-surgery, cardiac, general) or fully manual targets — proceeding with manual targets + optional template stub.

---

This plan is implementation-ready. No source changes have been made yet.
