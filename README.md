# CampusCrave 🍱

### Predict Campus Food Demand. Coordinate Orders. Make Campus Dining Smarter.

**CampusCrave** is a prototype concept for **Swiggy Food for Thought 2.0**. It explores a campus-focused food demand intelligence and coordinated ordering experience for students, restaurant partners, and campus administrators.

Instead of treating every student order as an isolated transaction, CampusCrave introduces **Smart Meal Windows**: coordinated ordering sessions that bring students with similar food preferences and delivery needs together.

> **Core idea:** Don't just deliver food. Predict and coordinate the demand for food.

---

## The Problem

College students often face several food-ordering challenges:

- Delivery fees can make small individual orders less economical.
- Students in nearby hostels and PGs may order separately despite having similar needs.
- Restaurants may have limited visibility into upcoming campus demand.
- Fragmented orders can make preparation and fulfilment harder to coordinate.

CampusCrave explores a complementary approach: understanding and coordinating demand before it becomes fragmented into individual transactions.

## The CampusCrave Solution

A **Meal Window** is a shared ordering session that students can join based on food preferences, campus location, budget, and participation thresholds.

The prototype estimates how coordinated participation could affect delivery economics and gives restaurant partners visibility into potential demand and preparation commitments.

### How it works

1. **Understand campus demand** — use available student preferences, active Meal Windows, historical order signals, and meal-time context.
2. **Discover food opportunities** — explore campus clusters, restaurants, cuisines, and active Meal Windows.
3. **Create or join a Meal Window** — students create a coordinated session or join an existing one.
4. **Coordinate participation** — track participants, preferences, and progress toward the session threshold.
5. **Estimate delivery efficiency** — compare estimated individual and coordinated delivery costs.
6. **Support restaurant preparation** — provide demand insights and preparation commitments through the restaurant dashboard.

---

## Key Features

### Campus Demand Intelligence
- Weighted demand scoring based on multiple campus signals.
- Cuisine-level demand insights.
- Transparent factor breakdowns and explanations.
- Clear indication when historical data is unavailable.

### Smart Meal Windows
- Create public or private Meal Windows.
- Join and leave active sessions.
- Configure cuisine preferences and participation thresholds.
- Track participant counts and session progress.
- Validate duplicate participation and capacity.

### Estimated Delivery Savings
- Compare estimated individual and coordinated delivery costs.
- Account for participant count, distance, batch capacity, and cluster overlap.
- Display estimated savings per student and total batch savings.
- Estimate rider trips reduced.

*All delivery costs and savings are prototype estimates, not guaranteed Swiggy prices.*

### Campus and Hostel Clusters
- Campus-specific food discovery.
- Hostel and PG cluster selection.
- Cluster-level participation signals.
- Seeded Amrita Vishwa Vidyapeetham, Chennai demo environment.

### Restaurant Partner Dashboard
- Demand forecast overview and demand insights.
- Restaurant preparation commitments.
- Owner-gated menu management.
- Restaurant-specific management access.

### Student Preferences
- Food and cuisine preferences.
- Budget and dietary preferences.
- Preference-based food discovery.
- Persistent preference management.

### Authentication and Role-Based Access
- Registration, login, and logout.
- Password hashing using Node.js `crypto.scrypt` with per-user random salts.
- Server-managed `HttpOnly`, `SameSite=Lax` session cookies.
- Session tokens stored as SHA-256 hashes in the database.
- Server-side role checks, campus scoping, and restaurant ownership checks.

---

## User Roles and Access

| Role | Main capabilities |
|---|---|
| **Student** | Explore demand, manage preferences, create Meal Windows, and join or leave sessions. |
| **Restaurant Partner** | Manage their restaurant's menu and preparation commitments, and view relevant demand insights. |
| **Campus Administrator** | Configure campus information, manage campus users and restaurants, and access permitted campus-wide controls. |

Access is enforced by the server. The application should not rely on frontend-only role checks for security.

## Demo Mode and Manual Mode

CampusCrave supports two separate operating modes.

### Demo Mode

The seeded demo environment includes:

- Amrita Vishwa Vidyapeetham, Chennai (default).
- IIT Madras.
- SRM Chennai.
- VIT Vellore.
- Sample students, hostels, restaurants, Meal Windows, and historical order signals.

The Demo Mode reset endpoint is restricted to an authenticated Demo Mode Campus Administrator. It is designed to reset demo data without deleting Manual Mode records.

### Manual Mode

Manual Mode allows a Campus Administrator to register and configure a campus with information such as:

- Campus name and location.
- Hostel or residential clusters.
- Departments or campus groups.
- Campus restaurants.

