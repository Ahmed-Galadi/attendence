import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const getInitials = (
  firstName?: string | null,
  lastName?: string | null,
  fallback = '?'
) => {
  const initials = `${firstName?.trim().charAt(0) ?? ''}${lastName?.trim().charAt(0) ?? ''}`;
  return initials.toUpperCase() || fallback;
};

export const getDisplayName = (
  firstName?: string | null,
  lastName?: string | null,
  fallback = 'Unknown user'
) => {
  const name = [firstName?.trim(), lastName?.trim()].filter(Boolean).join(' ');
  return name || fallback;
};

export const getRoleLabel = (role?: string) => {
  switch (role) {
    case 'TIER1_GLOBAL_ADMIN':
      return 'Global Admin';
    case 'TIER2_BRAND_MANAGER':
      return 'Group Admin';
    case 'TIER3_EMPLOYEE':
      return 'Employee';
    default:
      return role ?? 'Employee';
  }
};

export const getJobTitleLabel = (jobTitle?: string | null) => {
  const trimmed = jobTitle?.trim();
  if (!trimmed) return '';
  return trimmed.toLowerCase() === 'brand manager' ? 'Group Admin' : trimmed;
};

/** "8h 30m" / "45m" / "0h" from a minute count. */
export const formatMinutes = (min: number | null | undefined): string => {
  const total = Math.max(0, Math.round(min ?? 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
};

/** Decimal hours, e.g. 510 → "8.5". */
export const minutesToHours = (min: number | null | undefined): string =>
  ((Math.max(0, min ?? 0)) / 60).toFixed(1);

/**
 * Derived presence status for an employee. `inactive` (account disabled) wins,
 * then `on_leave` (approved leave covers today), otherwise `active`.
 */
export type PresenceStatus = 'active' | 'on_leave' | 'inactive';

export const presenceStatus = (u: { isActive: boolean; onLeaveToday?: boolean }): PresenceStatus =>
  !u.isActive ? 'inactive' : u.onLeaveToday ? 'on_leave' : 'active';

export const presenceMeta: Record<PresenceStatus, { label: string; badge: 'success' | 'violet' | 'danger'; dot: string; text: string }> = {
  active: { label: 'Active', badge: 'success', dot: 'bg-emerald-500', text: 'text-emerald-600' },
  on_leave: { label: 'On Leave', badge: 'violet', dot: 'bg-violet-500', text: 'text-violet-600' },
  inactive: { label: 'Inactive', badge: 'danger', dot: 'bg-red-400', text: 'text-red-500' },
};
