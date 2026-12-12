# ViecNgon Autonomous Audit & Verification Plan (Phase 6 -> Phase 10)

> **Goal:** Run **Phase 6 -> Phase 10** continuously (skipping Phase 5) on branch `fix/audit-auth-common-lib`, combining `/ponytail-audit` + safe auto-fixes + build/unit tests + **Playwright E2E** + real-browser **`computer-use`** verification.

---

## 1. Overview & Definition of Done

### 1.1. Auto-fix Policy
- **Fix all `Must fix` items** (bugs, security flaws, data loss, race conditions, runtime crashes, build/typecheck failures).
- **Fix compact/safe `Should fix` items** (obvious dead code, missing edge checks, local React 19 / Tailwind v4 / `credentials: "include"` fixes) — verified with green build & tests.
- **No large architectural refactors:** Log major structural changes or wide module rewrites into `docs/plans/audit-phase-6-to-10-report.md` only.

### 1.2. Cleanup Rules
- **Delete:** `frontend/package-lock.json.bak` (in Phase 6).
- **Keep:** Empty `frontend/src/app/(staff)` folder (reserved for future work).
- **Do not rename:** `backend/src/calender` (avoids unnecessary diff noise).

### 1.3. Phase DoD
1. Audit all scoped files per `/ponytail-audit`.
2. Fix all `Must fix` and safe/compact `Should fix` items.
3. Pass all gates (`tsc --noEmit`, `npm run build`, unit tests; plus Playwright E2E + `computer-use` screenshots for Phases 8–10).
4. Create 1 clean git commit per Phase using Conventional Commits without scopes (`fix:`, `chore:`).

---

## 2. Pre-Flight Setup (5 Antigravity Turbo Steps)

### Step 1 — Git Isolation & Checkpoint
> [!WARNING]
> **Branch mismatch:** Workspace is currently on `abc`, while the target branch is `fix/audit-auth-common-lib`. Sync and switch before launching the agent.

1. Check status and compare branches:
   ```powershell
   git status
   git log -n 3 --oneline abc
   git log -n 3 --oneline fix/audit-auth-common-lib
   ```
2. Switch to target branch (merge `abc` if it holds newer Phase 1–4 commits):
   ```powershell
   git checkout fix/audit-auth-common-lib
   # If needed: git merge abc
   ```
3. Create safety tag:
   ```powershell
   git tag backup/pre-audit-phase-6
   ```
4. **Commit rule:** 1 clean commit per completed Phase. Avoid `git add -A` if unrelated temp files exist.

### Step 2 — Rules, Deny List & Circuit Breaker
- **Strict Deny List** (`Settings -> Agent Settings -> Deny List`):
  - `git push`, `git push --force`, `git reset --hard`
  - `rm -rf`, `Remove-Item -Recurse -Force` (on root or out-of-scope paths)
  - `npx prisma db push --force-reset`, `npx prisma migrate reset`, any production DB `DROP`/`TRUNCATE`
  - Never read, print, or commit secret files (`.env`, `backend/.env`, `backend/.env.docker`, `frontend/.env`).
- **Project Rules (`AGENTS.md`):**
  - `shared/types`: export `type`/`interface` only (**0 runtime exports**).
  - Backend: type-only imports (`TS1272`), `parseSafeDate` for `@db.Date`, truncate bounded strings, `$transaction` for multi-table writes.
  - Frontend: `credentials: "include"` on all `fetch` calls; register keys in `frontend/src/queries/queryKeys.ts`; `next/image` only; Tailwind v4 canonical (`bg-linear-to-*`); no sync `setState` in `useEffect` (React 19).
- **Circuit Breaker:** If the same build/test/runtime error **fails 3 consecutive times**, **STOP immediately** and report root cause to the user.

