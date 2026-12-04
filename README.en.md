# Jiwei (积微)

[![CI](https://github.com/Yql4886/jiwei/actions/workflows/ci.yml/badge.svg)](https://github.com/Yql4886/jiwei/actions/workflows/ci.yml)

> *"Ji wei zhe su cheng"* — 「能积微者速成」, from Xunzi: **whoever accumulates the small things succeeds fast.**

**An offline-first personal productivity app**: focus timer (pomodoro), habit check-ins, outdoor running, and English exam prep
(dictionary / CET / authentic IELTS papers).

The web build and the Android app **share one backend**; the phone never needs a server, works fully offline, and keeps all data on-device.

`Stack: React 18 + Express + PGlite` ｜ `Mobile: Capacitor 8 + PGlite inside WebView`

<p align="center">
  <img src="docs/readme/01-today.png" width="150" alt="Today" />
  <img src="docs/readme/02-timer.png" width="150" alt="Focus timer" />
  <img src="docs/readme/03-run.png" width="150" alt="Run detail" />
  <img src="docs/readme/04-ielts-score.png" width="150" alt="IELTS scoring" />
  <img src="docs/readme/05-ielts-books.png" width="150" alt="Listening library" />
  <img src="docs/readme/06-stats.png" width="150" alt="Stats heatmap" />
</p>

---

## The three hard parts

**1. Two form factors, one API — 47 handlers reused verbatim.**
Express depends on Node's `http`/stream/net, so it cannot run inside a WebView. Instead of rewriting the whole data layer for offline use,
I wrote a tiny Express-compatible layer (`server/src/inapp/express-shim.ts`) so that all **47 route handlers run unchanged** in Node *and*
inside the phone. Mount order lives in one place (`mountApi()`), so the two builds cannot drift. Cost: ~14 MB of PGlite in the WebView.
Benefit: the "works on desktop, missing endpoints on the phone" class of bug cannot happen.

**2. The timer is driven by timestamps, not by timers.**
On a real device the countdown got stuck at `00:00`, and finishing produced no sound/notification. Root cause: "completion" was an action
inside a timer callback. Rebuilt as **`endsAtMs` + idempotent `reconcile()` + `elapsedRealtime()` monotonic clock + exact alarms**:
close the page, lock the screen, change the system clock — the session still settles exactly once, computed from its start time.
Backed by 22 state-machine assertions.

**3. 1.4 GB of audio kept out of the APK.**
IELTS listening audio ships neither in the repo nor in the app: per-book download → native unzip into app-private storage →
staging + atomic rename → reconciliation on launch. APK went from **123 MB to 61 MB**, while all 72 papers (Cambridge 4–21, 18 books)
stay fully scoreable, with three guardrails around the answer keys.

## Architecture

```mermaid
flowchart LR
  subgraph W["Web / production (single port 3000)"]
    W1["React 18 SPA"] -->|"fetch /api/*"| W2["Express + TypeScript"]
    W2 --> W3[("PGlite<br/>server/data")]
  end
  subgraph A["Android app (VITE_INAPP=true)"]
    A1["same page code"] --> A2["localTransport<br/>(dynamic import)"]
    A2 --> A3["express-shim<br/>47 handlers, unchanged"]
    A3 --> A4[("PGlite WASM<br/>IndexedDB idb://jiwei")]
  end
```

The only seam is `client/src/api.ts` (`ApiTransport`). `VITE_INAPP` is a compile-time constant, so the web bundle tree-shakes the
entire in-app backend away. The client never imports server sources (that would pull the server into a DOM-environment `tsc` check);
it uses a hand-written contract (`backend-contract.d.ts`) plus `tsconfig` paths, resolved to the real implementation by a Vite alias.

## Measured

Full table, commands and "not measured yet" list: **[docs/benchmarks.md](docs/benchmarks.md)**.

| Metric | Value |
| --- | --- |
| Cold start, first frame (OPPO PDVM00, Android 11) | **1.30 s** (median of 3) |
| Server boot → `/api/healthz` 200 | **1.90 s** (incl. PGlite init + migrations) |
| First-screen critical assets (gzip) | **102.8 KB** |
| Web `dist` | 48.67 MB, of which 47.4 MB is on-demand paper-page imagery |
| Android APK | **61.36 MB** (`v1.1`) |
| Tests | **140 passing** (130 server + 10 in-app backend) |
| Typecheck | 0 errors |
| Hand-written source | 24,863 lines / 137 files / 21 pages |

## Run it

```bash
npm run dev        # server :3000 + client :5173 (proxied)
npm run build && npm start   # production, single port 3000
```

The app is **local-only by default**; `LAN_MODE=true` opens it to the LAN (no auth, plain HTTP — trusted networks only).
Android builds need `VITE_INAPP=true` before `scripts/build-apk.ps1`, and the two build forms share `client/dist`:
rebuild without `VITE_INAPP` before running the web form or the smoke test.

## Tests

```bash
npm --prefix server test      # 140 tests
npm run typecheck
powershell -File scripts\smoke.ps1   # 14 production smoke checks; exit code = failures
```

CI runs the same gate: install → build both → typecheck → tests → boot server → health check → smoke.

## Deliberately out of scope

iOS (needs macOS + a developer account) · multi-user / auth · cloud sync · analytics/telemetry · a public demo
(the app has no auth, so a public instance would mean public data). Rationale and the iOS survey live in `docs/`.

## Copyright

The repo contains **no** IELTS audio or PDF originals (ignored in `.gitignore`); the APK ships sample metadata only.
All exam content belongs to its rights holders. This is a personal project, not a commercial distribution.
