# CampusCrave (formerly CampusPulse)

**Swiggy Food for Thought 2.0 Prototype** — Transparent campus food demand intelligence and coordinated **Smart Meal Windows** for students, restaurant partners, and campus administrators.

## Features
- **Product Rename**: Fully rebranded user-facing UI and documentation to **CampusCrave** (internal file/DB path `data/campuspulse-db.json` retained for backward compatibility).
- **Secure Authentication & Multi-Tenant Roles**:
  - Password hashing via Node.js `crypto.scrypt` with random per-user salts and `timingSafeEqual` verification.
  - Server-managed `HttpOnly` `SameSite=Lax` sessions storing only SHA-256 token hashes.
  - Server-enforced roles: **Student**, **Restaurant Partner**, **Campus Administrator**.
- **Dual Modes**:
  - **Demo Mode**: Pre-seeded **Amrita Vishwa Vidyapeetham, Chennai** (default) plus IIT Madras, SRM Chennai, and VIT Vellore with hostels, restaurants, windows, and historical orders.
  - **Manual Mode**: Campus Administrators register and configure their own campus (name, location, hostels, departments) with **zero fabricated historical orders**.
- **Transparent Demand Engine** (`src/lib/demand-engine.ts`):
  - Weighted rule-based scoring (30% student preferences, 35% active window participation, 20% historical orders, 15% meal timing & campus context).
  - Safely handles missing historical data by reporting `historicalDataAvailable: false` and contributing `0 pts` rather than inventing history.
- **Delivery Cost Estimation** (`src/lib/delivery-cost.ts`):
  - Configurable prototype estimator computing **Estimated Individual Delivery Cost**, **Estimated Coordinated Delivery Cost**, **Estimated Savings per Student**, **Estimated Total Batch Savings**, and rider trips reduced.
- **Swiggy MCP Integration Adapter** (`src/lib/swiggy-mcp.ts`):
  - Clean fallback interface clearly marked **offline** when MCP credentials/endpoints are not configured.

# CampusCrave 🍱
### Predict Campus Food Demand. Coordinate Orders. Make Campus Dining Smarter.

**CampusCrave** is an AI-powered campus food demand intelligence and coordinated ordering prototype designed to improve how college students discover, organize, and access food.

Instead of treating every student order as an isolated transaction, CampusCrave introduces **Meal Windows** — coordinated ordering sessions that bring students with similar food preferences and delivery needs together.

By combining campus-level demand signals, student preferences, participation trends, and restaurant preparation capacity, CampusCrave demonstrates how food demand can be organized more intelligently.

> **Core idea:** Don't just deliver food. Predict and coordinate the demand for food.



## 🚀 The Problem

College students often face a set of food-ordering challenges:

- Delivery costs can make small individual orders less economical.
- Students living in different hostels and PGs may order separately despite having similar needs.
- Restaurants may have limited visibility into upcoming campus demand.
- Individual ordering patterns can make it harder to coordinate preparation and fulfilment efficiently.

Traditional food-ordering platforms primarily respond to orders as they arrive. CampusCrave explores a complementary approach: **understanding and coordinating demand before orders become fragmented individual transactions.**

## 💡 Our Solution: CampusCrave

CampusCrave introduces a campus-focused demand intelligence layer with a collective ordering concept called **Meal Windows**.

A Meal Window allows students to join a shared ordering session based on food preferences, campus location, budget, and participation thresholds.

The platform estimates how coordinated participation could improve delivery economics while giving restaurants a clearer view of potential demand.

### How it works

1. **Understand campus demand** – Analyze student preferences, active Meal Windows, historical order signals, and meal-time context.
2. **Discover food opportunities** – Explore campus clusters, nearby restaurants, cuisines, and active Meal Windows.
3. **Create or join a Meal Window** – Students create a group ordering session or join an existing one.
4. **Coordinate participation** – Track participants, preferences, and progress toward the session threshold.
5. **Estimate delivery efficiency** – Compare estimated individual and coordinated delivery costs.
6. **Support restaurant preparation** – Provide demand insights and preparation commitments through the restaurant dashboard.



## ✨ Key Features

### 1. Campus Demand Intelligence
- Weighted demand scoring based on multiple campus signals.
- Cuisine-level demand insights.
- Transparent factor breakdowns.
- Demand contribution and signal explanations.

### 2. Smart Meal Windows
- Create public or private Meal Windows.
- Join and leave active sessions.
- Configure cuisine preferences and participation thresholds.
- Track participant counts and session progress.
- Validate duplicate participation and capacity.

### 3. Estimated Delivery Savings
- Compare estimated individual and coordinated delivery costs.
- Account for participant count, distance, batch capacity, and cluster overlap.
- Display estimated savings per student and total batch savings.
- Show estimated rider trips saved.

*All savings and delivery costs are estimates in this prototype, not guaranteed Swiggy prices.*

