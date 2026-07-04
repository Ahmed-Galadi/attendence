# HRM Platform — Roadmap

Evolving this app from a basic attendance tracker into a complete **Human Resource Management (HRM)** platform.

Built in phases so each one ships usable software, **data-model-first** (most features are blocked on schema that doesn't exist yet).

**Legend:** ✅ done · 🚧 in progress · ⬜ not started

---

## Locked decisions

- **Org model:** `Brand` remains the internal model name, but the product terminology is group/company/tenant → `Department` layer inside it → employees, with a `manager → employee` hierarchy (`User.managerId`).
- **Design:** "Modern SaaS" — indigo accent, slate neutrals, Inter font, lucide icons, recharts for analytics.
- **Build order:** reliability & data model first, then analytics, then breadth.

---

## Phase 0 — Reliability fixes ✅

- [x] Fix leave-approval bug that set `isActive=false` and locked employees out of login
- [x] Derive "on leave" from approved leave date ranges instead
- [x] Leave overlap validation + max-range guard
- [x] Compute & store worked minutes (`workedMinutes`, `earlyDeparture`) on check-out
- [x] Fix timezone / `@db.Date` off-by-one in attendance dates (UTC-calendar-day key)

## Phase 1 — Smart Working Hours + Analytics dashboards ✅

- [x] Configurable `WorkPolicy` (workday start/end, late grace, standard hours, workdays, annual leave)
- [x] Policy-driven lateness (replaces hardcoded 9:30)
- [x] `Department` model + `User.departmentId` + `User.managerId` (manager hierarchy)
- [x] `/api/analytics/me` — employee summary (today/week/month hours, overtime, missing, leave used/remaining, upcoming leave)
- [x] `/api/analytics/dashboard` — role-scoped workforce stats + trends
- [x] Employee dashboard (hours chart, monthly summary, leave, upcoming)
- [x] Admin/Manager dashboard (stat cards, attendance trend, department & overtime charts)
- [x] Derived **On Leave / Active / Inactive** presence status (auto from approved leave), shown as a badge on Users & Employees pages + an "On leave today" list on the dashboard
- [x] Seed: departments, manager links, work policy, ~21 days attendance history + demo leave

## Phase 2 — Leave policies & balances ⬜

- [ ] `LeavePolicy` per company/group (days/year per type, max consecutive, max pending, public holidays, weekend config)
- [ ] Per-employee `LeaveBalance` with accrual + auto-decrement on approval
- [ ] Enforce policy at request time (balance check, max-consecutive, holidays)
- [ ] Medical-certificate / document attachments on requests
- [ ] Admin UI to edit policies without code changes

## Extras (done, out of phase order)

- [x] **MinIO object storage** + avatar uploads: everyone has an avatar, self-change in Settings; managers/admin can set employees' avatars (camera overlay on Employees). Shown in Settings, sidebar, Employees, Users. `POST /api/users/:id/avatar`.
- [x] **Online presence** (green dot) via Socket.io — real-time, group-scoped (admin sees all).

## Phase 3 — Org structure & profiles ⬜

- [ ] Department management UI (create/edit, assign manager)
- [ ] Assign employees to departments & managers from the UI
- [ ] Rich employee profiles (position, hire date, documents, performance notes)
- [ ] Team-scoped attendance/leave views for managers
- [ ] Document storage

## Phase 4 — Shifts & scheduling ⬜

- [ ] Shift definitions (Morning / Evening / Night / Flexible)
- [ ] Assign employees to shifts
- [ ] Schedule-aware lateness & expected hours (replaces single global workday)

## Phase 5 — Notifications & announcements ⬜

- [ ] In-app notifications (leave approved/rejected, forgot to clock out, late, absent, overtime limit)
- [ ] Company announcements with read-acknowledgement

## Phase 6 — Reports & exports ⬜

- [ ] Attendance report (hours, absences, lateness)
- [ ] Leave report (remaining/used/pending)
- [ ] Payroll report (worked hours, overtime, missing)
- [ ] Export to PDF / Excel

## Phase 7 — Chat upgrades ⬜

- [ ] Team channels + HR announcements channel
- [ ] File / image sharing
- [ ] Message reactions, read receipts, mentions (@employee)
- [ ] Message search

## Phase 8 — Advanced ⬜

- [ ] Task assignments (To Do / In Progress / Completed)
- [ ] Shared calendar (leave, holidays, events, meetings, birthdays)
- [ ] Audit log of administrative actions
- [ ] Custom role-based permissions (Super Admin / HR / Manager / Employee, configurable)
- [ ] Two-factor authentication
- [ ] AI features (staffing prediction, anomaly detection, HR assistant, burnout risk)

---

_Last updated: 2026-06-30 — Phases 0 & 1 complete._