### Step 3 — Turbo Mode & Windows `computer-use` Setup
1. **Enable Turbo Mode:**
   - IDE: `Settings -> Agent Settings -> Execution Policy -> Turbo` (or Agent Panel toolbar).
   - CLI (if used): `--dangerously-skip-permissions`.
   - Workflow (if packaged): `// turbo` or `// turbo-all`.
2. **Windows `computer-use` Prerequisites:**
   - User must run `C:\Users\Lenovo\AppData\Local\AntigravityComputerUse\Start Computer Use.cmd` on the active desktop before starting.
   - Runtime commands:
     - `C:\Users\Lenovo\AppData\Local\AntigravityComputerUse\cu-node.exe`
     - `C:\Users\Lenovo\AppData\Local\AntigravityComputerUse\cu.mjs`
   - Lifecycle: `ready --apps` (or `ready --launch`) -> `snapshot --image` / `run --images all` -> `end`. Stop and report on `human_start_on_visible_desktop` or `control_reason: escape`.
3. **Port `3001` & Local Server Management:**
   - Before `npm run dev`, run `docker compose ps`. If `viecngon-backend` or `viecngon-cloudflared` is up, stop them:
     ```powershell
     docker compose stop backend cloudflared
     ```
   - Start FE+BE local dev server with `BypassSandbox: true` so desktop browser (`computer-use`) can reach `http://localhost:3000` and `http://localhost:3001`. Record initial Docker state to restore in post-run review.

### Step 4 — Phase Execution Loop
```text
[1. Audit Phase scope] -> [2. Filter Must fix + safe Should fix]
                                  │
       (Clean) ───────────────────┤ (Has fixes)
          │                       ▼
          │               [3. Minimal Ponytail fix]
          ▼                       │
[4. Verify: tsc -> build -> unit test -> Playwright -> computer-use]
          │
   (Fail >= 3x?) ──(Yes)──> [STOP & REPORT]
          │ (No - All Green)
          ▼
[5. Clean git commit -> Next Phase]
```
- **Evidence folder:** Save `computer-use` screenshots to `docs/plans/evidence/phase-8/`, `phase-9/`, `phase-10/` (or Artifact Dir and list exact paths in the final report).

### Step 5 — Post-Run Review Checklist
1. Review diffs: `git log --stat backup/pre-audit-phase-6..HEAD`
2. Inspect `docs/plans/audit-phase-6-to-10-report.md` (fixes, deferred refactors, debt ledger).
3. Inspect all `computer-use` screenshots.
4. Clean up any test DB records, stop local dev servers, and restore Docker if needed:
   ```powershell
   docker compose up -d --build
   ```
5. **Disable Turbo Mode:** Reset `Agent Settings` back to **`Auto`** or **`Request Review`**.

---

## 3. Phase-by-Phase Execution Plan (Phase 6 -> Phase 10)

### Phase 6 — Bootstrap, Middleware, Config & Infra
- **Scope (`@` paths):**
  - `@backend/src/main.ts`
  - `@backend/src/app.module.ts`
  - `@frontend/src/middleware.ts`
  - `@frontend/next.config.ts`
  - `@docker-compose.yml`
  - Delete: `frontend/package-lock.json.bak`
- **Focus:** CORS, `credentials: true`, Global `ValidationPipe`/`ExceptionFilter`, security headers, rate limits, Next.js role guard (`CANDIDATE`, `EMPLOYER`, `ADMIN`), redirect loops, `images.remotePatterns`, Docker env/network isolation.
- **DoD:** Delete `.bak` file; fix all `Must fix` + safe `Should fix`.
- **Verify:**
  ```powershell
  npm run build --workspace=backend
  npx tsc --noEmit -p frontend/tsconfig.json
  npm run build --workspace=frontend
  npm test --workspace=frontend -- src/middleware.test.ts
  ```
- **Commit:** `fix: harden app bootstrap, middleware guards, and deployment config`

---

