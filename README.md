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
