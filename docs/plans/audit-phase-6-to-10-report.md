# ViecNgon Audit Phases 6–10 Report

- **Branch:** `fix/audit-auth-common-lib`
- **Backup Tag:** `backup/pre-audit-phase-6`
- **Scope:** Frontend bootstrap/middleware/configs (Phase 6), `shared/types` + data/state/hooks/utils (Phase 7), `(public)`, `(auth)`, `(candidate)` routes & components (Phase 8), `(employer)`, `(admin)`, shared UI/layout/common components (Phase 9), Playwright E2E suite, `/ponytail-debt` ledger, and 4-role `computer-use` real-browser smoke verification (Phase 10).

## 1. Commit Log (`backup/pre-audit-phase-6..HEAD` + Phase 10)

| Phase | Commit | Message |
| --- | --- | --- |
| Phase 6 | `663e5d2` | `fix: harden app bootstrap, middleware guards, and deployment config` |
| Phase 7 | `033f8d5` | `fix: align shared types, query invalidation, and frontend hooks` |
| Phase 8 | `aa574fc` | `fix: resolve React 19, XSS, and UI state issues in public, auth, and candidate views` |
| Phase 9 | `208b1d8` | `fix: harden employer, admin, and shared UI components with E2E verification` |
| Phase 10 | *(current commit)* | `chore: audit E2E suite, record tech debt ledger, and finalize phase 6-10 report` |

## 2. Fixed `Must fix` & `Should fix` Items by Phase

