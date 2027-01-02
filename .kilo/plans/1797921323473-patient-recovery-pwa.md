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

## UI Redesign Iteration: Material Design 3 (MUI)

**User feedback:** Current UI reads as generic. Target: a polished, "Google-style" (Material Design 3 / Material You) look.

### Decisions (resolved)

| Decision | Chosen | Rationale |
|---|---|---|
| Design system | MUI v6 (`@mui/material` + `@mui/icons-material` + `@emotion/react` + `@emotion/styled`) | Canonical React implementation of Material Design; polished, accessible, mobile-first |
| Theme default | Follow system preference (`prefers-color-scheme`), with manual toggle persisted in localStorage | Respects OS setting; user override available in Settings |
| Theme palette | Light + dark, seeded from brand teal `#0e7490`. Primary: `#006874`, onPrimary: `#ffffff`, primaryContainer: `#97f0ff`, onPrimaryContainer: `#001f24`. Secondary: `#4a6267`, tertiary: `#525e7f`. Error: `#ba1a1a`. Surface: `#fafdfd` (light) / `#191c1d` (dark). | Google-standard M3 color system |
| Seed color | Teal `#0e7490` (keep current brand) | User chose to keep existing teal brand |
| Shape | M3 rounded corners: small 8px, medium 12px, large 16px, extra-large 28px | Material 3 shape tokens |
| Elevation | M3 elevation levels 0-5 with tonal surface overlays in dark mode | Material 3 elevation |
| Typography | Roboto (MUI default) with M3 type scale (display, headline, title, body, label) | Google-standard font |
| Layout styling | Drop Tailwind in redesigned pages; use MUI `Box`/`Stack`/`Grid`/`Container` + `sx`. Keep Tailwind only if a page is not yet redesigned. | Single source of truth, no style conflicts |
| Charts | Keep Recharts, restyle with M3 palette tokens and MUI `Paper` wrappers | Already integrated; avoid rework |
| Icons | `@mui/icons-material` (replace lucide-react in redesigned pages) | Consistent with MUI |
| Layout shell | MUI `AppBar` (top, optional) + `BottomNavigation` (mobile, fixed) + `Container` | Material-standard mobile shell |

### M3 specifics

- **Shape tokens**: small 8px (chips, small buttons), medium 12px (cards, text fields), large 16px (dialogs, sheets), extra-large 28px (FABs).
- **Elevation**: use MUI `Paper` elevation 0-3; tonal surface overlays in dark mode via `surfaceContainer` colors.
- **Typography scale**: display (57/45/36), headline (32/28/24), title (22/16/14), body (16/14/12), label (14/12/11) — MUI default Roboto matches.
- **Motion**: MUI default transitions (200ms standard, 300ms emphasized) — no custom animation library needed.
- **Component mapping**:
  - Login: `Card` + `TextField` (email/password) + `Button` (contained, primary) + `Typography`.
  - Onboarding: `Card` + `TextField` + `DatePicker` (or native date input) + `Button`.
  - Dashboard: `AppBar` (title) + `Grid` of `Card` stat tiles + `Paper` chart containers + `List`/`ListItem` for flags and recent days + `BottomNavigation`.
  - LogEntry: `Card` + `Slider` (health, pain, mood) + `TextField` (number) + `Select` (mood) + `Button` (voice) + `TextareaAutosize`.
  - Scanner: `Card` + `Box` (video) + `Button` + `LinearProgress` (identifying).
  - Settings: `Card` + `Switch` (reminder toggle) + `TextField` (hour/minute) + `Snackbar` (status).
- **Theme toggle**: `IconButton` in AppBar with sun/moon icon; persist choice in localStorage; default to `prefers-color-scheme`.

### Tasks