### Phase 7 — Shared Types, State, Queries & Frontend Hooks
- **Scope (`@` paths):**
  - `@shared/types` (15 files)
  - `@frontend/src/hooks` (74 files)
  - `@frontend/src/queries` (`queryKeys.ts`)
  - `@frontend/src/store`
  - `@frontend/src/utils`
  - `@frontend/src/constants`
- **Focus:** Zero runtime exports in `shared/types`; `credentials: "include"` on every `fetch`; HTTP error handling; `queryKeys.ts` registration & `invalidateQueries` consistency; duplication across `hooks/employer`, `hooks/recruiter`, `hooks/job_application` (merge only if trivial/safe, otherwise defer to report); React 19 hook safety.
- **DoD:** Zero type/contract mismatches, missing credentials, or stale query keys.
- **Verify:**
  ```powershell
  npm run build --workspace=backend
  npx tsc --noEmit -p frontend/tsconfig.json
  npm run build --workspace=frontend
  ```
- **Commit:** `fix: align shared types, query invalidation, and frontend hooks`

---

### Phase 8 — Frontend Routes, Auth, Public & Candidate UI + `computer-use`
- **Split into 2 audit passes:**
  - **8A (Routes, Auth & Public):** `@frontend/src/app` *(keep `(staff)`)*, `@frontend/src/components/auth`, `@frontend/src/components/job`, `@frontend/src/components/job-it`, `@frontend/src/components/company`
  - **8B (Candidate & Portfolio):** `@frontend/src/components/candidate`, `@frontend/src/components/portfolio`, `@frontend/src/components/reviews`
- **Focus:** React 19 rules (no sync `setState` in `useEffect`, no module-var mutation), XSS (`dangerouslySetInnerHTML`, `javascript:` URLs), `next/image`, layout-matched skeletons, all 5 UI states, Tailwind v4 canonical classes.
- **Verify (Build & Playwright E2E):**
  ```powershell
  npx tsc --noEmit -p frontend/tsconfig.json
  npm run build --workspace=frontend
  npx --workspace=frontend playwright test e2e/public-portal-discovery-seo.spec.ts e2e/auth-otp-anti-clone.spec.ts e2e/candidate-journey.spec.ts e2e/cv-identity-mismatch.spec.ts e2e/legal-privacy-and-brand.spec.ts
  ```
- **Verify (`computer-use` on `http://localhost:3000`):**
  1. **Public & Auth:** Home -> job search/filter -> company detail -> unauthenticated access to `/employer` & `/admin` (confirm redirect block) -> login/logout.
  2. **Candidate** *(use seeded account from `backend/prisma/seed.ts`; minimal test records only, clean up after)*: Profile -> CV library -> **AI Consent modal** -> apply flow & interview response view.
  3. Confirm zero console crashes / HTTP `5xx`; save screenshots to `docs/plans/evidence/phase-8/`.
- **Commit:** `fix: resolve React 19, XSS, and UI state issues in public, auth, and candidate views`

---

### Phase 9 — Employer, Admin & Shared UI Kit + `computer-use`
- **Split into 2 audit passes:**
  - **9A (Employer UI — 71 files):** `@frontend/src/components/employer`
  - **9B (Admin & Shared UI — 61 files):** `@frontend/src/components/admin`, `@frontend/src/components/ui`, `@frontend/src/components/common`, `@frontend/src/components/layout`
- **Focus:** Role (`OWNER` vs `HR`) & KYB status gating, inline form validation, double-submit guards (`isPending` + `Loader2` + toast), table/modal state resets (`key` over `useEffect`), listener cleanup, accessibility (labels, focus, Esc).
- **Verify (Build & Playwright E2E):**
  ```powershell
  npx tsc --noEmit -p frontend/tsconfig.json
  npm run build --workspace=frontend
  npx --workspace=frontend playwright test e2e/employer-dashboard-overview.spec.ts e2e/employer-kyb-and-team.spec.ts e2e/employer-multi-hr-permissions.spec.ts e2e/employer-applications-filter.spec.ts e2e/admin-portal-completion.spec.ts e2e/admin-users.spec.ts e2e/admin-jobs.spec.ts e2e/admin-packages.spec.ts
  ```
