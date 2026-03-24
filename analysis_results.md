# 🔬 Rental Living OS — Comprehensive Technical Assessment

> **Assessment Date**: March 2026 · **Reviewer**: Senior Full-Stack Architect  
> **Project**: Fintech-enabled shared living expense & settlement platform for India  

---

## 1. Architecture Overview

```mermaid
graph TB
    subgraph "Frontend"
        A["Next.js 16 App<br/>(React 19 + TypeScript)"]
        B["Shadcn/ui Components"]
        C["TailwindCSS v4"]
    end
    
    subgraph "API Layer"
        D["13 API Route Groups<br/>(Next.js App Router)"]
    end
    
    subgraph "Business Logic"
        E["9 Service Modules"]
        F["Zod Validation Layer"]
    end
    
    subgraph "Data Layer"
        G["Prisma ORM"]
        H["SQLite (dev)<br/>PostgreSQL (prod)"]
    end
    
    subgraph "External"
        I["Razorpay Payments"]
        J["Firebase FCM"]
    end
    
    A --> D --> F --> E --> G --> H
    E --> I
    E --> J
    B --> A
    C --> A
```

| Layer | Technology | Maturity |
|:--|:--|:--|
| Frontend | Next.js 16, React 19, Shadcn/ui, Recharts, Framer Motion | 🟡 Cutting-edge (React 19 + Next 16) |
| State | Zustand + TanStack React Query | 🟢 Solid choice |
| Validation | Zod v4 | 🟢 Enterprise-grade |
| ORM | Prisma 6.11 | 🟢 Mature |
| DB | SQLite (dev) / PostgreSQL (prod) | 🟢 Appropriate |
| Payments | Razorpay + UPI Deep Links | 🟢 India-optimized |
| Auth | NextAuth + JWT | 🟡 Needs further wiring |
| Runtime | Bun | 🟡 Modern, less battle-tested |

---

## 2. Project Structure Analysis

### Directory Layout

| Directory | Purpose | Files | Status |
|:--|:--|:--|:--|
| `/app/` | **Primary application** — Next.js 16 full-stack app | 12+ config, 25+ source | 🟢 Active |
| `/backend/` | **Reference/design files** — standalone services & schema blueprints | 9 files | 🔵 Design artifacts |
| `/frontend/` | **Design docs** — PRD HTMLs, mockup images, code specs | 6 files + 1 dir | 🔵 Documentation |
| Root | README, backend pseudocode, logo | 4 files | — |

> [!IMPORTANT]
> The **actual runnable application** lives entirely in `/app/`. The `/backend/` directory contains reference architectures, not deployed code. This is a common source of confusion.

### `/app/` Internal Structure (The Real App)

```
app/
├── src/
│   ├── app/
│   │   ├── api/           ← 13 route groups (users, homes, expenses, settlements,
│   │   │                     payments, contracts, analytics, webhooks, auth,
│   │   │                     ai, credit, esign, landlord)
│   │   ├── page.tsx       ← 67KB monolith frontend (⚠️)
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/ui/     ← Shadcn component library
│   ├── lib/
│   │   ├── services/      ← 9 service modules (~125KB total)
│   │   ├── validations/   ← Zod schemas
│   │   ├── db.ts
│   │   └── auth.ts
│   ├── types/index.ts     ← 10KB type definitions
│   ├── hooks/
│   └── contexts/
├── prisma/schema.prisma   ← 25KB comprehensive schema
├── package.json
└── .env
```

---

## 3. Database Schema Assessment

### Entity-Relationship Summary

```mermaid
erDiagram
    User ||--o{ HomeMember : joins
    Home ||--o{ HomeMember : has
    Home ||--o{ Expense : tracks
    Home ||--o{ Payment : processes
    Home ||--o{ Contract : manages
    Home ||--o{ HouseRule : defines
    Home ||--o{ Activity : logs
    User ||--o{ Expense : creates
    Expense ||--o{ ExpenseSplit : splits_into
    User ||--o{ ExpenseSplit : owes
    User ||--o{ Payment : sends
    User ||--o{ Payment : receives
    User ||--o{ Notification : gets
    Contract ||--o{ ContractSignature : signed_by
    HouseRule ||--o{ HouseRuleSignature : agreed_by
```