1. Install `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`.
2. Create `src/theme.ts`: M3 theme with `createTheme`, `colorSchemes` (light/dark), seed color `#0e7490`, typography, shape, component overrides (Button, Card, TextField rounding). Export `ThemeProvider` wrapper.
3. Wrap app in `ThemeProvider` + `CssBaseline` in `main.tsx`.
4. Create `src/components/ui.tsx` MUI wrappers (or remove; use MUI directly). Recommended: remove custom wrappers, use MUI components directly with `sx` for one-offs.
5. Redesign pages in order: Login → Onboarding → Dashboard → LogEntry → Scanner → Settings. Each: MUI `Paper`/`Card`, `TextField`, `Button`, `Select`, `Slider`, `AppBar`/`BottomNavigation`, `CircularProgress` for loading, `Snackbar`/`Alert` for errors.
6. Restyle Recharts: pass M3 color tokens to `stroke`/`fill`, wrap in MUI `Paper` with padding.
7. Update `manifest.webmanifest` theme_color to M3 primary.
8. Remove Tailwind from `vite.config.ts` and `index.css` (or keep minimal reset). Drop `tailwindcss`/`@tailwindcss/vite` deps.
9. Code-split heavy pages with `React.lazy` + `Suspense` to offset MUI bundle size.
10. Typecheck + build + visual check on mobile viewport.

### Risks

- Bundle size grows significantly (MUI + Emotion + icons). Mitigate with tree-shaken named imports and `React.lazy` code-splitting.
- Style conflicts if Tailwind remains. Mitigate by removing Tailwind entirely once all pages redesigned.
- Dark/light persistence: store in localStorage, read on init, respect `prefers-color-scheme` as default.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- No Tailwind utility classes remain in redesigned pages.
- Dark/light toggle works and persists across reloads.
- Mobile viewport (≤480px): bottom nav fixed, charts responsive, no horizontal scroll.
- Lighthouse PWA score ≥90.

---

## UI Direction: Hybrid Brand (Ellobo-inspired)

**User feedback:** The current MUI UI still reads generic/templated. User wants a polished "Google/Ellobo" feel and selected the hybrid: warm, editorial, brand-forward moments + clean data-forward dashboard. User chose a warm olive/gold/earth palette with a serif display font and clean sans body, and English UI (voice input stays multilingual).

### Decisions (resolved)

| Decision | Chosen | Rationale |
|---|---|---|
| Brand palette | Warm olive / gold / earth tones. Primary: `#4a5b3d` (olive), `#8a6d3b`-ish gold accent (`#a97a34`), warm off-white paper `#f7f4ec`, deep earth text `#2f2a21`. Dark: deep olive/charcoal `#1e211a` surfaces, warm light text `#efece4`. | Echoes El Lobo's warm, natural, premium feel; distinct from generic clinical teal. |
| Typography | Serif display for headlines/brand moments (`Fraunces` or `DM Serif Display` via @fontsource) + clean sans for body/data (`Manrope` or `Inter` via @fontsource). Data (numbers, tables) stays sans for legibility. | Editorial warmth without sacrificing data legibility. |
| Imagery | No stock patient photos. Use warm CSS gradients, subtle patterns, and simple inline SVG illustrations/icons for hero and empty states. Avoids generic/stigmatizing imagery and keeps bundle small. | Ethical + lightweight; consistent with a data app. |
| Surfaces | Brand/editorial (serif headlines, large type, warm gradients, breathing room, premium pacing) on Login, Onboarding, empty states, and low-stakes moments. Data-forward (dense but legible, sans numerals, cards, charts) on Dashboard and LogEntry. | Matches "hybrid" choice; data must stay legible. |
| Charts | Keep Recharts but re-theme with warm palette (olive primary, gold accent, muted error red). | Consistency with warm palette. |
| Fonts | `Fraunces` (serif display, via @fontsource) + `Manrope` (clean sans body/data, via @fontsource), self-hosted, no runtime Google Fonts. | Editorial warmth + legible data, performance/offline friendly. |

### Tasks

