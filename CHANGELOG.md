# CampusCrave Changelog — `feature/auth-dual-mode`

## Summary of Changes
1. **Product Rename (Phase 1)**
   - Renamed user-facing branding, metadata, headings, share messages, and docs from **CampusPulse** to **CampusCrave**.
   - Preserved `data/campuspulse-db.json` and internal route/component compatibility.

2. **Authentication & Server-Side Authorization (Phase 2)**
   - Added `src/lib/auth.ts` with `crypto.scrypt` password hashing (random salt + `timingSafeEqual`) and SHA-256 hashed server-managed `HttpOnly` session cookies (`campuscrave_session`).
   - Added `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, and `/login` + `/register` pages.
   - Enforced authentication, role permissions (`student`, `restaurant_partner`, `campus_admin`), restaurant ownership, and campus/mode isolation across all protected API routes.
   - Prevented public self-registration as a Demo Mode Campus Administrator.

3. **Dual Mode Support (Phase 3)**
   - Tagged all core records (`campuses`, `restaurants`, `menuItems`, `students`, `users`, `mealWindows`, `historicalOrders`, `prepCommitments`) with `mode: 'demo' | 'manual'`.
   - Preserved the seeded **Amrita Vishwa Vidyapeetham, Chennai** dataset (plus IITM, SRM, VIT) in Demo Mode.
   - Enabled Manual Mode Campus Administrators to create and configure new campuses, hostels/clusters, departments, and restaurants with **zero invented historical orders**.
   - Restricted `POST /api/reset` strictly to authenticated Demo Mode Campus Administrators and updated `resetDemoDataOnly()` so Manual Mode records are **never** modified or deleted.

4. **Multi-Tenant Database Schema (Phase 5)**
   - Replaced global `currentUser` with persistent `users[]` and `sessions[]` collections (schema `version: 2`).
   - Added `src/lib/scope.ts` (`buildScopedClientView`) to guarantee every API response is strictly isolated to the session user's `campusId` and `mode`.

5. **Demand Engine & MCP Adapter (Phases 6–7)**
   - Preserved the exact **30% / 35% / 20% / 15%** weighted rule-based demand engine in `src/lib/demand-engine.ts`.
   - Added safe handling for missing historical data (`historicalDataAvailable: false`, 0 pts contribution, transparent UI notice).
   - Preserved `src/lib/delivery-cost.ts` for both Demo and Manual modes.
   - Updated `src/lib/swiggy-mcp.ts` with explicit `missingRequirements` and honest offline fallback notes.

6. **Role-Specific UI (Phase 8)**
   - Added `/admin` Campus Administrator dashboard.
   - Enhanced `/restaurant` with owner-gated menu management and batch prep commitments.
   - Updated `AppShell.tsx` with role-aware navigation, mode indicator, logout control, and unauthenticated welcome gate.