### Schema Strengths ✅
- **12+ well-designed models** with proper relations and indexes
- Comprehensive **enum types** (MemberRole, ExpenseCategory, SplitType, PaymentStatus, etc.)
- Proper **composite unique constraints** (`@@unique([homeId, userId])`)
- **Soft-delete support** on Expense model
- **Activity/audit logging** model built-in
- **Balance tracking** via `HomeMember.balance` (running balance pattern)
- **Invite system** with unique codes

### Schema Concerns ⚠️

| Issue | Severity | Detail |
|:--|:--|:--|
| SQLite + Enums | 🟡 Medium | Schema uses `enum` types but SQLite provider — Prisma will use string storage, not native enums. Watch for data integrity. |
| `Float` for money | 🔴 High | `balance Float`, `amount Float` — **never use floating-point for currency**. Use `Decimal` or integer cents. |
| No `deletedAt` on Payment | 🟡 Medium | Expenses have soft-delete but Payments don't — inconsistent data lifecycle. |
| Missing rate limiting schema | 🟡 Medium | No API key or rate limit tracking tables for webhook abuse prevention. |

---

## 4. Business Logic Assessment

### Service Module Quality Scorecard

| Service | LOC | Transactions | Error Handling | Score |
|:--|:--|:--|:--|:--|
| `expense.service.ts` | 597 | ✅ `$transaction` | ✅ Permission checks | ⭐⭐⭐⭐ |
| `payment.service.ts` | 471 | ✅ `$transaction` | ✅ Idempotency + amount validation | ⭐⭐⭐⭐ |
| `settlement.service.ts` | 366 | ✅ Recalculation | ✅ Floating-point guards | ⭐⭐⭐⭐ |
| `analytics.service.ts` | 395 | N/A (read-only) | ✅ Null handling | ⭐⭐⭐⭐ |
| `contract.service.ts` | ~350 | Expected | Expected | ⭐⭐⭐ |
| `home.service.ts` | ~330 | Expected | ✅ Role-based access | ⭐⭐⭐⭐ |
| `credit.service.ts` | ~500 | — | — | 🆕 New |
| `esign.service.ts` | ~660 | — | — | 🆕 New |
| `landlord.service.ts` | ~490 | — | — | 🆕 New |

### Settlement Algorithm — Deep Dive

The debt simplification uses a **greedy two-pointer approach** (Splitwise-style):

```
1. Separate users into debtors and creditors
2. Sort both by amount (descending)
3. Match largest debtor → largest creditor
4. Transfer min(debtor_debt, creditor_credit)
5. Advance pointer for whichever is settled
```

- **Time Complexity**: O(n log n) — sorting dominated
- **Optimality**: Minimizes transaction count (not always globally optimal, but practical)
- **Edge Cases**: ✅ Handles floating-point tolerance (`> 0.01` guard), zero balances skipped
- **Balance Recalculation**: ✅ Full rebuild function exists for data consistency checks

### Expense Split Logic — Key Strength

- Supports **4 split types**: Equal, Custom, Percentage, Exact
- Rounding error handling for EQUAL splits (adjusts last participant)
- Balance updates are **transactional** (all-or-nothing via Prisma `$transaction`)
- Soft-delete properly reverses balance impacts

---

## 5. API Design Assessment

### Endpoint Coverage — 13 Route Groups

| Route Group | Methods | Auth | Notable |
|:--|:--|:--|:--|
| `/api/users` | GET, POST, PATCH | Partial | Duplicate check on create |
| `/api/homes` | GET, POST, PATCH | Yes | Invite code flow |
| `/api/expenses` | GET, POST, PATCH, DELETE | Yes | Filtered + paginated |
| `/api/settlements` | GET, POST | Yes | Debt simplification |
| `/api/payments` | GET, POST | Yes | Razorpay + manual |
| `/api/contracts` | GET, POST, PATCH, DELETE | Yes | Digital signatures |
| `/api/analytics` | GET | Yes | Insights generation |
| `/api/webhooks/razorpay` | POST | Signature-based | HMAC verification |
| `/api/auth` | — | — | NextAuth integration |
| `/api/ai` | — | — | AI features |
| `/api/credit` | — | — | Credit scoring |
| `/api/esign` | — | — | Digital signatures |
| `/api/landlord` | — | — | Landlord portal |

