# Recovery Companion

A mobile-first PWA that helps recovering patients track their daily status and compare it against an optimal recovery plan ("digital twin"), flagging deviations and surfacing them on a simple dashboard.

## Features

- **Daily logging** — health score, medication adherence, pain, sleep, steps, meals, mood, and notes. Voice-input logging via the browser Web Speech API (multilingual, with a text fallback).
- **Digital twin** — an optimal recovery plan (AI-generated at onboarding, manually overridable) is compared against each day's log; mismatches are flagged as warning/critical.
- **Barcode scanning** — scan medicine or packaged-food barcodes (ZXing, on-device) and attach the scan to the current day.
- **Recovery dashboard** — adherence/symptom trends, plan-vs-actual, and open flags.
- **Local-first + sync** — works offline via Firestore offline persistence; syncs across devices when online.
- **PWA** — installable on Android/iOS, app shell cached by a service worker.

## Tech stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Firebase (Auth, Firestore with offline persistence, Hosting)
- ZXing (barcode scanning) + Web Speech API (voice)
- Vitest for unit tests (twin logic)

## Getting started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a Firebase project, enable **Email/Password** auth and **Firestore**, then create `src/lib/firebase.ts` secrets via env vars (see below) or fill in the config object.
3. Create a Firestore database in production mode; security rules restrict access to the owning user (see `firestore.rules`).
4. Provide env vars (copy `.env.example` to `.env.local`):
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
   - `VITE_OPENAI_API_KEY` (optional — enables AI plan generation; without it a manual template plan is used). **For production, proxy this call through a serverless function to keep the key server-side.**
5. Run the dev server:
   ```bash
   npm run dev
   ```
6. Test and typecheck:
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```

## Data model (Firestore)

- `profiles/{uid}` — patient profile
- `plans/{uid}` — AI/manual optimal plan (targets per metric)
- `dailyLogs/{uid}/days/{yyyy-mm-dd}` — one log per day
- `scanLogs/{uid}/scans/{id}` — barcode scans
- `flags/{uid}/flags/{id}` — twin mismatch flags

## Digital twin

`src/lib/twin.ts` is a pure function: given a `DailyLog` and an `OptimalPlan`, it evaluates every metric against its target range and returns flags (severity is critical for large deviations, warning otherwise). It is unit-tested and does not depend on the network.

## Disclaimer

This app supports — not replaces — professional care. It is not medical advice. Clinicians should review flags. Always follow the care plan provided by your healthcare team.
