# Manual QA — Phases 0 & 1

Test by hand at **http://localhost:3000**. Tick each box as it passes. If anything fails, note it and we fix before marking the phase truly done.

**Demo state was just reset.** Known facts to verify against:
- On leave **today**: `grace@beta.dev`
- **Pending** leave (awaiting approval): `bob@alpha.dev`, `henry@beta.dev`
- **Approved/upcoming**: `alice@alpha.dev` (Jul 10–14)

> 🔄 **Demo data is date-relative.** It's generated around "today," so if you test on a later day and things look empty (no one present/on-leave), run **`make seed`** to refresh it to the current date.

> 🟢🟣🔴 **Status model** (important): every employee shows one of three statuses, derived automatically:
> - **Active** (green) — account enabled, working
> - **On Leave** (violet) — has approved leave covering today (auto — no manual toggle, and they can still log in)
> - **Inactive** (red) — account disabled by an admin (blocks login; for offboarding/suspension)
>
> On-leave is **not** the same as inactive — a vacationing employee stays Active-for-login but shows "On Leave".

**Test accounts** (password shown):

| Role | Email | Password |
|---|---|---|
| Global Admin | admin@platform.dev | Admin1234! |
| Manager (Alpha) | manager@alpha.dev | Manager1234! |
| Manager (Beta) | manager@beta.dev | Manager1234! |
| Employee (Alpha) | alice@alpha.dev | Employee1234! |
| Employee (Alpha) | bob@alpha.dev | Employee1234! |
| Employee (Beta) | grace@beta.dev | Employee1234! |

> ⏱ Note on time: the server clock runs in **UTC**. "Late" = checking in after **09:30 UTC**, and the dashboards judge "today" in UTC. Clock times you see are rendered in your browser's local zone, so don't be alarmed if a check-in time looks shifted vs. your wall clock — proper per-timezone handling comes with Phase 4 (shifts).

---

## 1. Admin dashboard — `admin@platform.dev`

- [ ] Login lands on **Dashboard** with a "Welcome back, Global!" banner
- [ ] **8 stat cards** show: Employees = **10**, Present today, Absent today, On leave (**≥1**, that's grace), Late today, Hours today, Hours this month, Pending leave (**2**)
- [ ] Sanity: on a weekday, **Present + On leave + Absent ≈ 10**
- [ ] **"Attendance — last 14 days"** area chart renders; hovering shows a tooltip with Present/Late; weekends dip to 0
- [ ] **"Department attendance today"** bar chart shows departments (Engineering, Sales, Marketing, Design, Quality)
- [ ] **"Overtime this month"** bar chart shows a few named employees

## 2. Role scoping — `manager@alpha.dev`

- [ ] Dashboard loads, scoped to **Alpha Corp only**
- [ ] Employees count is **smaller than 10** (only Alpha people)
- [ ] **On leave today = 0** here (grace is Beta, so she must NOT appear for the Alpha manager)
- [ ] Sidebar shows **Users** & no **Groups** link (group admins aren't global admins)

## 3. Employee dashboard + clock in/out — `alice@alpha.dev` (or any employee)

- [ ] Dashboard shows "Welcome back, Alice!" and 4 stat cards: Today, This week, This month, **Leave left = 19d of 22**
- [ ] **Today's Attendance** card shows a status badge and check-in time
- [ ] Click **Check In** (if shown) → status flips to PRESENT/LATE with a time, **or** click **Check Out** (if already in) → checkout time appears and "Today" hours update
- [ ] The **"Today"** stat hint time matches the **Checked in** time on the attendance card (they must agree)
- [ ] **"Your hours — last 14 days"** chart renders with a tooltip
- [ ] **"This month"** panel shows Days present / Late arrivals / Overtime / Missing hours + a leave-remaining bar
- [ ] **"Upcoming leave"** lists **Jul 10 – Jul 14 · Vacation**

## 4. 🐛 Leave-lockout fix (the critical Phase 0 fix) — manager → employee

- [ ] As `manager@alpha.dev`, open **Leave**, find **bob@alpha.dev**'s PENDING request, click **Approve**
- [ ] Request moves to Approved
- [ ] **Sign out**, then log in as `bob@alpha.dev` / Employee1234! → **login SUCCEEDS** (before the fix, approval locked the account)
- [ ] Bob's dashboard loads normally

## 5. Leave overlap validation — as an employee

- [ ] As `henry@beta.dev`, open **Leave** → submit a request whose dates **overlap** his existing pending one → **rejected** with a message about an overlapping request
- [ ] Submit a request with **future, non-overlapping** dates → **succeeds** (appears as Pending)
- [ ] ⚠️ Reason must be **≥ 10 characters** or you'll get a generic "Validation failed"

## 6. On-Leave status is visible everywhere (derived from leave)

- [ ] **Users** page: `grace@beta.dev` shows a violet **On Leave** badge; everyone else shows **Active**
- [ ] **Employees** page: grace's card shows a violet **On Leave** dot; others show green **Active**
- [ ] **Dashboard** (as admin/manager): the **"On leave today"** card lists **Grace Kim — until Jul 5**
- [ ] Approve a *new* leave that covers today for another employee → after refresh they flip to **On Leave** automatically
- [ ] The on-leave employee can still **log in** (On Leave ≠ locked out)

## 7. Leave approval no longer freezes accounts (regression sweep)

- [ ] After approving any leave, the affected employee still appears **Active/On Leave** (never Inactive) on the **Users** page
- [ ] That employee can still log in and use the app

---

### Result

- [ ] **All boxes checked → Phases 0 & 1 confirmed done.** Update `ROADMAP.md` footer / move on to Phase 2.
- [ ] Anything failed? List it here:
  - …
