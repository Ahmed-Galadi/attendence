'use client';
import { useEffect, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid,
  CheckCircle2,
  CalendarDays,
  MessageSquare,
  Briefcase,
  Users,
  Building2,
  Settings,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn, getDisplayName, getJobTitleLabel, getRoleLabel } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { RouteLoadingOverlay } from '../ui/LoadingScreen';

type Role = 'TIER1_GLOBAL_ADMIN' | 'TIER2_BRAND_MANAGER' | 'TIER3_EMPLOYEE';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: readonly Role[];
}

const ALL: readonly Role[] = ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER', 'TIER3_EMPLOYEE'];

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid, roles: ALL },
  { href: '/dashboard/attendance', label: 'Attendance', icon: CheckCircle2, roles: ALL },
  { href: '/dashboard/leave', label: 'Leave', icon: CalendarDays, roles: ALL },
  { href: '/dashboard/chat', label: 'Chat', icon: MessageSquare, roles: ALL },
  { href: '/dashboard/employees', label: 'Employees', icon: Briefcase, roles: ALL },
  { href: '/dashboard/users', label: 'Users', icon: Users, roles: ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER'] },
  { href: '/dashboard/groups', label: 'Groups', icon: Building2, roles: ['TIER1_GLOBAL_ADMIN'] },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings, roles: ALL },
];

export const Sidebar = () => {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    if (!pendingHref) return;
    const timeout = window.setTimeout(() => setPendingHref(null), 8000);
    return () => window.clearTimeout(timeout);
  }, [pendingHref]);

  if (!user) return null;

  const visible = navItems.filter((item) => item.roles.includes(user.role as Role));
  const displayName = getDisplayName(user.firstName, user.lastName, user.email);
  const roleLabel = getJobTitleLabel(user.jobTitle) || getRoleLabel(user.role);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (
      href === pathname ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    setPendingHref(href);
  };

  return (
    <aside className="w-64 shrink-0 min-h-screen bg-gray-900 text-gray-300 flex flex-col border-r border-gray-800">
      {pendingHref && <RouteLoadingOverlay />}

      {/* Group */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-gray-800/80">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 shadow-glow">
          <Clock className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-white tracking-tight leading-tight">Attendance HQ</h1>
          {user.brand && <p className="text-xs text-gray-500 truncate">{user.brand.name}</p>}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 scrollbar-thin overflow-y-auto">
        <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-wider text-gray-600">
          Menu
        </p>
        {visible.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(event) => handleNavClick(event, item.href)}
              className={cn(
                'group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-gray-400 hover:bg-gray-800/70 hover:text-white'
              )}
            >
              <Icon
                className={cn(
                  'h-[1.05rem] w-[1.05rem] shrink-0 transition-colors',
                  active ? 'text-white' : 'text-gray-500 group-hover:text-gray-300'
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 py-3 border-t border-gray-800/80">
        <Link
          href={`/dashboard/users/${user.id}`}
          onClick={(event) => handleNavClick(event, `/dashboard/users/${user.id}`)}
          className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-800/70"
        >
          <Avatar firstName={user.firstName} lastName={user.lastName} avatarUrl={user.avatarUrl} size="md" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{displayName}</p>
            <p className="text-xs text-gray-500 truncate capitalize">{roleLabel.toLowerCase()}</p>
          </div>
        </Link>
      </div>
    </aside>
  );
};