Students and Restaurant Partners can register under an existing Manual Mode campus.

**Manual Mode does not fabricate historical orders.** When historical order data is unavailable, the demand engine identifies that limitation and uses the available signals.

---

## Demand Intelligence Engine

CampusCrave currently uses a transparent, rule-based weighted scoring model. It is **not a trained machine-learning model**.

| Demand factor | Weight |
|---|---:|
| Student preferences | 30% |
| Active Meal Window participation | 35% |
| Historical order signals | 20% |
| Meal timing and campus context | 15% |
| **Total** | **100%** |

When historical order data is unavailable, the engine reports `historicalDataAvailable: false` and does not invent historical observations. The historical component contributes zero points in that situation.

The factor breakdown is exposed so users can understand the signals contributing to the demand score.

## Delivery Cost Estimation

The prototype delivery-cost estimator compares:

- Estimated Individual Delivery Cost.
- Estimated Coordinated Delivery Cost.
- Estimated Savings per Student.
- Estimated Total Batch Savings.
- Estimated rider trips reduced.

The estimates use prototype inputs such as participant count, distance, batch capacity, and cluster overlap. They are illustrative and are not live Swiggy delivery quotations.

---

## System Architecture

CampusCrave is built as a Next.js application with interface, API, state, and business-logic layers.

```text
CampusCrave
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   ├── campuses/
│   │   │   ├── state/
│   │   │   ├── windows/
│   │   │   ├── preferences/
│   │   │   ├── restaurant/
│   │   │   ├── admin/
│   │   │   └── reset/
│   │   ├── login/
│   │   ├── register/
│   │   ├── admin/
│   │   ├── create-window/
│   │   ├── join/
│   │   ├── meal-window/
│   │   ├── profile/
│   │   └── restaurant/
│   ├── components/
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── db.ts
│   │   ├── scope.ts
│   │   ├── seed-data.ts
│   │   ├── demand-engine.ts
│   │   ├── delivery-cost.ts
│   │   └── swiggy-mcp.ts
│   ├── store/
│   └── types/
├── data/
│   └── campuspulse-db.json
├── public/
├── README.md
├── CHANGELOG.md
└── package.json
```

The database filename `data/campuspulse-db.json` is retained internally for compatibility; the user-facing product name is CampusCrave.

### Backend and data isolation

The current prototype uses a local JSON persistence layer with a version 2 schema containing user and session collections. Authenticated API responses are scoped to the user's campus and mode. Restaurant management operations also check restaurant ownership.

This storage approach is intended for a local, single-instance prototype. It is not a production-ready shared database for multi-instance hosting.

---

## Technology Stack

| Technology | Usage |
|---|---|
| Next.js 16 | Application framework and API routes |
| React 19 | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS 4 | Styling |
| Zustand | Client-side state management |
| Framer Motion | UI animations |
| Radix UI | Accessible UI primitives |
| Lucide React | Icons |
| Node.js `crypto` | Password hashing and token hashing |
| Local JSON persistence | Prototype data storage |

---

## Getting Started

### Prerequisites

Install Node.js compatible with the installed Next.js version, npm, and Git.

### 1. Clone the repository

```bash
git clone https://github.com/Tanvee18/Swiggy-CampusPulse.git
```

### 2. Navigate to the project

```bash
cd Swiggy-CampusPulse
```

If you already have the project locally:

```powershell
cd D:\swiggy\campus-pulse
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

### 5. Open the application

Visit [http://localhost:3000](http://localhost:3000).

### Available commands

```bash
npm run dev      # Start the development server
npm run build    # Create a production build
npm run start    # Start the production server
npm run lint     # Run ESLint, if configured
```

---

## Demo Accounts

The seeded Demo Mode accounts use the following password:

`CampusDemo@123`

| Role | Email | Capabilities |
|---|---|---|
| **Student** | `student@amrita.demo` | Explore demand, create/join/leave Meal Windows, manage preferences. |
| **Restaurant Partner** | `partner@amrita.demo` | Owns *Biryani Bliss*; manage menu, commit batch preparation, view forecasts. |
| **Campus Administrator** | `admin@amrita.demo` | Configure campus, add hostels/restaurants, view users, reset Demo Mode data. |

These are demonstration credentials. Do not reuse them as production credentials or expose seeded demo accounts as real user accounts in a public production deployment.

---

## API Overview

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/register` | `POST` | Register an account. |
| `/api/auth/login` | `POST` | Authenticate an account. |
| `/api/auth/logout` | `POST` | End the current session. |
| `/api/auth/me` | `GET` | Retrieve the authenticated user's session context. |
| `/api/campuses` | `GET` | Retrieve campuses available for onboarding by mode. |
| `/api/state` | `GET` | Retrieve state scoped to the authenticated user's campus and mode. |
| `/api/windows` | `POST` | Create a Meal Window. |
| `/api/windows/[id]/join` | `POST` | Join a Meal Window. |
| `/api/windows/[id]/leave` | `POST` | Leave a Meal Window. |
| `/api/preferences` | `PATCH` | Update student preferences. |
| `/api/restaurant/prep` | `POST` | Submit restaurant preparation commitments. |
| `/api/restaurant/manage` | `PATCH` | Manage permitted restaurant information and menu data. |
| `/api/admin/campus` | `PATCH` | Update campus configuration. |
| `/api/admin/restaurants` | `POST` | Add a restaurant under the administrator's campus. |
| `/api/admin/users` | `GET` | View users in the administrator's campus. |
| `/api/reset` | `POST` | Reset Demo Mode data for an authorized Demo Mode Campus Administrator. |

