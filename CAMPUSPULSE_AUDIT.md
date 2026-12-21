# CampusPulse — Audit & Architecture Report

## 1. Original Implementation
The original prototype was a client-only Next.js 16 App Router application using React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide icons, and Zustand (`localStorage`). It contained 6 UI routes (`/`, `/meal-window/[id]`, `/join/[id]`, `/create-window`, `/restaurant`, `/profile`) backed by static files in `src/data/`.

## 2. Hardcoded Values Identified & Removed
| Area | Previous Hardcoded Behavior | Resolution |
| --- | --- | --- |
| Live student activity counter | `Math.random()` delta every 4.5s in `src/app/page.tsx` | Removed. Displays actual unique participant count across active windows from `/api/state`. |
| Demand scores & campus scaling | Static `demandPulse` array + hardcoded multipliers (`1.35`, `1.5`, `0.72`, `0.85`) | Replaced by deterministic `computeCuisineDemandScores` & `computeCampusDemandSummary` in `src/lib/demand-engine.ts`. |
| Delivery fee & savings | Hardcoded `originalFee = 35`, `estimatedFee = 8 or 12` in window creation and static numbers in seed data | Replaced by configurable `calculateWindowDeliveryCost` in `src/lib/delivery-cost.ts`. |
| Window participants ("Friends Joined") | Hardcoded rotating list of 5 names (`Rahul, Ananya, Karthik, Meera, Vikram`) | Replaced by actual persisted `participants[]` stored per `SmartMealWindow`. |
| AI insight explanations | Hardcoded `31%` velocity, `0.28` cluster ratio, `82 + savingsPercent / 5` score | Replaced by real `scoreWindowRecommendation` reasons and `CuisineDemandScore.factors[]`. |
| Restaurant partner metrics | Hardcoded `"+24% vs last week"`, `"92% confidence"`, `"Save ~14m"`, invented `competitorAnalysis`, local-only `prepCommitted` state | Replaced by `computeRestaurantForecast` using the exact same database state + persisted `POST /api/restaurant/prep`. |
| Demand Pulse hero stats | Hardcoded `"₹10"` avg fee and `liveCount + 2` | Replaced by live computed averages and actual open slot counts. |
| Legacy static mock files | `src/data/campuses.ts`, `src/data/restaurants.ts`, `src/data/meal-windows.ts` | Removed and consolidated into `src/lib/seed-data.ts` -> persistent JSON DB. |

## 3. Simulated Features Identified
- **Demand scoring**: Rule-based weighted scoring model (NOT machine learning).
- **Campus map**: Visual hostel cluster map (`CampusMapPanel.tsx`) using normalized coordinates (`mapX`, `mapY`) — clearly labelled **Simulated Map** because no Google Maps API credentials are configured.
- **Seeded student cohort & historical orders**: 17 seeded demo student profiles and 10 historical orders across 3 campuses (`iit-madras`, `srm-chennai`, `vit-vellore`) clearly labelled as demo data.
- **Delivery quotations**: Prototype formula estimates, not live Swiggy delivery quotes.

## 4. Features Upgraded
- Persistent backend database (`data/campuspulse-db.json`) via atomic file writes in `src/lib/db.ts`.
- Full synchronization between student actions (join, leave, create, preference updates) and the Restaurant Partner Dashboard.
- Duplicate join prevention, expired window handling, capacity enforcement, and input validation on API routes.
- Campus + hostel cluster discovery and filtering (`My Hostel`, `Live Now`, cuisine chips).
- Transparent "Rule-Based" formula disclosure & expandable factor breakdown on Home and Meal Window Detail pages.
- One-click **Reset Demo Database** button in Profile (`/profile`) for repeatable hackathon demos.

## 5. New Architecture
```text
src/
├── app/api/
│   ├── state/route.ts               # GET persistent DB + demand summary + MCP status
│   ├── windows/route.ts             # POST create Smart Meal Window
│   ├── windows/[id]/join/route.ts   # POST join window (validated, persistent)
│   ├── windows/[id]/leave/route.ts  # POST leave window
│   ├── preferences/route.ts         # PATCH campus, hostel cluster, budget, cuisines, theme
│   ├── restaurant/prep/route.ts     # POST toggle persistent batch prep commitment
│   └── reset/route.ts               # POST reset demo JSON DB to seeded baseline
├── lib/
│   ├── db.ts                        # Atomic JSON file persistence (data/campuspulse-db.json)
│   ├── seed-data.ts                 # Deterministic demo seed data
│   ├── demand-engine.ts             # Transparent weighted scoring + explainable recs + restaurant forecast
│   ├── delivery-cost.ts             # Configurable delivery cost & rider-trip savings model
│   └── swiggy-mcp.ts                # Clean MCP integration adapter (documented fallback)
├── store/index.ts                   # Backend-synced Zustand store + derived selectors
└── types/index.ts                   # Shared TypeScript domain & API models
```

