# 🚀 Rental Living OS — Production Completion Plan

> **Role**: Senior Technical Program Manager + Lead Developer  
> **Target**: 95/100 Production Readiness  
> **Status**: Gap Analysis Complete  

---

## Phase 1: GAP ANALYSIS TABLE

| Assessment Item | Assessment Expectation | Current Codebase Reality | Gap Status | Priority | Confidence |
|:---|:---|:---|:---|:---|:---|
| **Security: Auth** | JWT + Refresh Tokens | Custom HMAC implementation in `lib/auth.ts:130`. No refresh logic. | **OPEN** | P0 | HIGH |
| **Security: Secrets** | [.env](file:///c:/Users/lenovo/Desktop/Rental__OS_STARTUP_APP/app/.env) ignored & secret rot. | [.env](file:///c:/Users/lenovo/Desktop/Rental__OS_STARTUP_APP/app/.env) present in `/app` (line 1). JWT secret is static dev string. | **OPEN** | P0 | HIGH |
| **Finance: Data Type**| `Decimal` or `Int` (cents) | `schema.prisma:157, 191, 215` uses `Float`. Massive rounding risk. | **OPEN** | P0 | HIGH |
| **Security: Webhook** | Signature Verification | Implemented in `api/webhooks/razorpay/route.ts:25`. Correct logic. | **CLOSED**| P0 | HIGH |
| **UX: Frontend** | Component Decomposition | 67KB monolith in `app/src/app/page.tsx`. Not maintainable. | **OPEN** | P0 | HIGH |
| **Performance: API** | Pagination + Caching | Basic `take: 20` in `api/users/route.ts:63`. No Redis/server caching. | **OPEN** | P1 | HIGH |
| **Auth: Persistence** | Redis session/Store | In-memory `Map` in `lib/auth.ts:29`. Will wipe on server restart. | **OPEN** | P1 | HIGH |
| **Security: CORS** | Domain Whitelisting | Wildcard origin `"*"` in `backend_code.py` (ref). No global policy. | **OPEN** | P1 | MED |
| **Testing: Quality** | Unit + Integration tests | `package.json` has `lint`, but 0 tests or test runners. | **OPEN** | P1 | HIGH |
| **DevOps: Infra** | Docker + CI/CD | `Caddyfile` exists, but no `Dockerfile` or Github Actions found. | **OPEN** | P2 | HIGH |
| **Architecture** | Service Layer Pattern | 9 services in `lib/services/`. Good separation of concerns. | **CLOSED**| P1 | HIGH |
| **Product: AI/Credit**| Advanced Features | Stubs and schema for AI/Credit exist in `api/` and `prisma/`. | **OPEN** | P2 | HIGH |

---

## Phase 2: PRIORITIZED BACKLOG

### SPRINT 1 (P0 BLOCKERS - 2 weeks)

#### #TICKET-001 Title: Financial Precision: Migration to Decimal
*   **Context**: `Float` causes imprecise splits (e.g., 100/3 = 33.3333...).
*   **Acceptance Criteria**:
    1.  `schema.prisma`: All currency fields (amount, balance, rent) moved to `Decimal(12,2)`.
    2.  `expense.service.ts`: Update math logic to use `Decimal.js`.
    3.  Database migration successful without data loss.
*   **Est**: 3d | **Assignee**: Senior Dev

#### #TICKET-002 Title: Frontend De-monolithization
*   **Context**: `app/page.tsx` is 67KB. Need to extract at least 10 components.
*   **Acceptance Criteria**:
    1.  Create `/components/dashboard` directory.
    2.  Extract `ExpenseTable`, `SettlementSummary`, `PaymentPortal`, `HomeSidebar`.
    3.  `page.tsx` reduced to < 5KB (layout shell).
*   **Est**: 4d | **Assignee**: Mid Dev

#### #TICKET-003 Title: Environment & Secret Hardening
*   **Context**: Secrets in `.env` are unsafe.
*   **Acceptance Criteria**:
    1.  Rotate `JWT_SECRET` and `RAZORPAY_KEY_SECRET`.
    2.  Ensure `.env` is NOT tracked by Git (verified in dev but need check in remote).
    3.  Implement `.env.example` with clear instructions.
*   **Est**: 1d | **Assignee**: Senior Dev

---

### SPRINT 2 (P1 HARDENING - 2 weeks)

#### #TICKET-004 Title: Redis-backed Auth & Rate Limiting
*   **Context**: In-memory OTP store in `lib/auth.ts` is fragile.
*   **Acceptance Criteria**:
    1.  Replace in-memory `Map` with Redis client.
    2.  Implement `upstash` or standard Redis for OTP expiry.
    3.  Add `next-safe-action` or custom middleware for API rate limiting (100 req/min).
*   **Est**: 3d | **Assignee**: Senior Dev

#### #TICKET-005 Title: Test Infrastructure Setup
*   **Context**: Zero tests.
*   **Acceptance Criteria**:
    1.  Install `vitest`, `supertest`, and `msw`.
    2.  Write integration tests for `expense.service.ts` transaction logic.
    3.  Achieve 40% coverage on core business logic.
*   **Est**: 5d | **Assignee**: Mid Dev

---

### SPRINT 3 (P2 POLISH + LAUNCH - 2 weeks)

#### #TICKET-006 Title: Global CORS & Security Headers
*   **Context**: Current wildcard origin is unsafe.
*   **Est**: 1d | **Assignee**: Senior Dev

#### #TICKET-007 Title: DevOps - Docker & CI/CD
*   **Context**: Need repeatable builds.
*   **Est**: 3d | **Assignee**: Senior Dev (DevOps focus)

---

## Phase 3: FULL COMPLETION ROADMAP

### TOTAL TIMELINE: 6 Weeks to Production Launch

### MILESTONE 1: Week 2 - Stability Foundation
✅ **Deliverables**:
*   Decimal database migration (SQLite/Postgres).
*   Decomposed modular frontend (Shadcn components).
*   Secret rotation policy.
✅ **Success Metrics**:
*   0.00% rounding error in 1000 automated split tests.
*   Webpack bundle size reduced by 40% (via code splitting).

### MILESTONE 2: Week 4 - Security & Scaling
✅ **Deliverables**:
*   Redis-backed auth system.
*   Rate limiting on all `/api/payments` endpoints.
*   60% Core Service test coverage.
✅ **Success Metrics**:
*   Session persistance across server restarts.
*   Load test passes 50 concurrent transactions/sec.

### MILESTONE 3: Week 6 - Production Pilot
✅ **Deliverables**:
*   Dockerized production build.
*   CI/CD pipeline (Lint -> Test -> Deploy).
*   Production DB (PostgreSQL) setup.

---

## RESOURCES & ESTIMATES
*   **Team**: 1 Senior Fullstack (Lead), 1 Mid-level Dev (UI/Tests).
*   **Total dev-days**: 60 dev-days (~30 calendar days).
*   **Budget buffer**: +20% (12 dev-days) for Razorpay edge cases and AI stub expansion.
*   **Risks**:
    1.  **Payment Latency**: Razorpay webhooks can be slow (Mitigation: Optimistic UI + Socket.io sync).
    2.  **Schema Migration**: Moving Float -> Decimal on existing data (Mitigation: Staging dry-runs).
    3.  **Auth Fragmentation**: Custom JWT might hit edge cases (Mitigation: Shift to `lucia-auth` or `NextAuth` if issues persist).

---

## QUANTITATIVE SCORECARD UPDATE

| Category | Assessment Score | Current Score | Target Score |
|:---|:---|:---|:---|
| **Security** | 5/10 | **4/10** | 9/10 |
| **Performance** | 5/10 | **5/10** | 9/10 |
| **Developer Experience** | 3/10 | **4/10** | 8/10 |
| **Reliability (Tests)** | 1/10 | **1/10** | 8/10 |
| **Architecture** | 7/10 | **7/10** | 9/10 |
| **Overall Readiness** | **42/100** | **42/100** | **95/100** |

---

## LAUNCH CHECKLIST (10 Yes/No)

1.  [ ] **Currency Integrity**: All fields are Decimal/Int?
2.  [ ] **Secret Isolation**: Is `.env` removed from Git history?
3.  [ ] **Persistence**: Does the OTP store survive a restart (Redis)?
4.  [ ] **Concurrency**: Are all balance updates in `$transaction` blocks?
5.  [ ] **Signature**: Is `x-razorpay-signature` verified on webhooks?
6.  [ ] **Scalability**: Is there a rate limiter on the payment API?
7.  [ ] **Maintainability**: Is `page.tsx` under 500 lines?
8.  [ ] **Observability**: Is structured logging implemented for finance?
9.  [ ] **Efficiency**: Is `bundle-analyzer` score optimal?
10. [ ] **Automation**: Is the CI/CD pipeline green?
