'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import { useSocket } from '../../hooks/useSocket';
import { useAuth } from '../../hooks/useAuth';
import { Role } from '../../types';
import { DashboardShellLoadingScreen } from '../../components/ui/LoadingScreen';

const routeRoles: Record<string, Role[]> = {
  '/dashboard/users': ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER'],
  '/dashboard/groups': ['TIER1_GLOBAL_ADMIN'],
  '/dashboard/brands': ['TIER1_GLOBAL_ADMIN'],
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoading, user } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useAuth();
  useSocket();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
      return;
    }

    const allowedRoles = Object.entries(routeRoles).find(
      ([route]) => pathname === route || (route !== '/dashboard/users' && pathname.startsWith(`${route}/`))
    )?.[1];
    if (!isLoading && user && allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace('/dashboard');
    }
  }, [isLoading, pathname, user, router]);

  if (isLoading) {
    return <DashboardShellLoadingScreen />;
  }

  if (!user) return null;

  return <>{children}</>;
}
