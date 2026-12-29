# iLyte Frontend — Rewired to the Real Backend

This project was originally scaffolded against a mocked, placeholder API
(login by meter-number + PIN, a single meter per user, no P2P transfers,
no merchants, no outage radar). It's now wired to the real iLyte
FastAPI backend (see the `ilyte_backend` project) end-to-end, and
verified against a live instance of it.

## What changed

- **`lib/api-client-react`** — the generated API client
  (`src/generated/`) was completely regenerated from the real backend's
  OpenAPI spec using orval (`orval.config.ts`). To regenerate again
  after a backend change: start the backend, then run
  ```bash
  curl http://127.0.0.1:8000/openapi.json -o lib/api-client-react/openapi.json
  cd lib/api-client-react && npx orval --config orval.config.ts && npx tsc -p tsconfig.json
  ```
  (The final `tsc` step rebuilds `dist/` — the app imports compiled
  declarations, not the TS source directly.)

- **`custom-fetch.ts`** — added automatic access-token refresh: a 401
  response triggers the registered `UnauthorizedHandler` (wired up in
  `AuthContext`) to exchange the refresh token for a new pair, then
  retries the original request once. Concurrent 401s share a single
  in-flight refresh instead of each triggering their own.

- **`AuthContext.tsx`** — rewritten for real email/password auth with
  JWT access + refresh tokens (the backend's tokens are short-lived —
  30 min — so refreshing matters). Refresh token persists in
  `localStorage`; access token is memory-only and re-established via
  refresh on page load.

- **`MeterContext.tsx`** (new) — the real backend supports multiple
  meters per user; this tracks which one is "active" client-side
  (persisted in `localStorage`) since the UI still shows one meter at
  a time.