### Phase 6 — App Bootstrap, Config & Middleware
- **Cleanup rule enforced:** Deleted `frontend/package-lock.json.bak`; kept `frontend/src/app/(staff)`; kept `backend/src/calender` intact.
- **`frontend/src/middleware.ts`:** Required numeric `exp` claim on `access_token` cookies (missing `exp` treated as expired), cleared invalid/malformed `access_token` cookies on `authRoutes`, removed duplicate expired-token loop, switched `authRoutes` to exact path matching, and normalized `/cv/` prefix checks using segment boundaries.
- **`frontend/src/middleware.test.ts`:** Added unit tests for missing-`exp` rejection and malformed cookie cleanup on `/login` (`4/4` passed).
- **`frontend/next.config.ts`:** Added security response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`).

### Phase 7 — Shared Types, Queries, Store, Utils & Hooks
- **`shared/types`:** Audited all 14 type files and verified 0 runtime exports (`enum`/`const`/functions).
- **Auth & Google Sign-In (`useGoogleAuth.ts`, `GoogleButton.tsx`):** Aligned `setUser(data.user)` and `data.user.name`.
- **Query Keys & Cache Invalidations (`queryKeys.ts`, `useGetAllSkill.ts`, `useAdminSkills.ts`, `useUpdateApplicationStatus.ts`, `useEmployerJobs.ts`, `useEditJob.ts`):** Added `skillKeys.all` (`["allSkill"]`) + `credentials: "include"` in `useGetAllSkill.ts`; replaced dead `["skills"]`, `["recruiterMetrics"]`, `["employer-candidates"]`, and `["employer-application"]` keys with `skillKeys.all`, `recruiterKeys.all`, `recruiterKeys.profile()`, and `[...applicationKeys.all, "employer"]`.
- **Network Error & Fetch Hardening (`useJobFilter.ts`, `useTopCompanies.ts`, `useFeaturedBanners.ts`, `useAppliedJobs.ts`, `useSendEmail.ts`):** Added `credentials: "include"`, threw explicit errors on `!res.ok` instead of returning cached `[]`, safely parsed backend error payloads with `.catch(() => ({}))`.
- **Notification Optimistic Guards (`useNotifications.ts`):** Guarded `markAsRead` optimistic `unreadCount`/`readCount` update against double-decrementing items already marked `DA_DOC`.
- **Dead Code Removal:** Removed unused `frontend/src/hooks/job_application/useApplyJob.ts`, `frontend/src/utils/date.ts`, `frontend/src/utils/formatTime.ts`, and `useUploadDirectCv` in `useUploadGeneratedCv.ts`.

### Phase 8 — Public, Auth & Candidate Routes and Components
- **XSS & URL Safety (`formatters.ts` + views):** Added `toSafeHttpUrl`; sanitized rich HTML via `sanitizeRichHtml` across `CandidateProfileHeaderCard.tsx`, `CandidateTimelineSections.tsx`, `JobDetailPreviewPane.tsx`, `JobDetailMain.tsx`, and `CompanyDetailAboutTab.tsx`; validated external URLs via `toSafeHttpUrl` across candidate profile, interviews, and company tabs.
- **React 19, Timers & State Safety:** Tracked timers + unmount cleanup and disabled close during `PROCESSING` in `AiCvUploadModal.tsx`; wrapped `applyParsedCv` in `try/catch`; added unmount timeout cleanup in `ResetPasswordForm.tsx`; initialized `nowMs` via `useState(() => Date.now())` in `InterviewResponseActions.tsx`; fixed stale `errors.avatarUrl` & disabled close during submit in `PersonalInfoModal.tsx`; conditionally mounted `WithdrawApplicationModal` (`AppliedJobCard.tsx`) and cleared inputs on close (`DeleteCandidateAccountCard.tsx`).
- **UI States, Media & Navigation:** Replaced `<img>` with `next/image` in `ProfileDropDown.tsx` & `EmployerLoginBanner.tsx`; wired `<SaveJobButton />` in `CompanyJobLists.tsx`; added `<ErrorState />` + retry on `useJobSearch` / `jobs/page.tsx`, `CandidateCVCard.tsx`, `CandidateMain.tsx`; replaced spinner with `MetricCardSkeleton` in `employer-dashboard/page.tsx`; fixed Admin company card route `/admin/users` -> `/admin/companies`; added `next/navigation` & React Query mocks to `notifications/page.test.tsx`.
- **Dead Code Removal:** Deleted `CVActionButton.tsx`, `DowloadCVButton.tsx`, and unused `CompanyReplyModal` in `CompanyReviewModals.tsx`.

### Phase 9 — Employer, Admin & Shared UI Components
- **Real-Browser External Image Fix (`computer-use` discovery):** Added missing `unoptimized` prop on arbitrary external logo/avatar `<Image>` elements in `AdminCompaniesTable.tsx`, `EmployerDashboardDropdown.tsx`, and `EmployerRecentApplicantsCard.tsx` after live `/admin/companies` verification hit Next.js unconfigured hostname crash on seeded `cdn.haitrieu.com` URLs.
- **Hydration & Defensive Guards:** Fixed React 19 SSR/hydration mismatch on `EmployerRoleBadge.tsx` and `app/(employer)/applications/page.tsx` using `useSyncExternalStore`; guarded `deleteCheck.blockers` in `AdminUserActionModal.tsx`; restored `<span className="sr-only">Doanh nghiệp đã xác thực</span>` on `VerifiedCompanyBadge.tsx`.
- **XSS, Date & Mutation Hardening:** Added `getTodayLocalDateString()` (`formatters.ts`) across `RepostJobModal.tsx`, `ScheduleInterviewModal.tsx`, `PostJobSalarySection.tsx`; sanitized rich HTML in `RichTextSectionEditor.tsx` & `CompanyProfileCultureTab.tsx`; validated external URLs and `callbackUrl` (`AdminLoginForm.tsx`, `AdminCompanyDetailDrawer.tsx`, `AdminUserDetailProfiles.tsx`, `CandidateApplicationCard.tsx`); guarded backdrop closes & double-submits across Employer & Admin modals (`InviteHrModal`, `DeactivateHrModal`, `TransferOwnerModal`, `SpotlightBannerForm`, `CandidateEvaluationModal`, `AdminAuditCleanupModal`, `AdminCompanyActionModal`, `AdminJobActionModal`, `AdminUserActionModal`, `AdminPackageFormModal`, `AdminSkillModal`); gated `readOnly` controls on `CompanyProfileHeaderBanner.tsx`, `CompanyProfileSidebar.tsx`, `CandidateEvaluationCard.tsx`.
- **Shared Components & Cleanup:** Fixed `RichTextEditor.tsx` cursor jump (`!editor.isFocused`) + toolbar accessibility; replaced `<img>` with `next/image` + error fallback in `CompanyLogo.tsx`; added safe `META[status]` fallbacks across Admin tables/drawers; fixed `/applications?jobId=...` & `/employer-company-profile` links; removed dead `dropdown-menu.tsx`, dead `AdminHeader` search bar, and duplicate `AdminSidebar` log link.

### Phase 10 — E2E Audit, Fixes & Real-Browser Smoke Pass
- **Route Glob & Query Subpath Fixes:** Updated single-wildcard Playwright globs (`http://localhost:3001/...*` -> `**` or `*`) in `admin-jobs.spec.ts`, `admin-packages.spec.ts`, `admin-users.spec.ts`, `admin-notifications.spec.ts`, and `sprint2-employer-screening-and-interview.spec.ts` so subpath API calls don't fall through to unauthenticated localhost backend.
- **Aligned E2E Specs with Evolved UI & Validation Flows:**
  - Brand support email (`support@viecngo.id.vn`) in `employer-landing-motion.spec.ts` & `employer-pending-activation.spec.ts`; pending employer redirect to `/employer/pending-approval`.
  - Pre-registration OTP flows, inline error IDs (`#email-error`, `#password-error`, `#name-error`, `#emailTerms-error`), and `Xác thực & Sang Bước 2` in `inline-validation.spec.ts`, `p0-security-and-core-flows.spec.ts`, `sprint1-auth.spec.ts`, and `system/auth-flows.spec.ts`.
  - Candidate CV library upload (`upload` radio -> `/candidate/cv/upload-file`), `Công ty theo dõi` tab, explicit `interviews` fixture + `Tham gia Google Meet`, `OpenToWorkToggle` switch (`openToWork: true`), and CV Studio `/cv-template` + `/cv/personalCV` library assertions in `sprint1-application-and-interview.spec.ts` and `sprint1-candidate-profile.spec.ts`.
  - Company detail review stub (`/reviews/company/comp-naver`), `Đánh giá chung` heading, `SaveJobButton` (`Lưu việc làm` / `Bỏ lưu việc làm`), button-based `Ứng tuyển ngay` in `sprint1-company-and-jobs.spec.ts`; scoped `header` + `Minimal` pill in `portfolio-landing.spec.ts`; curly-quote regex in `recommended-jobs-home.spec.ts`; scoped `#top-companies` retry in `system/home-navigation.spec.ts`.
  - Pricing headings & order confirmation dialog in `employer-pricing-and-campaigns.spec.ts`; `ExportReportModal` `.xlsx` flow in `system-admin-and-security.spec.ts`; `EmployerQuotaSummary` + `/recruiter/dashboard/overview*` stubs in `helpers/mockEmployerAndAdminData.ts` + Sprint 2 specs.
