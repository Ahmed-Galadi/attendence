import { prisma } from './prisma';
import { WorkPolicy } from '@prisma/client';

/**
 * Sensible defaults used when no WorkPolicy row exists yet, so the system
 * always has a policy to reason about (09:00–17:00, 8h, Mon–Fri, 22 leave days).
 */
export const DEFAULT_POLICY = {
  workdayStartMin: 540,
  lateAfterMin: 570,
  workdayEndMin: 1020,
  standardMinutes: 480,
  workdays: [1, 2, 3, 4, 5],
  annualLeaveDays: 22,
  sickDays: 10,
} as const;

export type EffectivePolicy = typeof DEFAULT_POLICY;

/**
 * Resolve the work policy for a group, falling back to the global policy
 * (brandId = null) and finally to DEFAULT_POLICY.
 */
export async function getPolicyForBrand(brandId: string | null): Promise<EffectivePolicy> {
  let policy: WorkPolicy | null = null;
  if (brandId) {
    policy = await prisma.workPolicy.findUnique({ where: { brandId } });
  }
  if (!policy) {
    policy = await prisma.workPolicy.findFirst({ where: { brandId: null } });
  }
  if (!policy) return DEFAULT_POLICY;
  return {
    workdayStartMin: policy.workdayStartMin,
    lateAfterMin: policy.lateAfterMin,
    workdayEndMin: policy.workdayEndMin,
    standardMinutes: policy.standardMinutes,
    workdays: policy.workdays,
    annualLeaveDays: policy.annualLeaveDays,
    sickDays: policy.sickDays,
  };
}

export async function getPolicyForUser(userId: string): Promise<EffectivePolicy> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { brandId: true } });
  return getPolicyForBrand(user?.brandId ?? null);
}

// ─── Date helpers ───────────────────────────────────────────────
//
// Attendance "dates" map to a Prisma `@db.Date` column, which stores a bare
// calendar date with no time/zone. To avoid off-by-one bugs we normalise every
// such date to **UTC midnight of the local calendar day**: the value round-trips
// through the DB unchanged and getTime() comparisons stay stable. Time-of-day
// logic (lateness, worked minutes) still uses real local timestamps.

/** UTC-midnight of the local calendar day for `d` — the canonical attendance date key. */
export function startOfDay(d: Date): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

/** Local-time minutes since midnight for a given timestamp (time-of-day logic). */
export function minutesSinceMidnight(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** Whole minutes between two timestamps (never negative). */
export function diffMinutes(from: Date, to: Date): number {
  return Math.max(0, Math.round((to.getTime() - from.getTime()) / 60000));
}

export function startOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1));
}

/** Monday-based start of the week containing `d` (as a UTC-midnight date key). */
export function startOfWeek(d: Date): Date {
  const base = startOfDay(d);
  const day = base.getUTCDay(); // 0=Sun
  const delta = (day + 6) % 7; // days since Monday
  return addDays(base, -delta);
}

/** Add days to a UTC-midnight date key (safe: no DST at UTC midnight). */
export function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86400000);
}

/** Inclusive whole-day span between two dates. */
export function dayCountInclusive(start: Date, end: Date): number {
  const a = startOfDay(start).getTime();
  const b = startOfDay(end).getTime();
  return Math.floor((b - a) / 86400000) + 1;
}

/** Count working days (per policy.workdays) within an inclusive date range. */
export function workingDaysBetween(start: Date, end: Date, workdays: readonly number[]): number {
  let count = 0;
  let cursor = startOfDay(start);
  const last = startOfDay(end);
  while (cursor.getTime() <= last.getTime()) {
    if (workdays.includes(cursor.getUTCDay())) count++;
    cursor = addDays(cursor, 1);
  }
  return count;
}

export function isWorkday(d: Date, workdays: readonly number[]): boolean {
  return workdays.includes(startOfDay(d).getUTCDay());
}

/** "8h 30m" style label from a minute count. */
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

/** Overtime / missing minutes for a worked total against the standard day. */
export function overtimeMinutes(worked: number, standardMinutes: number): number {
  return Math.max(0, worked - standardMinutes);
}

export function missingMinutes(worked: number, standardMinutes: number): number {
  return Math.max(0, standardMinutes - worked);
}