## 6. Demand Calculation Methodology
`computeCuisineDemandScores` uses a transparent, deterministic weighted sum (0–100):
- **Student Preferences — 30%**: share of seeded campus students preferring the cuisine.
- **Active Window Participation — 35%**: actual participants across live/upcoming windows matching the cuisine.
- **Historical Orders — 20%**: recorded past order item counts for the cuisine on that campus.
- **Timing & Campus Context — 15%**: deterministic meal-slot affinity (lunch/evening/dinner/late-night), weekend adjustment, and campus occasion note.

Every score exposes its exact `factors[]` breakdown so users and judges can inspect why a cuisine or window ranks highly.

## 7. Delivery Cost Estimation Model
`calculateWindowDeliveryCost` (`src/lib/delivery-cost.ts`) computes:
- **Individual Estimated Fee** = `baseDispatchFee + avgDistanceKm * perKmRate + platformFeePerOrder`
- **Coordinated Trips** = `ceil(participants / batchCapacity)`
- **Cluster Efficiency** = `1 - clusterDiscountFactor * largestHostelClusterShare`
- **Coordinated Fee per Student** = `max(minFloor, (tripCosts + handlingAndPlatform) * clusterEfficiency / participants)`

Outputs include `individualEstimatedFee`, `coordinatedEstimatedFee`, `savingsPerStudent`, `totalEstimatedSavings`, `riderTripsSaved`, and a human-readable `formulaSummary`.

## 8. Backend & Database Details
- Storage: local server-side JSON database (`data/campuspulse-db.json`), auto-seeded on first request via `readDb()`.
- Persistence: survives page reloads, route switches, and Next.js dev server restarts.
- Note: For multi-user cloud production, swap `src/lib/db.ts` with Postgres/Supabase/Prisma without changing API or UI contracts.

## 9. Swiggy MCP Integration Status
- Status: **Not live / fallback active**.
- File: `src/lib/swiggy-mcp.ts`
- No Swiggy MCP server URL, credentials, or verified tool definitions are present in this environment. No endpoints or responses have been fabricated. The UI explicitly displays **"Demo dataset (MCP offline)"**.

## 10. Testing & Verification Results
- `Math.random()` scan: **0 usages** in demand, activity, window, or fee calculations (only an unused `generateId` helper in `src/lib/utils.ts`).
- Production build (`npm run build`): **Passed (exit code 0)** — TypeScript passed cleanly and all 14 routes compiled (7 UI pages + 7 dynamic API routes).

## 11. Remaining Limitations
- Single-demo-user session (`user-001`) with no real authentication.
- Local JSON file DB is suited for single-instance demos, not concurrent multi-server production traffic.
- Real Swiggy MCP restaurant/menu calls and Google Maps rendering await credentials and official tool access.
- Real historical Swiggy order streams would be needed before replacing the rule-based engine with an ML model.

## 12. Final UI Polish & Demo Readiness Changes
1. **Demand Factor Visibility**: Both `DemandPulseHero.tsx` and `CampusPulseInsightCard.tsx` now display the 4 weighted demand factors (**Student Preferences 30%**, **Active Window Participation 35%**, **Historical Orders 20%**, **Timing & Campus Context 15%**) **by default**, with clear expand/collapse toggles, point contributions, and short explanatory text.
2. **Consistent Estimated Savings Terminology**: Replaced absolute/guaranteed phrasing across all views with standardized wording: *Estimated Savings*, *Estimated Savings per Student*, *Estimated Total Batch Savings*, *Estimated Individual Delivery Cost*, and *Estimated Coordinated Delivery Cost*.
3. **Prominent Demo Reset with Confirmation**: Upgraded the Profile page reset control into a clearly visible card explaining it resets only shared local demonstration data, requiring an inline two-step confirmation (**Confirm Reset** / **Cancel**) and displaying success/failure feedback.
4. **Concise One-Page Demo Guide**: Rewrote `CAMPUSPULSE_DEMO_GUIDE.md` into a crisp single-page walkthrough with explicit transparency notes.
5. **Amrita Vishwa Vidyapeetham, Chennai Campus**: Added `amrita-chennai` to `src/lib/seed-data.ts` with 3 hostel clusters (*Gargi Bhawan*, *Kashyap Bhawan*, *PG - Vengal Gate*), 4 seeded student profiles, 4 mapped restaurants, 2 active/upcoming Meal Windows, and 2 historical orders.