- **Static E2E Wait Audit:** Verified `0` occurrences of `waitForTimeout(...)`, `networkidle`, or bare `setTimeout` across all E2E files.

## 3. Deferred Architectural / Large `Should fix` Items

The following items were logged intentionally for separate architectural PRs rather than bundled into this hardening pass:
1. **Unified API Client Wrapper (`frontend/src/lib/`):** Introduce a single shared `fetchApi` helper handling `credentials: "include"`, 401/403 normalization, and NestJS `ValidationPipe` error parsing across all feature hooks instead of per-module helpers.
2. **Legacy `TU_CHUOI` vs `BI_TU_CHOI` Alignment:** Backend `job-employer-query.helper.ts`, `shared/types`, and `EmployerJobsStatsAndFilters` share `TU_CHUOI`; renaming safely requires coordinated backend/shared/E2E migration.
3. **E2E Hardcoded `http://localhost:3001` & Unprefixed `**/jobs?*` Patterns:** Standardizing all Playwright API routes onto a shared `API_BASE` helper with `isFrontendNextRequest` origin guards across remaining green specs (`system/smoke.spec.ts`, `system/jobs-spotlight-and-filter.spec.ts`, etc.) can be done when introducing dynamic test-port config.
4. **Next.js `middleware` -> `proxy` File Convention:** Next.js 16.2.3 logs a deprecation notice recommending renaming `middleware.ts` to `proxy.ts`.