- **Every page was rewritten** against real endpoints: `Login`,
  `SignUp` (now real signup fields — the old version's "scan your
  meter" flow doesn't correspond to anything in the real backend;
  meter linking now happens in `MyMeters` after signup), `MyMeters`
  (real linking + switching), `Dashboard`, `MeterInfo`, `BuyUnits`
  (dropped the old fixed service-fee math — the real backend doesn't
  charge one), `Wallet` (now also has **P2P transfer** and **merchant
  payment** UI, which didn't exist in the original app), `Transactions`
  (client-side pagination — the real endpoint returns the full list),
  and `GridStatus` (now a real crowdsourced outage reporter against
  `/outages`, replacing static mock data entirely).

- **`main.tsx`** — now calls `setBaseUrl()` from `VITE_API_BASE_URL` if
  set, so the client can point at a backend on a different origin
  during local development. See `.env.example`.

- **`tsconfig.base.json`** — this workspace-root file was missing from
  the original upload entirely; reconstructed it so the TypeScript
  project references resolve.

## Verification performed

- Full `tsc --noEmit` across the app: **zero errors**.
- Full `vite build` production build: **succeeds** (2,137 modules,
  no errors — one benign chunk-size warning, normal for a
  shadcn/radix-heavy app).
- End-to-end smoke test against a live backend instance, mirroring the
  exact call sequence each page makes: signup → login → getCurrentUser
  → listMeters → linkMeter → deposit → purchaseToken → getMeterStatus
  → listTransactions → reportOutage → getAreaOutageSummary. Every
  response shape matched what the rewritten pages expect.

## Setup

```bash
pnpm install
pnpm approve-builds   # first time only, for esbuild's postinstall

# Point the client at your backend for local dev:
cp artifacts/meter-app/.env.example artifacts/meter-app/.env.local
# edit VITE_API_BASE_URL if the backend isn't on 127.0.0.1:8000

cd lib/api-client-react && npx tsc -p tsconfig.json && cd ../..
cd artifacts/meter-app && pnpm dev
```

The backend must be running separately (see `ilyte_backend/README.md`).
It now has CORS middleware configured (`CORS_ALLOWED_ORIGINS` env var,
defaults to the frontend's local dev server on port 5173) — verified
with a real preflight request during this integration.

## What's since been added

- **Idempotency-key wiring** (`src/lib/idempotent-mutations.ts`) — every
  money-moving mutation (deposit, transfer, merchant payment, token
  purchase) now sends a fresh `Idempotency-Key` header per submission,
  generated inside the mutation function itself (not at render time),
  so a network retry of the same attempt reuses the same key while a
  genuinely new submission gets a new one. Verified against a live
  backend: two separate submissions produce two separate transactions;
  two calls sharing a key are deduped into one.
- **Merchant onboarding** (`src/pages/Merchant.tsx`, new route
  `/merchant`, linked from the Wallet page's "Pay a Merchant" card) —
  users can now create a merchant profile and see their shareable
  merchant ID, in addition to the existing ability to pay one. This
  required adding a `GET /merchants/me` endpoint to the backend (there
  was previously no way to fetch your own profile after creating it,
  which would have broken on every page reload) — registered *before*
  `/{merchant_id}` deliberately, since FastAPI matches routes in
  registration order and a route defined the other way around would
  have swallowed `/me` as `merchant_id="me"`. Verified end-to-end
  against a live backend: signup → confirm 404 with no profile →
  create profile → confirm it persists → a second user pays it →
  payment lands in the merchant's own wallet (no separate merchant
  wallet — it's the same balance shown on the Wallet page).

## Real-browser QA pass (Playwright) + automated tests

A full Playwright session (real Chromium, not just curl/typecheck) was
run against the live app + live backend together, clicking through
every flow: signup, meter linking, dashboard, wallet funding, buying
units, transaction history, outage reporting, and merchant onboarding.
This found two real bugs, both fixed:

- **Auth stale-closure bug** (`AuthContext.tsx`): right after login,
  the app's first `getCurrentUser()` call could fire with the *old*
  access token because the token-getter was re-registered via a
  `useEffect` keyed on React state, which hadn't caught up yet. It
  "worked" — the auto-refresh-on-401 handler silently papered over it —
  but did an unnecessary extra network round-trip on every single
  login. Fixed by reading the token from a `useRef` (updated
  synchronously) instead of relying on effect timing. There's now a
  dedicated regression test for this exact bug (see below).
- **Misleading landing-page copy** (`Landing.tsx`): the public
  marketing page described funding your wallet via bank transfer to a
  virtual account number derived from your meter number — a mechanism
  that was never built. The real app funds the wallet with a "Fund
  Wallet" button. Rewrote the "How it works" steps and a whole
  explainer section to match what the app actually does.

**Automated frontend tests** now exist (Vitest + Testing Library):

```bash
cd artifacts/meter-app
pnpm test        # run once
pnpm test:watch  # watch mode
```

22 tests across 4 files: `AuthContext` (including the stale-closure
regression test above), `MeterContext`, `idempotent-mutations` (proves
separate submissions get separate idempotency keys and the shape sent
to the backend is correct), and `SignUp` form validation. Fixing the
`SignUp` tests surfaced a small real gap along the way: the password
and confirm-password fields in `SignUp.tsx` had `<Label>`s that weren't
programmatically associated with their `<Input>`s (no matching
`id`/`htmlFor`) — harmless visually, but a real accessibility gap
(screen readers wouldn't announce the field labels correctly). Fixed
by adding proper `id`/`htmlFor` pairs across the whole form.

## Known gaps / next steps

- No Playwright/E2E tests wired into an automated suite — the browser
  QA pass above was run manually as ad-hoc scripts, not committed as a
  repeatable test file. Worth formalizing if this keeps changing.
- No CI pipeline running `pnpm test` / `pytest` automatically on push.
- The chunk-size build warning is worth addressing eventually with
  route-based code splitting, but doesn't block anything working.
- Not yet deployed anywhere — this all currently only runs locally /
  in a sandbox.
