# CampusPulse — One-Page Demo Guide

## A. Starting the Application
```powershell
cd D:\swiggy\campus-pulse
npm run dev
```
Open **http://localhost:3000** (recommended viewport: ~390–430px mobile width in DevTools `F12`).

---

## B. Student Demonstration
1. **Open the CampusPulse Dashboard (`/`)** — Switch between **IIT Madras**, **SRM Chennai**, **VIT Vellore**, and **Amrita Vishwa Vidyapeetham, Chennai** in the header selector.
2. **Explain the Campus Demand Insight** — Highlight the Demand Pulse hero, live unique student counter, and simulated hostel cluster map.
3. **Inspect the Demand Factor Breakdown** — Point out all four visible weighted factors (**Student Preferences 30%**, **Active Meal Window Participation 35%**, **Historical Orders 20%**, **Meal Timing & Campus Context 15%**) and their exact point contributions.
4. **Discover a Smart Meal Window** — Filter by cuisine, *Live Now*, or *My Hostel*, then open a Meal Window detail page (`/meal-window/[id]`) to view the default-expanded **CampusPulse Demand Insight**, actual joined participants, and delivery cost formula.
5. **Select Preferences & Join (`/join/[id]`)** — Choose budget, cuisines, spice level, and dietary preferences, then tap **Confirm & Join**.
6. **Show Updated Participation & Estimated Savings** — Highlight **Estimated Individual Delivery Cost**, **Estimated Coordinated Delivery Cost**, **Estimated Savings per Student**, and **Estimated Total Batch Savings**. Refresh to confirm persistence.

---

## C. Restaurant Demonstration
1. **Open the Restaurant Dashboard (`/restaurant`)** — Show the synchronized campus demand snapshot computed from the exact same database.
2. **Explain Predicted Campus Demand** — Contrast **ACTUAL JOINED** (live app state) against **FORECASTED ORDERS** (rule-based uplift from preferences and history).
3. **Show Upcoming Meal Windows** — Verify the window the student just joined shows the updated participant count.
4. **Demonstrate Participation Impact** — Join or leave a window on the student view and return to see demand and prep numbers update immediately.
5. **Explain Preparation Recommendations** — Review **Suggested Batch Prep Quantities** and click **Commit Batch Prep to Kitchen** (persisted to `data/campuspulse-db.json`).

---

## D. Demo Reset
Navigate to **Profile (`/profile`)** → **Reset Demo Database to Seeded State** → click **Confirm Reset** to restore the shared demonstration database before repeating the walkthrough.

---

## E. Important Transparency Notes
- **Demand intelligence** uses a transparent **rule-based weighted scoring model**, not a trained ML model.
- **Hostel mapping** is a **simulated visual map** (no Google Maps API credentials configured).
- **Delivery fees and savings** are **prototype formula estimates**, not live Swiggy delivery quotations.
- **Swiggy MCP integration** is **not active** unless verified MCP server credentials and connectivity are configured; the app transparently uses seeded demonstration data.