## 4. `/ponytail-debt` Ledger

Scan command: `git grep --no-index --exclude-standard -nE '(#|//|/[*]) ?(shortcut|ponytail):'`

| Marker | Location | Ceiling & Known Limit | Upgrade Trigger |
| --- | --- | --- | --- |
| `shortcut:` | `backend/src/campaign/campaign.service.ts:188` | Simulated VNPay checkout auto-approves without gateway IPN | Upgrade to real VNPay signature callback before charging real money |

**Summary:** `1 markers, 0 with no trigger`

## 5. Verification Summary & Real-Browser Evidence

- **Initial Docker State (before Phase 8):** Both `viecngon-backend` (`Up`, healthy, `127.0.0.1:3001->3001/tcp`) and `viecngon-cloudflared` (`Up`) were running via Docker Compose and were stopped (`docker compose stop backend cloudflared`) so local dev servers could bind port `3001`.
- **Final Daemon Cleanup:** Local `npm run dev:backend` and `npm run dev:frontend` tasks were stopped after Phase 10 smoke checks. Production containers remain stopped; restore with `docker compose up -d --build` when ready.
- **Automated Checks (all run after final code/E2E edits, exit code `0`):**
  - `npm run build --workspace=backend` -> passed (exit `0`)
  - `npx tsc --noEmit -p frontend/tsconfig.json` -> passed (exit `0`)
  - `npm run build --workspace=frontend` -> passed (`52/52` pages, exit `0`)
  - `npm test --workspace=frontend` -> passed (`16/16` test files, `39/39` tests, exit `0`)
  - `npx --workspace=frontend playwright test --workers=2` -> passed (`146/146` tests, `1.7m`, exit `0`)

### Real-Browser (`computer-use`) Screenshots

Note: Seeded Employer account `hr.fpt@fptsoftware.com` (`DEMO_PASSWORD=123456`) was used alongside Candidate `lehcun1099@gmail.com` and Admin `admin@viecngon.vn` because `hr@codegym.com` had a modified password hash in the local MSSQL instance.

- **Phase 8 (Public, Auth & Candidate):**
  - `docs/plans/evidence/phase-8/01-public-home.jpg`
  - `docs/plans/evidence/phase-8/02-public-jobs.jpg`
  - `docs/plans/evidence/phase-8/03-public-company-detail.jpg`
  - `docs/plans/evidence/phase-8/04-auth-redirect-block.jpg`
  - `docs/plans/evidence/phase-8/05-candidate-profile-ai-modal.jpg`
  - `docs/plans/evidence/phase-8/06-candidate-cv-library.jpg`
  - `docs/plans/evidence/phase-8/07-candidate-applied.jpg`
  - `docs/plans/evidence/phase-8/08-candidate-timeline.jpg`
- **Phase 9 (Employer & Admin):**
  - `docs/plans/evidence/phase-9/01-employer-dashboard.jpg`
  - `docs/plans/evidence/phase-9/02-employer-jobs.jpg`
  - `docs/plans/evidence/phase-9/03-employer-applications.jpg`
  - `docs/plans/evidence/phase-9/04-employer-permissions.jpg`
  - `docs/plans/evidence/phase-9/05-admin-dashboard.jpg`
  - `docs/plans/evidence/phase-9/06-admin-companies.jpg`
  - `docs/plans/evidence/phase-9/07-admin-jobs.jpg`
  - `docs/plans/evidence/phase-9/08-admin-users.jpg`
  - `docs/plans/evidence/phase-9/09-admin-packages.jpg`
  - `docs/plans/evidence/phase-9/10-admin-logs.jpg`
- **Phase 10 (Consolidated 4-Role Smoke):**
  - `docs/plans/evidence/phase-10/01-public.jpg`
  - `docs/plans/evidence/phase-10/02-candidate.jpg`
  - `docs/plans/evidence/phase-10/03-employer.jpg`
  - `docs/plans/evidence/phase-10/04-admin.jpg`