### 4. Campus and Hostel Clusters
- Campus-specific food discovery.
- Hostel and PG cluster selection.
- Cluster-level participation signals.
- Seeded Amrita Vishwa Vidyapeetham, Chennai demo environment.

### 5. Restaurant Partner Dashboard
- Demand forecast overview.
- Actual-versus-forecast demand indicators.
- Restaurant preparation commitments.
- Menu and demand-related insights.

### 6. Student Preferences
- Food and cuisine preferences.
- Budget and dietary preferences.
- Personalized food discovery.
- Persistent preference management in the local demo.

### 7. Demo Experience
- Preloaded campus and restaurant data.
- Seeded student profiles and historical order signals.
- Ready-to-explore Meal Windows.
- Demo database reset to restore the seeded state.



## 🧠 Demand Intelligence Engine

CampusCrave currently uses a transparent, rule-based weighted scoring model.

The prototype combines four demand factors:

| Demand factor | Weight |
|---|---:|
| Student preferences | 30% |
| Active Meal Window participation | 35% |
| Historical order signals | 20% |
| Meal timing and campus context | 15% |
| **Total** | **100%** |

The weighted model is designed to make demand signals understandable rather than presenting an unexplained prediction.

Each factor contributes to the overall demand score, and the interface exposes the factor breakdown for inspection.

**Current implementation:** This is a rule-based demand intelligence engine, not a trained machine-learning model. The architecture is intended to support future integration of richer campus demand data and predictive models.



## 🏗️ System Architecture

CampusCrave follows a Next.js application architecture with separate interface, API, state, and business-logic layers.

```text
CampusCrave
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── state/
│   │   │   ├── windows/
│   │   │   ├── preferences/
│   │   │   ├── restaurant/
│   │   │   └── reset/
│   │   │
│   │   ├── create-window/
│   │   ├── join/
│   │   ├── meal-window/
│   │   ├── profile/
│   │   └── restaurant/
│   │
│   ├── components/
│   ├── data/
│   ├── lib/
│   │   ├── db.ts
│   │   ├── seed-data.ts
│   │   ├── demand-engine.ts
│   │   ├── delivery-cost.ts
│   │   └── swiggy-mcp.ts
│   │
│   ├── store/
│   └── types/
│
├── data/
├── public/
├── CAMPUSCrave_AUDIT.md
├── CAMPUSCrave_DEMO_GUIDE.md
├── package.json
└── README.md
```

### Backend and API

The prototype includes API routes for:

| Endpoint | Purpose |
|---|---|
| `GET /api/state` | Retrieve application state |
| `GET /api/windows` | Retrieve Meal Windows |
| `POST /api/windows` | Create a Meal Window |
| `POST /api/windows/[id]/join` | Join a Meal Window |
| `POST /api/windows/[id]/leave` | Leave a Meal Window |
| `/api/preferences` | Manage student preferences |
| `/api/restaurant/prep` | Manage restaurant preparation commitments |
| `/api/reset` | Reset the local demo database |

The local JSON persistence layer is used to support the prototype without requiring an external database service.

---

## 🛠️ Technology Stack

| Technology | Usage |
|---|---|
| Next.js 16 | Application framework |
| React 19 | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS 4 | Styling |
| Zustand | Client-side state management |
| Framer Motion | UI animations |
| Radix UI | Accessible UI primitives |
| Lucide React | Icons |
| Local JSON persistence | Prototype data storage |

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (compatible with the installed Next.js version)
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Tanvee18/Swiggy-CampusCrave.git
```

### 2. Navigate to the project

```bash
cd Swiggy-CampusCrave
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server
>>>>>>> 2e9cd05cb4bb05316e801270506e25177808071a

## Tech Stack
- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript**
- **Tailwind CSS v4** · **Framer Motion** · **Radix UI** · **Lucide React**
- **Zustand** (client state synced to server APIs)
- **Persistent Store**: Local atomic JSON database (`data/campuspulse-db.json`)

## Setup & Running Locally
```powershell
cd D:\swiggy\campus-pulse
npm install
npm run dev
```
Open **http://localhost:3000**.


## Seeded Demo Accounts (Demo Mode — Amrita Chennai)
All seeded demo accounts use password: `CampusDemo@123`

| Role | Email | Capabilities |
| --- | --- | --- |
| **Student** | `student@amrita.demo` | Explore demand, create/join/leave windows, manage preferences |
| **Restaurant Partner** | `partner@amrita.demo` | Owns *Biryani Bliss*; manage menu, commit batch prep, view forecasts |
| **Campus Administrator** | `admin@amrita.demo` | Configure campus, add hostels/restaurants, view users, reset Demo Mode data |