- **Verify (`computer-use` on `http://localhost:3000`):**
  1. **Employer** *(seeded account, e.g., `hr@codegym.com` from `seed.ts`)*: Dashboard -> KYB status -> draft job create/edit -> applicant filters -> HR team management tab.
  2. **Admin** *(`admin@viecngon.vn` from `seed.ts`)*: Dashboard -> KYB/job moderation -> Users / Packages / Audit Logs management.
  3. Confirm zero console errors / HTTP `5xx`, proper skeletons/empty states; save screenshots to `docs/plans/evidence/phase-9/`.
- **Commit:** `fix: harden employer, admin, and shared UI components with E2E verification`

---

### Phase 10 — Tech Debt (`ponytail-debt`), E2E Audit & Final Report
- **Scope (`@` paths):**
  - Whole repo for `/ponytail-debt` (`shortcut:` / `ponytail:` comments)
  - `@frontend/e2e` (45 files)
- **Focus:** Build Debt Ledger; audit `frontend/e2e` for flaky tests, rigid `waitForTimeout`, brittle selectors, or stale specs after Phases 6–9 (fix clear flakiness/breakage only); run full BE + FE build, full Playwright suite (note any env-dependent specs), and 1 consolidated `computer-use` smoke pass across all 4 roles (screenshots -> `docs/plans/evidence/phase-10/`).
- **Required Output (`docs/plans/audit-phase-6-to-10-report.md`):**
  1. Commit log summary (Phases 6–10).
  2. Fixed `Must fix` & `Should fix` items by Phase.
  3. Deferred architectural / large `Should fix` items.
  4. `/ponytail-debt` Debt Ledger table.
  5. Build, Playwright E2E, and `computer-use` screenshot paths.
- **Commit:** `chore: audit E2E suite, record tech debt ledger, and finalize phase 6-10 report`

---

## 4. Ready-to-Use `/goal` Prompt

> **Pre-flight checklist:**
> 1. On branch `fix/audit-auth-common-lib` with tag `backup/pre-audit-phase-6`.
> 2. `Start Computer Use.cmd` already running on visible Windows desktop.
> 3. **Turbo Mode** enabled and Deny List active (`git push`, `rm -rf`, `prisma db push --force-reset`).

```text
/goal Execute Phases 6 through 10 continuously per @docs/plans/audit-phase-6-to-10.md.

Mandatory rules:
1. Verify current branch is `fix/audit-auth-common-lib` (stop and report if not). Never push, run recursive deletes, reset DB, or read/print `.env` secrets.
2. Run Phases sequentially (6 -> 7 -> 8 -> 9 -> 10). Per Phase:
   - Audit all scoped files per ponytail-audit.
   - Fix all Must fix and safe/compact Should fix items; log large architectural refactors in the final report only.
   - Enforce cleanup rules: delete `frontend/package-lock.json.bak`, keep `frontend/src/app/(staff)`, do not rename `backend/src/calender`.
   - Pass tsc, build, unit tests, and Playwright E2E, then make 1 clean commit (Conventional Commits without scope).
3. Before Phase 8, check `docker compose ps`; if port 3001 is busy, run `docker compose stop backend cloudflared`, start local FE+BE with BypassSandbox: true (`localhost:3000` & `3001`), and verify all 4 user flows (Public/Auth, Candidate, Employer, Admin) via `computer-use` in Phases 8, 9, and 10, saving screenshots under `docs/plans/evidence/`.
4. Circuit breaker: if any error fails 3 consecutive attempts, STOP immediately and report root cause.
5. After Phase 10, write `docs/plans/audit-phase-6-to-10-report.md` with commits, fixes, deferred items, `/ponytail-debt` ledger, and screenshot paths.
```