1. Install `@fontsource/fraunces` (or DM Serif Display) and `@fontsource/manrope` (or Inter). Include the weights needed (e.g., Fraunces 400/600, Manrope 400/500/600).
2. Update `src/theme.ts`: apply warm olive/gold/earth palette (light + dark), set serif display for `h1/h2/h3` and sans for `body`, adjust shape/elevation to feel more editorial (slightly larger radii, softer shadows). Keep MUI structure.
3. Apply brand-forward editorial layout on `Login` and `Onboarding`: warm hero area, serif headline, generous spacing, gradient/pattern background, large type. (Reusing current components.)
4. Apply warm surfaces/typography to empty states, celebration/success moments, and Settings; keep Dashboard/LogEntry data-forward with warm surface and sans numerals, serif section titles only.
5. Re-theme Recharts with warm olive/gold/muted-red tokens.
6. Verify dark mode retains a warm (not washed-out) look.
7. Typecheck + build + visual check on mobile; confirm no generic "clinical blue" dominates.

### Risks

- Data legibility on warm backgrounds → ensure sufficient contrast; keep numerals sans and use accessible contrast ratios (test WCAG AA for text).
- Font bundle size / extra FOUT → self-host @fontsource (subset weights), preload critical font.
- Dark warm palette may feel muddy → test contrast and use warm light text rather than pure white.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- Login/Onboarding render in the warm editorial style (serif headings, warm palette, gradient/pattern background).
- Dashboard remains data-forward and legible (sans numerals, charts in warm palette).
- Dark mode has adequate contrast and still reads warm.
- Fonts load offline (self-hosted) and there's no layout shift (font-display/swap configured).
- Mobile viewport looks correct; no horizontal scroll.

---

## AI Feature: Predictive Risk Scoring

**Goal:** Add an AI-driven deterioration-risk assessment that predicts the risk of the patient's status worsening, surfaced on the dashboard with contributing factors and a recommendation — demonstrating LLM analytics, structured output, and a non-LLM fallback.

### Decisions (resolved)

| Decision | Chosen | Rationale |
|---|---|---|
| Model | OpenAI `gpt-4o-mini` via chat completions, structured JSON output | Cheap, fast, reliable structured JSON for this task |
| Input | Recent 14 daily logs (metrics), open flags, and a compact trend summary | Enough context without huge prompts |
| Output schema | `{ riskLevel: 'low'\|'medium'\|'high', score: 0-100, confidence: 0-1, factors: string[], recommendation: string }` | Typed, structured, easy to render; enables automated testing of parsing |
| Trigger | Computed on dashboard load (cached per uid+day in Firestore `riskDocs/{uid}/days/{date}`) | Avoids per-render calls; on app open / after new log |
| Cost control | Cache result per (uid, date); only recompute when a new log is saved or the day changes; respect an optional max calls/day | Minimal API usage |
| Fallback | If no API key / API error / invalid JSON → deterministic heuristic scorer (same schema) using thresholds (e.g., avg adherence, pain trend, low steps, open critical flags) | App always works; LLM is an enhancement not a dependency |
| Where LLM key lives | Currently client-side via `VITE_OPENAI_API_KEY` (as for plan generation). Production note: move to a serverless function to avoid exposing the key | Consistent with existing AI approach; flagged for hardening |
| Where results surface | Dashboard: a "Risk Assessment" card with risk level badge, score, confidence bar, contributing factors, and recommendation. When risk is high, also create a twin flag (reusing the existing `flags/{uid}/flags/{id}` collection, `metric: 'risk'`, severity per level) so it appears in the dashboard's open-flags list and can be acknowledged. | Simple, actionable, and ties AI output into the existing flagging/ack workflow |
| Heuristic spec (fallback) | Start `score = 0`. Add for: avg medAdherence < 60 → +20, < 40 → +35; pain > 7 → +20, > 9 → +30; steps < 1000 → +15; sleep < 4 → +15; any open critical flag → +15; 3-day declining adherence (trend) → +15. Clamp 0-100. riskLevel: high if >= 60, medium if 30-59, low if < 30. confidence = 1.0 (heuristic) | Deterministic, testable, no LLM dependency |

### Tasks