## Key API Endpoints
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Public Onboarding**: `GET /api/campuses?mode=demo|manual`
- **Protected State**: `GET /api/state` (strictly scoped to session user's campus & mode)
- **Meal Windows**: `POST /api/windows`, `POST /api/windows/[id]/join`, `POST /api/windows/[id]/leave`
- **Preferences**: `PATCH /api/preferences`
- **Restaurant Partner**: `POST /api/restaurant/prep`, `PATCH /api/restaurant/manage`
- **Campus Admin**: `PATCH /api/admin/campus`, `POST /api/admin/restaurants`, `GET /api/admin/users`
- **Demo Reset (Demo Admin only)**: `POST /api/reset` (preserves all Manual Mode data)

## Known Limitations
- Local JSON file storage (`data/campuspulse-db.json`) is suited for single-instance demos, not multi-server cloud deployments.
- Swiggy MCP and Google Maps APIs are **not live** in this environment; CampusCrave uses documented fallbacks and a clearly labelled simulated hostel cluster map.
- Demand intelligence is a transparent **rule-based weighted model**, not a trained ML model.
- Delivery fees and savings are **prototype estimates**, not live Swiggy quotations.
=======
### 5. Open the application

Visit:

```text
http://localhost:3000
```

### Available commands

```bash
npm run dev      # Start development server
npm run build    # Create production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

---

## 🎓 Demo Environment

CampusCrave includes a seeded demo environment for exploring its functionality.

**Included campus:** Amrita Vishwa Vidyapeetham, Chennai.

The demo environment includes:

- Gargi Bhawan
- Kashyap Bhawan
- PG – Vengal Gate
- Seeded student profiles
- Sample restaurants and menus
- Preloaded Meal Windows
- Historical order signals

### Suggested demo walkthrough

1. Open the CampusCrave dashboard.
2. Explore the campus demand Crave and factor breakdown.
3. Browse available Meal Windows.
4. Join an existing Meal Window.
5. Create a new Meal Window.
6. Explore estimated delivery savings.
7. Open the restaurant dashboard.
8. Inspect preparation commitments.
9. Visit the profile page to explore preferences and the demo reset option.

For a more detailed walkthrough, see [`CAMPUSCrave_DEMO_GUIDE.md`](./CAMPUSCrave_DEMO_GUIDE.md).

---

## 🔌 Swiggy Ecosystem Integration

CampusCrave is designed around the possibility of integrating with the Swiggy ecosystem.

The project includes a Swiggy MCP adapter placeholder to define an integration boundary.

Potential future integration areas include:

- Restaurant and menu discovery.
- Restaurant availability and serviceability.
- Order creation and fulfilment.
- Delivery fee and delivery estimates.
- Campus-level demand insights.

**Integration status:** The current prototype uses seeded demo data and simulated fallback behaviour. It does not claim to make live Swiggy API calls or place real orders. Actual integration requires the relevant authorized MCP tools, API access, and credentials.

---

## 📊 Current Prototype Scope and Limitations

CampusCrave is a functional prototype intended to demonstrate the product concept and its workflows.

| Component | Current status |
|---|---|
| Meal Window creation and participation | Implemented |
| Student preference management | Implemented |
| Demand scoring | Rule-based |
| Delivery cost comparison | Estimated |
| Restaurant dashboard | Demo implementation |
| Campus and hostel clusters | Seeded demo data |
| Map experience | Simulated |
| Data persistence | Local JSON |
| Swiggy MCP integration | Adapter placeholder |
| Live order placement | Not implemented |
| Trained ML prediction | Not implemented |

### Important technical considerations

- The local JSON database is intended for local demonstrations, not concurrent production workloads.
- Seeded historical orders and student profiles are demo inputs.
- Delivery estimates are illustrative and are not live Swiggy quotations.
- The map experience does not use live map or location services.
- Production deployment would require secure authentication, a production database, access controls, monitoring, and authorized platform integrations.

---

## 🚀 Future Scope

Potential improvements include:

- Machine-learning-based campus demand forecasting.
- Live restaurant availability and menu integration.
- Authorized Swiggy MCP integration.
- Real-time campus cluster and fulfilment coordination.
- Production-grade database and authentication.
- Dynamic delivery estimates using live platform data.
- Pilot deployment across multiple college campuses.
- Demand forecasting and preparation analytics for restaurant partners.

---

## 📁 Project Documentation

- [`CAMPUSCrave_DEMO_GUIDE.md`](./CAMPUSCrave_DEMO_GUIDE.md) – Demo walkthrough and evaluator guidance.
- [`CAMPUSCrave_AUDIT.md`](./CAMPUSCrave_AUDIT.md) – Technical audit, implementation details, and known limitations.

---

## 🎯 Project Context

CampusCrave is developed as a prototype concept for **Swiggy Food for Thought 2.0**, exploring what Swiggy could build next for India's college students.

The central proposition is to move beyond isolated food orders and explore a coordinated, demand-aware campus food experience that can create value for students, restaurants, and the fulfilment ecosystem.

---

*CampusCrave — Don't just order food. Shape the demand.*