Protected endpoints require the application's authenticated session. Server-side authorization and campus/mode scoping are required for protected operations.

---

## Testing and Verification

The reported implementation verification includes:

- Production build completed successfully.
- TypeScript checks passed during the production build.
- 26 routes compiled in the reported build.

The following checks were **not yet confirmed as completed** in the implementation report:

- Interactive end-to-end testing of all three roles.
- Manual Mode registration and campus setup scenarios.
- Cross-campus access rejection.
- Verification that Demo Mode reset preserves Manual Mode data.
- A separate `npm run lint` run.

Before public deployment, complete these tests and review the storage architecture, session behaviour, environment configuration, and production security.

---

## Swiggy Ecosystem Integration

CampusCrave includes a Swiggy MCP adapter boundary in `src/lib/swiggy-mcp.ts`.

Potential future integration areas include restaurant and menu discovery, availability and serviceability, order creation and fulfilment, delivery estimates, and campus-level demand insights.

**Integration status:** The current adapter uses an offline fallback. No live Swiggy MCP endpoint, credentials, or verified live tool connection is configured. The prototype does not place real Swiggy orders or make verified live Swiggy API calls.

Actual integration requires authorized MCP tools or API access and the relevant credentials.

---

## Current Limitations

| Component | Current status |
|---|---|
| Meal Window creation and participation | Implemented in prototype |
| Student preference management | Implemented in prototype |
| Authentication and role authorization | Implemented; requires full end-to-end security testing |
| Demo and Manual modes | Implemented; requires scenario testing |
| Campus and restaurant scoping | Implemented; requires cross-tenant testing |
| Demand scoring | Transparent rule-based model |
| Delivery cost comparison | Estimated prototype values |
| Restaurant dashboard | Prototype implementation |
| Hostel map | Simulated; no live map service |
| Data persistence | Local JSON; single-instance prototype only |
| Swiggy MCP integration | Offline adapter placeholder |
| Live order placement | Not implemented |
| Trained ML prediction | Not implemented |

### Production deployment considerations

Before deploying for real users:

- Replace local JSON persistence with a production database that supports durable storage and concurrent access.
- Ensure sessions work reliably across multiple application instances.
- Configure production secrets and secure cookie settings.
- Review seeded demo accounts and restrict demo reset functionality.
- Complete authentication, authorization, and cross-campus isolation tests.
- Configure monitoring, backups, and operational safeguards.
- Obtain authorized Swiggy integration access before claiming live platform connectivity.

---

## Future Scope

- Machine-learning-based campus demand forecasting.
- Live restaurant availability and menu integration.
- Authorized Swiggy MCP integration.
- Real-time campus cluster and fulfilment coordination.
- Production-grade database and session infrastructure.
- Dynamic delivery estimates using authorized live platform data.
- Pilot deployment across multiple college campuses.
- Demand forecasting and preparation analytics for restaurant partners.

---

## Project Documentation

- [`CHANGELOG.md`](./CHANGELOG.md) — implementation changes.
- [`CAMPUSCrave_DEMO_GUIDE.md`](./CAMPUSCrave_DEMO_GUIDE.md) — demo walkthrough and evaluator guidance.
- [`CAMPUSCrave_AUDIT.md`](./CAMPUSCrave_AUDIT.md) — technical audit, implementation details, and known limitations.

---

## Project Context

CampusCrave is developed as a prototype concept for **Swiggy Food for Thought 2.0**, exploring what Swiggy could build next for India's college students.

The central proposition is to move beyond isolated food orders and explore a coordinated, demand-aware campus food experience that can create value for students, restaurants, and the fulfilment ecosystem.

---

*CampusCrave — Don't just order food. Shape the demand.*