### API Concerns

> [!WARNING]
> **Validation bug in `route.ts`**: Line 8 has `import { z } from 'zodroute.ts'` — this is a broken import that will crash the module.

| Issue | Severity | Detail |
|:--|:--|:--|
| Broken import | 🔴 Critical | `zodroute.ts` is not a valid module name (line 8 of `backend/route.ts`) |
| No global error handler on API routes | 🟡 Medium | Individual try-catch blocks but no unified middleware |
| Missing pagination on some endpoints | 🟡 Medium | User search has `take: 20` hard-coded, not parameterized |
| Webhook raw body handling | 🟢 Good | Correctly uses `express.raw()` / raw body for signature verification |

---

## 6. Security Audit

### ✅ What's Done Right

| Control | Implementation |
|:--|:--|
| Payment signature verification | HMAC-SHA256 with timing-safe comparison (`crypto.timingSafeEqual`) |
| Idempotency | Unique key on Payment model + pre-check before creation |
| Amount validation | Cross-references Razorpay amount vs DB amount (paise conversion) |
| Role-based access | `validateHomePermission()` with role arrays |
| Input validation | Comprehensive Zod schemas with Indian phone regex, UPI format checks |
| JWT authentication | Token extraction from Authorization header |
| Webhook ordering | Webhook routes registered **before** `express.json()` middleware |

### 🔴 Critical Security Gaps

| Gap | Risk | Recommendation |
|:--|:--|:--|
| `.env` committed to repo | 🔴 Critical | Contains JWT secret, Razorpay keys. Add to `.gitignore` immediately. |
| CORS `origin: "*"` | 🔴 High | Socket.io allows all origins — restrict to your domain in production. |
| No rate limiting | 🟡 High | No protection against brute-force or DDoS on payment endpoints. |
| JWT secret is static dev key | 🟡 High | `rental-living-os-dev-secret-key-change-in-production` — needs rotation strategy. |
| No CSRF protection | 🟡 Medium | State-changing POST endpoints lack CSRF tokens. |
| User PATCH has no ownership check | 🟡 Medium | Any authenticated user can update another user's profile if they know the ID. |

---

## 7. Frontend Architecture

### Current State

The entire frontend lives in a **single 67KB `page.tsx`** file. This is the biggest architectural concern.

| Aspect | Assessment |
|:--|:--|
| UI Library | Shadcn/ui + Radix primitives — excellent choice |
| Charting | Recharts — appropriate for analytics dashboard |
| Animation | Framer Motion — good for micro-interactions |
| State | Zustand — lightweight, appropriate |
| Forms | React Hook Form + Zod — strong validation |
| i18n | next-intl — ready for localization |
| DnD | @dnd-kit — for reorderable lists |

### ⚠️ Critical Frontend Issues

> [!CAUTION]
> **`page.tsx` is 67,645 bytes** — this is a monolith component. It should be decomposed into at least 15-20 feature components across separate files for maintainability.

**Recommended decomposition:**
```
src/
├── app/
│   ├── page.tsx             ← Thin shell, routing only
│   ├── (dashboard)/
│   │   ├── HomeView.tsx
│   │   ├── ExpenseList.tsx
│   │   ├── SettlementPanel.tsx
│   │   ├── MemberManager.tsx
│   │   ├── ContractView.tsx
│   │   └── AnalyticsDashboard.tsx
├── components/
│   ├── expenses/
│   ├── payments/
│   ├── settlements/
│   └── shared/
```

---

## 8. Performance Analysis

| Area | Current | Recommendation |
|:--|:--|:--|
| DB Queries | N+1 risk in balance updates (loop of individual updates) | Batch balance updates where possible |
| Analytics | Full table scans for expense aggregation | Add database-level aggregation views or materialized summaries |
| Bundle Size | 81 npm dependencies, 67KB single page component | Code-split per route, lazy-load heavy components (Recharts, MDX editor) |
| Real-time | Socket.io configured but not integrated in Next.js app | Consider Server-Sent Events (SSE) for simpler deployment |
| Caching | No caching layer | Add React Query stale-time configs; consider Redis for production |