1. Add `src/lib/risk.ts`: `buildSummary(days, flags)` (compact text/JSON), `heuristicRisk(summary)` (deterministic, same schema), and `predictRisk(days, flags)` (calls OpenAI with structured response, parses, validates; falls back to heuristic on failure).
2. Add Firestore helpers: `getRisk(uid, date)`, `saveRisk(uid, date, result)` in `src/lib/db.ts`.
3. Add a `useRisk` hook (or inline in Dashboard): load/cached risk for today or recompute when new log saved; show a new "Risk Assessment" card on Dashboard (badge, score, confidence, factors, recommendation).
4. Wire risk computation into LogEntry submit (after saving a log) and dashboard load (if no cached risk).
5. Tests: unit-test `buildSummary` (non-empty, includes adherence/pain/flags), `heuristicRisk` (deterministic for given inputs), and `predictRisk` with mocked fetch (success path parses JSON; failure path returns heuristic; invalid JSON → heuristic).
6. UI: Risk Assessment card with MUI `Chip`/`LinearProgress`/list; color-coded by risk level; refresh button that bypasses cache.
7. When computed risk is 'high', persist a twin flag (`flags/{uid}/flags/{id}` with `metric: 'risk'`, `severity: 'critical'` for high / `'warning'` otherwise, referencing the risk result). Update LogEntry/dashboard wiring so a newly created flag appears in open flags.
8. Optional: a "why this score" tooltip listing factors; ensure no clinical claims (disclaimer).

### Risks

- LLM key exposed client-side → move to a serverless function (Cloud Function) before production; currently flagged.
- LLM returns malformed JSON → strict parse + schema validation + heuristic fallback (already planned).
- Cost/spam if recomputed often → caching per (uid,date) + optional daily cap.
- Over-trust in AI → show confidence and factors; include a disclaimer that it's decision support, not medical advice.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- Unit tests cover summary builder, heuristic scoring, and predictRisk success/failure/invalid-JSON paths.
- Dashboard shows a risk card with correct schema rendering; clicking refresh recomputes; new log triggers recompute.
- Heuristic path works with no API key (offline/invalid key) and matches expected thresholds.
- When a high/medium risk result is produced, a corresponding flag is created and appears in open flags (and can be acknowledged).
- Manual test: with key present, risk reflects a high-pain/low-adherence day; with key absent, heuristic still renders and flags appropriately.

## Progress (as of 2027-01-02)

- **MUI v3 redesign**: complete (theme, pages, code-splitting, Tailwind removed).
- **Hybrid Brand direction**: complete. Warm olive/gold palette in `src/theme.ts` (light + dark), Fraunces/Manrope self-hosted and wired in `src/main.tsx`, editorial Login/Onboarding, Recharts re-themed to olive `#4a5b3d` / muted red `#b3392e`.
- **AI Predictive Risk Scoring**: implemented.
  - `src/lib/risk.ts`: `buildSummary`, `heuristicRisk` (per spec thresholds, clamped, 1.0 confidence), `predictRisk` (OpenAI `gpt-4o-mini`, `response_format: json_object`, zod-validated, heuristic fallback on missing key/HTTP error/invalid JSON/schema violation).
  - `src/lib/riskSync.ts`: `refreshRiskFor(date)` — loads 14 days + 50 flags, computes, caches in `riskDocs/{uid}/days/{date}`, and creates a `metric: 'risk'` critical flag when high (deduped per date).
  - `src/lib/db.ts`: `getRisk`/`saveRisk`/`ensureRiskFlag`.
  - `src/pages/Dashboard.tsx`: "Risk assessment" card (badge, score/100, confidence, LinearProgress, factors, recommendation, disclaimer, refresh that bypasses cache); loads cached risk or computes on mount.
  - `src/pages/LogEntry.tsx`: recomputes and persists risk for today after saving a log.
  - `src/types.ts`: `FlagMetric = MetricId | 'risk'`, `RiskResult`, `RiskSummary`.
  - `src/lib/risk.test.ts`: 13 tests covering summary filtering/slicing, heuristic thresholds/trend/clamp, and `predictRisk` success + invalid JSON + HTTP error + malformed schema + missing key. Total suite: 22 tests passing.
- Remaining (non-blocking): move `VITE_OPENAI_API_KEY` behind a serverless function before production; code-split the heavy Dashboard/Scanner chunks; verify dark-mode/mobile visually on a device (typecheck/lint/build/tests all pass).
