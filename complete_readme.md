

# 🏠 Rental Living OS

### India's First All-in-One Shared Living Management Platform

**A fintech-grade application for managing shared living expenses, settlements, rent tracking, contracts, credit building, and landlord-tenant relationships.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)

[Live Demo](#-demo) • [Features](#-features) • [Architecture](#-architecture) • [Installation](#-installation) • [API Reference](#-api-reference)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Solution](#-solution)
- [Features](#-features)
  - [Core Features](#core-features)
  - [Landlord Portal (B2B)](#landlord-portal-b2b)
  - [Credit Score Integration](#credit-score-integration)
  - [Legal Compliance & E-Signing](#legal-compliance--e-signing)
  - [AI-Powered Features](#ai-powered-features)
- [Architecture](#-architecture)
- [Technology Stack](#-technology-stack)
- [Database Schema](#-database-schema)
- [API Reference](#-api-reference)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Security](#-security)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

**Rental Living OS** is a comprehensive platform designed specifically for India's booming shared living market. It addresses the unique challenges faced by the 350+ million urban population living in shared accommodations, PGs, and co-living spaces.

### Key Statistics

| Metric | Value |
|--------|-------|
| Target Market | 350M+ urban population in shared living |
| India Rental Market | $40+ billion by 2025 |
| UPI Transactions | 8B+ monthly (India's #1 payment method) |
| Young Professionals in Shared Living | 75% of 22-35 age group in metros |

### Unique Value Propositions

1. **India-First Design** - Built ground-up for Indian market with UPI, regional languages, and local compliance
2. **Credit Building** - First platform to report rent payments to credit bureaus
3. **B2B Revenue** - Landlord portal with subscription model
4. **Legal Compliance** - E-signing with Aadhaar verification and state-specific templates

---

## 😰 Problem Statement

### Current Pain Points in Shared Living

| Problem | Impact |
|---------|--------|
| **Expense Tracking Chaos** | WhatsApp groups, Excel sheets, forgotten transactions |
| **Splitwise Limitations** | No India-specific features, no rent contracts, no UPI integration |
| **Rent Collection** | Manual follow-ups, cash handling, no digital trail |
| **No Credit Building** | Rent payments don't count towards credit score |
| **Legal Compliance** | Paper agreements, no digital signing, stamp duty hassles |
| **Landlord Management** | No unified platform for property and tenant management |

### Market Gaps

```
┌─────────────────┬─────────────────────────────────────────┐
│ Competitor      │ Gaps This Platform Fills                │
├─────────────────┼─────────────────────────────────────────┤
│ Splitwise       │ No India features, no UPI, no contracts │
│ NoBroker        │ Focuses on property search only         │
│ Housing.com     │ No shared living management             │
│ WhatsApp Groups │ Manual tracking, no automation          │
│ Paper Agreements│ No digital trail, hard to enforce       │
└─────────────────┴─────────────────────────────────────────┘
```

---

## 💡 Solution

Rental Living OS provides a unified platform that combines:

1. **Splitwise-style expense splitting** with UPI integration
2. **Rent tracking and collection** with automated reminders
3. **Credit score building** through rent payment reporting
4. **Digital rent agreements** with Aadhaar e-sign
5. **Landlord portal** for property and tenant management
6. **AI-powered assistance** for expense entry and insights

---

## ✨ Features

### Core Features

#### 📊 Smart Expense Management

```typescript
// Natural language expense entry
"Paid 5000 for groceries yesterday"
→ AI parses: Amount: ₹5000, Category: GROCERIES, Date: yesterday

// Multiple split types
- EQUAL: Split equally among all members
- CUSTOM: Specify exact amounts per person
- PERCENTAGE: Split by percentage shares
- EXACT: Each person owes a specific amount
```

**Features:**
- Natural language expense entry powered by AI
- 13 expense categories (Groceries, Utilities, Rent, Dining, etc.)
- Receipt photo upload and storage
- Recurring expense support (monthly rent, subscriptions)
- Real-time balance updates

#### 🤝 Smart Settlements

The platform implements a debt simplification algorithm to minimize the number of transactions:

```
Before Simplification:
┌─────────┬─────────┬────────┐
│ From    │ To      │ Amount │
├─────────┼─────────┼────────┤
│ Alice   │ Bob     │ ₹500   │
│ Bob     │ Charlie │ ₹300   │
│ Charlie │ Alice   │ ₹200   │
│ Bob     │ Alice   │ ₹100   │
└─────────┴─────────┴────────┘
→ 4 transactions

After Simplification:
┌─────────┬─────────┬────────┐
│ From    │ To      │ Amount │
├─────────┼─────────┼────────┤
│ Alice   │ Bob     │ ₹400   │
│ Charlie │ Alice   │ ₹200   │
│ Charlie │ Bob     │ ₹300   │
└─────────┴─────────┴────────┘
→ 3 transactions (optimal)
```

**Features:**
- Graph-based debt simplification algorithm
- UPI deep links for instant payments
- Settlement suggestions based on minimum transactions
- Payment history and verification

#### 🏠 Home Management

**Features:**
- Create/join homes with invite codes
- Role-based permissions (Owner, Admin, Member, Guest)
- Member balance tracking
- Activity logs for all actions
- QR code for easy invites

#### 📱 Phone OTP Authentication

**Features:**
- Phone number-based authentication (India format: +91)
- 6-digit OTP verification
- JWT session management with HTTP-only cookies
- Development mode OTP logging
- New user registration flow

---

### Landlord Portal (B2B)

A complete property management solution for landlords and property managers.

#### Subscription Plans

```
┌─────────────┬───────────┬───────────┬──────────────┬───────────┐
│ Feature     │ FREE      │ STARTER   │ PROFESSIONAL │ ENTERPRISE│
├─────────────┼───────────┼───────────┼──────────────┼───────────┤
│ Properties  │ 1         │ 5         │ 25           │ Unlimited │
│ Tenants     │ 5         │ 25        │ 100          │ Unlimited │
│ Maintenance │ Basic     │ Standard  │ Priority     │ Dedicated │
│ Payouts     │ Weekly    │ Weekly    │ Daily        │ Instant   │
│ Support     │ Email     │ Email     │ Phone        │ Dedicated │
│ Analytics   │ Basic     │ Standard  │ Advanced     │ Custom    │
│ Price       │ ₹0/mo     │ ₹499/mo   │ ₹1499/mo     │ Custom    │
└─────────────┴───────────┴───────────┴──────────────┴───────────┘
```

#### Property Management

**Features:**
- Multi-property support (apartments, PGs, houses, villas, commercial)
- Unit-level occupancy tracking
- Property photos, videos, and virtual tours
- Amenity management (WiFi, parking, gym, pool, etc.)
- Location with coordinates for map integration

#### Tenant Management

**Features:**
- Tenant onboarding with digital agreements
- Lease tracking (start date, end date, renewal)
- Rent collection with UPI integration
- Tenant communication log

#### Maintenance Tracking

```typescript
// Maintenance Request Flow
1. Tenant creates request → Category: Plumbing, Electrical, etc.
2. Landlord assigns vendor
3. Track status: Pending → In Progress → Completed
4. Upload before/after photos
5. Record costs for accounting
```

#### Revenue Dashboard

**Metrics Tracked:**
- Total properties and units
- Occupancy rate percentage
- Monthly revenue collection
- Pending rent amounts
- Maintenance costs
- Net operating income

---

### Credit Score Integration

First platform in India to report rent payments to credit bureaus for credit building.

#### Supported Credit Bureaus

```
┌─────────────────┬───────────────┬─────────────┐
│ Bureau          │ Score Range   │ API Status  │
├─────────────────┼───────────────┼─────────────┤
│ CIBIL           │ 300 - 900     │ Integrated  │
│ Equifax India   │ 1 - 999       │ Integrated  │
│ Experian India  │ 300 - 850     │ Integrated  │
│ CRIF High Mark  │ 300 - 900     │ Integrated  │
└─────────────────┴───────────────┴─────────────┘
```

#### How It Works

```
1. User enrolls in Credit Building program
   ↓
2. Platform tracks rent payments automatically
   ↓
3. Verified payments are reported to bureau monthly
   ↓
4. Credit score improves over time (estimated +30-50 points/year)
   ↓
5. User gets better loan rates, credit card offers
```

#### Credit Analysis Features

**Provided Insights:**
- Current credit score with range indicator
- Positive and negative factors
- Personalized improvement recommendations
- On-time payment rate calculation
- Estimated score improvement projection

#### Privacy & Consent

- Explicit user consent required
- Consent timestamp and IP logging
- Data encryption at rest and in transit
- GDPR-style data handling practices

---

### Legal Compliance & E-Signing

Enterprise-grade digital agreement system with legal validity.

#### Document Types Supported

| Type | Description | Use Case |
|------|-------------|----------|
| Rent Agreement | Standard rental contract | New tenant onboarding |
| Leave & License | Maharashtra-style agreement | Legal compliance |
| Addendum | Modification to existing agreement | Term changes |
| Eviction Notice | Formal notice to vacate | End of tenancy |
| NDA | Non-disclosure agreement | Sensitive property info |

#### E-Signing Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    DOCUMENT SIGNING FLOW                     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. CREATE DOCUMENT                                         │
│     └── Select template → Fill variables → Generate PDF     │
│                                                              │
│  2. ADD SIGNERS                                             │
│     └── Landlord, Tenant(s), Witness(es), Guarantor(s)      │
│                                                              │
│  3. INITIATE E-SIGN                                         │
│     └── Send notifications → Track pending signatures       │
│                                                              │
│  4. AADHAAR VERIFICATION                                    │
│     └── OTP to Aadhaar-linked mobile → Verify identity      │
│                                                              │
│  5. CAPTURE SIGNATURE                                       │
│     └── Draw signature → Capture IP, timestamp, location    │
│                                                              │
│  6. COMPLETE DOCUMENT                                       │
│     └── All parties signed → Generate final PDF with audit  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

#### Legal Validity

- **IT Act 2000 Compliant** - Digital signatures legally valid
- **Aadhaar E-Sign** - Government-approved identity verification
- **Audit Trail** - Complete log of all actions with timestamps
- **IP & Location Capture** - Additional verification data
- **Stamp Duty Integration** - e-Stamp paper support

#### State-Specific Templates

```typescript
// Stamp Duty by State
const STAMP_DUTY: Record<string, number> = {
  maharashtra: 100,
  karnataka: 200,
  delhi: 100,
  tamil_nadu: 20,
  telangana: 100,
  gujarat: 100,
  // ... more states
}
```

#### Audit Trail

Every action is logged for legal compliance:

```json
{
  "documentId": "doc_abc123",
  "action": "signed",
  "actorId": "user_xyz",
  "actorType": "tenant",
  "timestamp": "2024-01-15T10:30:00Z",
  "ipAddress": "192.168.1.1",
  "userAgent": "Mozilla/5.0...",
  "details": {
    "signerName": "John Doe",
    "aadhaarVerified": true,
    "otpVerified": true
  }
}
```

---

### AI-Powered Features

#### Natural Language Expense Entry

```typescript
// Examples of parsed input
"Paid 500 for electricity bill"
→ { amount: 500, category: "ELECTRICITY", description: "Electricity bill" }

"Bought groceries for 2000 rupees"
→ { amount: 2000, category: "GROCERIES", description: "Groceries" }

"WiFi bill 799 paid today"
→ { amount: 799, category: "INTERNET", description: "WiFi bill" }
```

#### Smart Categorization

The AI automatically categorizes expenses into 13 categories:
- GROCERIES, UTILITIES, RENT, DINING
- ELECTRICITY, INTERNET, WATER, GAS
- CLEANING, TRANSPORT, ENTERTAINMENT
- REPAIRS, OTHERS

#### AI Insights

**Insight Types:**
- **Warning**: Overspending alerts, budget concerns
- **Tip**: Saving suggestions, optimization ideas
- **Achievement**: Milestone celebrations, goals reached
- **Prediction**: Spending forecasts based on history

#### AI Chat Assistant

The built-in AI assistant can:
- Answer questions about expenses
- Provide spending summaries
- Suggest settlements
- Add expenses through conversation

---

## 🏗 Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    Next.js 16 App Router                     ││
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       ││
│  │  │   Home   │ │ Landlord │ │  Credit  │ │  Legal   │       ││
│  │  │   Tab    │ │  Portal  │ │  Score   │ │  E-Sign  │       ││
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘       ││
│  │  ┌──────────────────────────────────────────────────────┐   ││
│  │  │         shadcn/ui Component Library                  │   ││
│  │  └──────────────────────────────────────────────────────┘   ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                          API LAYER                               │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    Next.js API Routes                        ││
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       ││
│  │  │  /auth   │ │  /homes  │ │/expenses │ │/settlements│      ││
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘       ││
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       ││
│  │  │/landlord │ │ /credit  │ │  /esign  │ │   /ai    │       ││
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘       ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        SERVICE LAYER                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │   Auth      │ │   Home      │ │  Expense    │               │
│  │  Service    │ │  Service    │ │  Service    │               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │ Settlement  │ │  Landlord   │ │  Credit     │               │
│  │  Service    │ │  Service    │ │  Service    │               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │  E-Sign     │ │  Payment    │ │    AI       │               │
│  │  Service    │ │  Service    │ │  Service    │               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                                │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    Prisma ORM                                ││
│  │  ┌──────────────────────────────────────────────────────┐   ││
│  │  │              SQLite (Dev) / MySQL (Prod)             │   ││
│  │  └──────────────────────────────────────────────────────┘   ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     EXTERNAL INTEGRATIONS                        │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐       │
│  │ Razorpay  │ │   MSG91   │ │   CIBIL   │ │  Aadhaar  │       │
│  │  Payments │ │    SMS    │ │   API     │ │  E-Sign   │       │
│  └───────────┘ └───────────┘ └───────────┘ └───────────┘       │
└─────────────────────────────────────────────────────────────────┘
```

### Directory Structure

```
rental-living-os/
├── prisma/
│   └── schema.prisma          # Database schema (25+ models)
├── src/
│   ├── app/
│   │   ├── api/               # API Routes
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── homes/         # Home management
│   │   │   ├── expenses/      # Expense management
│   │   │   ├── settlements/   # Settlement logic
│   │   │   ├── landlord/      # Landlord portal
│   │   │   ├── credit/        # Credit score APIs
│   │   │   ├── esign/         # E-signing APIs
│   │   │   └── ai/            # AI endpoints
│   │   ├── page.tsx           # Main application
│   │   └── layout.tsx         # Root layout
│   ├── components/
│   │   └── ui/                # shadcn/ui components
│   ├── lib/
│   │   ├── services/          # Business logic
│   │   │   ├── home.service.ts
│   │   │   ├── expense.service.ts
│   │   │   ├── settlement.service.ts
│   │   │   ├── landlord.service.ts
│   │   │   ├── credit.service.ts
│   │   │   └── esign.service.ts
│   │   ├── ai/                # AI integration
│   │   ├── auth.ts            # Authentication logic
│   │   ├── db.ts              # Database client
│   │   └── validations/       # Zod schemas
│   ├── hooks/                 # React hooks
│   └── contexts/              # React contexts
├── public/                    # Static assets
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## 🛠 Technology Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 16.x | React framework with App Router |
| React | 19.x | UI library |
| TypeScript | 5.x | Type safety |
| Tailwind CSS | 4.x | Styling |
| shadcn/ui | Latest | Component library |
| Lucide Icons | Latest | Icon library |
| Framer Motion | 12.x | Animations |
| Recharts | 2.x | Charts and graphs |
| Zustand | 5.x | State management |
| TanStack Query | 5.x | Server state |

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js API Routes | 16.x | Serverless API |
| Prisma ORM | 6.x | Database ORM |
| Zod | 4.x | Input validation |
| Jose | Latest | JWT handling |
| bcrypt | Latest | Password hashing |

### Database

| Environment | Database | Purpose |
|-------------|----------|---------|
| Development | SQLite | Local development |
| Production | MySQL/PostgreSQL | Scalable production |

### External Services

| Service | Purpose |
|---------|---------|
| Razorpay | Payment gateway |
| MSG91/Twilio | SMS for OTP |
| CIBIL/Equifax | Credit bureau APIs |
| Aadhaar E-Sign | Digital signatures |
| OpenAI/AI SDK | AI capabilities |

---

## 📊 Database Schema

### Entity Relationship Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                       USER MANAGEMENT                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  User ─────────────┬───────────────┬───────────────┐           │
│    │               │               │               │            │
│    ├── HomeMember ─┴── Home ───────┼── Property ───┤           │
│    │                     │          │               │            │
│    ├── Expense ──────────┘          │               │            │
│    │      │                         │               │            │
│    │      └── ExpenseSplit          │               │            │
│    │                                │               │            │
│    ├── Payment ─────────────────────┘               │            │
│    │                                                │            │
│    ├── Landlord ────────────────────────────────────┘            │
│    │      │                                                      │
│    │      ├── Property                                           │
│    │      │      ├── PropertyUnit                                │
│    │      │      └── PropertyMaintenance                         │
│    │      ├── LandlordSubscription                               │
│    │      └── LandlordPayout                                     │
│    │                                                             │
│    ├── CreditReport                                              │
│    ├── RentPaymentHistory                                        │
│    ├── CreditBuildingSubscription                                │
│    └── CreditBureauSubmission                                    │
│                                                                  │
│  Contract ──────── ContractSignature                             │
│                                                                  │
│  ESignDocument ─── ESignSignature                                │
│       └────────── ESignAuditLog                                  │
│                                                                  │
│  LegalTemplate                                                   │
│                                                                  │
│  HouseRule ─────── HouseRuleSignature                            │
│                                                                  │
│  Notification                                                    │
│                                                                  │
│  Activity                                                        │
│                                                                  │
│  SystemConfig                                                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Core Models

#### User Model

```prisma
model User {
  id            String   @id @default(cuid())
  email         String?  @unique
  phone         String?  @unique
  name          String?
  avatar        String?
  upiId         String?
  
  emailVerified DateTime?
  phoneVerified DateTime?
  
  defaultSplitType SplitType @default(EQUAL)
  currency      String   @default("INR")
  timezone      String   @default("Asia/Kolkata")
  
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  lastActiveAt  DateTime?
  
  // Relations
  homes         HomeMember[]
  expenses      Expense[]
  expenseSplits ExpenseSplit[]
  paymentsFrom  Payment[]
  paymentsTo    Payment[]
  notifications Notification[]
  landlord      Landlord?
  creditReports CreditReport[]
  rentPaymentHistory RentPaymentHistory[]
  creditBuildingSubscription CreditBuildingSubscription?
  // ... more relations
}
```

#### Home Model

```prisma
model Home {
  id          String     @id @default(cuid())
  name        String
  description String?
  address     String?
  city        String?
  state       String?
  pincode     String?
  
  type        String     @default("apartment")
  totalRooms  Int?
  status      HomeStatus @default(ACTIVE)
  
  monthlyRent Float?
  rentDueDate Int?
  securityDeposit Float?
  
  landlordName    String?
  landlordPhone   String?
  landlordEmail   String?
  
  inviteCode  String     @unique @default(cuid())
  
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  
  members     HomeMember[]
  expenses    Expense[]
  payments    Payment[]
  contracts   Contract[]
  // ... more relations
}
```

#### Expense Model

```prisma
model Expense {
  id          String          @id @default(cuid())
  homeId      String
  addedBy     String
  
  amount      Float
  description String
  category    ExpenseCategory @default(OTHERS)
  
  splitType   SplitType       @default(EQUAL)
  
  receiptUrl  String?
  
  expenseDate DateTime        @default(now())
  
  isRecurring Boolean         @default(false)
  recurrenceInterval String?
  nextDueDate DateTime?
  
  deletedAt   DateTime?
  
  home        Home            @relation(fields: [homeId], references: [id])
  creator     User            @relation(fields: [addedBy], references: [id])
  splits      ExpenseSplit[]
}
```

### Enums

```prisma
enum MemberRole {
  OWNER
  ADMIN
  MEMBER
  GUEST
}

enum ExpenseCategory {
  GROCERIES
  UTILITIES
  RENT
  DINING
  REPAIRS
  INTERNET
  ELECTRICITY
  WATER
  GAS
  CLEANING
  TRANSPORT
  ENTERTAINMENT
  OTHERS
}

enum SplitType {
  EQUAL
  CUSTOM
  PERCENTAGE
  EXACT
}

enum PaymentStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REFUNDED
  CANCELLED
}

enum ContractStatus {
  ACTIVE
  EXPIRED
  TERMINATED
  PENDING_SIGNATURE
  RENEWAL_DUE
}
```

---

## 📡 API Reference

### Authentication

#### Send OTP

```http
POST /api/auth/otp
Content-Type: application/json

{
  "phone": "+919876543210"
}

Response:
{
  "success": true,
  "otp": "123456"  // Only in development mode
}
```

#### Verify OTP

```http
POST /api/auth/verify
Content-Type: application/json

{
  "phone": "+919876543210",
  "otp": "123456",
  "name": "John Doe"  // Optional for new users
}

Response:
{
  "success": true,
  "data": {
    "user": {
      "id": "user_abc123",
      "phone": "+919876543210",
      "name": "John Doe"
    },
    "isNewUser": true
  }
}
```

#### Get Current User

```http
GET /api/auth/me

Response:
{
  "success": true,
  "data": {
    "id": "user_abc123",
    "phone": "+919876543210",
    "name": "John Doe",
    "email": null,
    "upiId": null
  }
}
```

#### Logout

```http
POST /api/auth/logout

Response:
{
  "success": true
}
```

### Homes

#### Get Homes

```http
GET /api/homes?userId={userId}

Response:
{
  "success": true,
  "data": [
    {
      "id": "home_xyz",
      "name": "Koramangala PG",
      "memberCount": 4,
      "totalExpenses": 25000,
      "userBalance": 1500,
      "role": "OWNER"
    }
  ]
}
```

#### Create Home

```http
POST /api/homes
Content-Type: application/json

{
  "userId": "user_abc123",
  "name": "Koramangala PG",
  "address": "123 Main Street",
  "city": "Bangalore",
  "monthlyRent": 50000
}
```

#### Join Home

```http
PATCH /api/homes
Content-Type: application/json

{
  "userId": "user_abc123",
  "action": "join",
  "inviteCode": "INVITE123"
}
```

### Expenses

#### Get Expenses

```http
GET /api/expenses?homeId={homeId}

Response:
{
  "success": true,
  "data": {
    "expenses": [
      {
        "id": "expense_123",
        "amount": 5000,
        "description": "Groceries",
        "category": "GROCERIES",
        "expenseDate": "2024-01-15T00:00:00Z",
        "creator": {
          "id": "user_abc",
          "name": "John Doe"
        },
        "splits": [...]
      }
    ]
  }
}
```

#### Create Expense

```http
POST /api/expenses
Content-Type: application/json

{
  "userId": "user_abc123",
  "homeId": "home_xyz",
  "amount": 5000,
  "description": "Groceries",
  "category": "GROCERIES",
  "splitType": "EQUAL",
  "splits": [
    { "userId": "user_1", "amount": 1250 },
    { "userId": "user_2", "amount": 1250 },
    { "userId": "user_3", "amount": 1250 },
    { "userId": "user_4", "amount": 1250 }
  ]
}
```

### Settlements

#### Get Settlement Summary

```http
GET /api/settlements?homeId={homeId}&action=summary

Response:
{
  "success": true,
  "data": {
    "transactions": [
      {
        "from": "user_abc",
        "fromName": "John Doe",
        "to": "user_xyz",
        "toName": "Jane Smith",
        "amount": 1500
      }
    ]
  }
}
```

### Landlord Portal

#### Get Landlord Profile

```http
GET /api/landlord?userId={userId}

Response:
{
  "success": true,
  "data": {
    "landlord": {
      "id": "landlord_123",
      "businessName": "ABC Properties",
      "isVerified": true,
      "subscriptionPlan": "PROFESSIONAL",
      "totalProperties": 5,
      "totalTenants": 25
    },
    "stats": {
      "totalProperties": 5,
      "totalUnits": 30,
      "occupancyRate": 83,
      "monthlyRevenue": 450000
    }
  }
}
```

#### Create Property

```http
POST /api/landlord/properties
Content-Type: application/json

{
  "landlordId": "landlord_123",
  "name": "Sunrise Apartments",
  "type": "APARTMENT",
  "address": "456 Park Avenue",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "monthlyRent": 25000,
  "totalUnits": 10
}
```

### Credit Score

#### Get Credit Report

```http
GET /api/credit/report?userId={userId}&action=latest

Response:
{
  "success": true,
  "data": {
    "report": {
      "bureau": "CIBIL",
      "score": 720,
      "scoreRange": "Good"
    },
    "analysis": {
      "factors": {
        "positive": ["Excellent on-time payment rate"],
        "negative": ["Limited payment history"]
      },
      "recommendations": ["Enroll in credit building"]
    }
  }
}
```

#### Subscribe to Credit Building

```http
POST /api/credit/subscription
Content-Type: application/json

{
  "userId": "user_abc123",
  "planType": "basic"
}
```

### E-Signing

#### Create Document

```http
POST /api/esign/documents
Content-Type: application/json

{
  "title": "Rent Agreement - John Doe",
  "type": "rent_agreement",
  "homeId": "home_xyz",
  "signers": [
    { "userId": "landlord_1", "signerName": "Landlord Name", "signerRole": "landlord" },
    { "userId": "tenant_1", "signerName": "John Doe", "signerRole": "tenant" }
  ]
}
```

#### Sign Document

```http
PATCH /api/esign/documents
Content-Type: application/json

{
  "action": "sign",
  "documentId": "doc_123",
  "userId": "tenant_1",
  "aadhaarVerified": true,
  "signatureData": "data:image/png;base64,..."
}
```

### AI Features

#### Parse Expense with AI

```http
POST /api/ai/parse
Content-Type: application/json

{
  "text": "Paid 500 for electricity bill yesterday"
}

Response:
{
  "success": true,
  "data": {
    "amount": 500,
    "description": "Electricity bill",
    "category": "ELECTRICITY",
    "confidence": 0.95
  }
}
```

#### AI Chat

```http
POST /api/ai/chat
Content-Type: application/json

{
  "message": "What's my total spending this month?",
  "homeId": "home_xyz"
}
```

#### Get AI Insights

```http
GET /api/ai/insights?homeId={homeId}

Response:
{
  "success": true,
  "data": {
    "insights": [
      {
        "type": "warning",
        "title": "High Dining Expenses",
        "message": "Your dining expenses are 40% higher than last month"
      },
      {
        "type": "tip",
        "title": "Settle Now",
        "message": "You can save 2 transactions by settling with John first"
      }
    ]
  }
}
```

---

## 🚀 Installation

### Prerequisites

- Node.js 18+
- npm, yarn, or bun
- Git

### Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/rental-living-os.git
cd rental-living-os

# Install dependencies
bun install

# Set up environment variables
cp .env.example .env

# Set up database
bun run db:push

# Start development server
bun run dev
```

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="file:./dev.db"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_EXPIRY="7d"

# SMS Provider (MSG91)
MSG91_API_KEY="your-msg91-api-key"
MSG91_SENDER_ID="RENTLS"
MSG91_OTP_TEMPLATE_ID="your-template-id"

# Payment Gateway (Razorpay)
RAZORPAY_KEY_ID="rzp_test_xxxxx"
RAZORPAY_KEY_SECRET="your-razorpay-secret"
RAZORPAY_WEBHOOK_SECRET="your-webhook-secret"

# Credit Bureau APIs
CIBIL_API_KEY="your-cibil-api-key"
CIBIL_API_SECRET="your-cibil-secret"
EQUIFAX_API_KEY="your-equifax-api-key"

# E-Sign Provider
AADHAAR_ESIGN_API_KEY="your-aadhaar-esign-key"
AADHAAR_ESIGN_API_URL="https://api.esign.gov.in"

# AI Provider
AI_API_KEY="your-openai-api-key"

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_NAME="Rental Living OS"
```

### Database Setup

```bash
# Generate Prisma client
bun run db:generate

# Push schema changes
bun run db:push

# Run migrations (production)
bun run db:migrate

# Reset database
bun run db:reset
```

---

## ⚙️ Configuration

### Tailwind CSS

The project uses Tailwind CSS 4 with custom configuration:

```typescript
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6366f1',
          foreground: '#ffffff',
        },
        // Custom colors
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
}
```

### shadcn/ui Components

All shadcn/ui components are pre-installed in `src/components/ui/`. To add more:

```bash
npx shadcn@latest add [component-name]
```

### Prisma Configuration

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"  // Development
  // provider = "mysql"  // Production
  url      = env("DATABASE_URL")
}
```

---

## 🔒 Security

### Authentication Security

- **JWT Tokens**: Secure, HTTP-only cookies
- **CSRF Protection**: Built into Next.js
- **Rate Limiting**: Recommended for production
- **Session Management**: 7-day expiry with refresh

### Data Security

- **Encryption**: AES-256 for sensitive data (Aadhaar, bank accounts)
- **Hashing**: bcrypt for passwords
- **Input Validation**: Zod schemas for all inputs
- **SQL Injection**: Protected by Prisma ORM

### API Security

```typescript
// Example rate limiting (recommended for production)
import rateLimit from 'express-rate-limit'

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
})
```

### Best Practices

1. **Never commit `.env` files**
2. **Use HTTPS in production**
3. **Enable CSP headers**
4. **Regular dependency updates**
5. **Audit logs for sensitive operations**
6. **PII encryption at rest**

---

## 🗺 Roadmap

### Phase 1: MVP ✅ (Completed)

- [x] User authentication (Phone OTP)
- [x] Home management
- [x] Expense tracking
- [x] Settlement algorithm
- [x] AI-powered expense entry

### Phase 2: B2B Features ✅ (Completed)

- [x] Landlord portal
- [x] Property management
- [x] Subscription plans
- [x] Maintenance tracking

### Phase 3: Financial Features ✅ (Completed)

- [x] Credit score integration
- [x] Credit building program
- [x] Bureau reporting

### Phase 4: Legal & Compliance ✅ (Completed)

- [x] E-signing with Aadhaar
- [x] Legal templates
- [x] Audit trails

### Phase 5: Scale & Launch (Q2 2024)

- [ ] Push notifications (FCM)
- [ ] Email notifications
- [ ] Mobile app (React Native)
- [ ] Multi-language support (Hindi, Tamil, etc.)
- [ ] Production deployment

### Phase 6: Advanced Features (Q3 2024)

- [ ] Predictive analytics
- [ ] Automated rent collection
- [ ] Integration with utility providers
- [ ] Marketplace for services
- [ ] Insurance partnerships

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

### Development Setup

```bash
# Fork and clone
git clone https://github.com/yourusername/rental-living-os.git

# Create feature branch
git checkout -b feature/amazing-feature

# Make changes and commit
git commit -m "Add amazing feature"

# Push and create PR
git push origin feature/amazing-feature
```

### Coding Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: Run `bun run lint` before commits
- **Formatting**: Prettier configuration included
- **Commits**: Conventional commit messages

### Pull Request Process

1. Update documentation for new features
2. Add tests for new functionality
3. Ensure all linting passes
4. Request review from maintainers

---

## 📊 Project Statistics

| Metric | Value |
|--------|-------|
| Total Models | 25+ |
| API Endpoints | 30+ |
| UI Components | 40+ |
| Lines of Code | ~15,000 |
| Test Coverage | TBD |

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 Rental Living OS

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React Framework
- [Prisma](https://www.prisma.io/) - Next-generation ORM
- [shadcn/ui](https://ui.shadcn.com/) - Beautiful components
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS
- [Splitwise](https://www.splitwise.com/) - Inspiration for expense splitting

---

<div align="center">
**Built with ❤️ for India's Shared Living Community**

[Website](https://rentallivingos.com) • [Documentation](https://docs.rentallivingos.com) • [Support](mailto:support@rentallivingos.com)