### N+1 Query Pattern in Expense Creation

```typescript
// Current: Individual updates in a loop ⚠️
for (const split of processedSplits) {
  await tx.homeMember.update({ ... }); // One query per split member
}
```

For a home with 5 members, this generates **5-10 individual UPDATE queries** per expense creation. Consider batching.

---

## 9. Code Quality Metrics

| Metric | Score | Notes |
|:--|:--|:--|
| **TypeScript Coverage** | ⭐⭐⭐⭐ | Strong typing with dedicated types file, Zod inference |
| **Test Coverage** | ⭐ | **No tests detected** — no test files, no test framework in dependencies |
| **Documentation** | ⭐⭐⭐ | Good README, worklog, inline comments, but no JSDoc on service methods |
| **Error Handling** | ⭐⭐⭐ | Consistent pattern but generic `throw new Error()` — needs error codes |
| **Code Organization** | ⭐⭐⭐ | Services well-separated, but frontend is monolithic |
| **Naming Conventions** | ⭐⭐⭐ | Mostly good — note typo: `expense.serviecs.ts` → should be `services` |

### Detected Bugs & Typos

1. `backend/expense.serviecs.ts` — filename typo ("serviecs" → "services")
2. `backend/route.ts:8` — `import { z } from 'zodroute.ts'` — broken import
3. `backend/route.ts:46` — `mode: 'insensitive'` on SQLite — not supported, will throw

---

## 10. Production Readiness Scorecard

| Category | Score | Blocking Issues |
|:--|:--|:--|
| **Core Functionality** | 8/10 | Expense + Payment + Settlement logic is solid |
| **Database Design** | 7/10 | Float for money, enum/SQLite mismatch |
| **Security** | 5/10 | `.env` exposure, no rate limiting, CORS wildcard |
| **Testing** | 1/10 | No test infrastructure at all |
| **Frontend Architecture** | 4/10 | 67KB monolith page component |
| **Documentation** | 7/10 | Good README + worklog, missing API docs |
| **DevOps & CI/CD** | 3/10 | No CI pipeline, no Docker, no deployment configs |
| **Performance** | 5/10 | N+1 queries, no caching, large bundle |
| **Scalability** | 5/10 | Single-node design acknowledged; Redis/BullMQ planned |
| **Overall** | **5.5/10** | **Promising MVP, not production-ready** |

---

## 11. Priority Action Items

### 🔴 P0 — Blockers (Do Before Any Deployment)

1. **Fix `.env` security** — Remove from version control, add to `.gitignore`, use environment variables
2. **Switch money fields to `Decimal`/integer cents** — `Float` causes rounding errors in financial calculations
3. **Fix broken import** in `route.ts` (`zodroute.ts` → `zod`)
4. **Decompose `page.tsx`** — Split the 67KB monolith into feature-level components
5. **Add test framework** — Set up Vitest + React Testing Library, write critical path tests

### 🟡 P1 — Important (Before Beta)

6. **Restrict CORS** to specific origins
7. **Add rate limiting** (e.g., `express-rate-limit` or Next.js middleware)
8. **Add CSRF protection** for state-changing endpoints
9. **Implement proper error codes** (replace generic `throw new Error`)
10. **Set up CI/CD** pipeline with GitHub Actions
11. **Add Docker configuration** for consistent deployments

### 🟢 P2 — Enhancements (Before Scale)

12. Add Redis caching for analytics computations
13. Implement database migration strategy (currently using `db push`)
14. Add OpenAPI/Swagger spec for the Next.js API routes
15. Set up monitoring & alerting (Sentry, health checks)
16. Optimize N+1 queries with batch operations

---

## 12. Verdict

> **This is a well-conceived fintech MVP with strong domain modeling and solid business logic, but it needs significant hardening before production deployment.**

**Strongest aspects**: Settlement algorithm, Prisma schema design, payment integration with idempotency, Zod validation layer, and the breadth of features (credit scoring, e-signatures, landlord portal).

**Weakest aspects**: Zero test coverage, monolithic frontend, floating-point money handling, and security misconfigurations.

The project demonstrates strong architectural thinking and domain understanding. With the P0 fixes above, this could become a viable beta product for the Indian shared-living market.
