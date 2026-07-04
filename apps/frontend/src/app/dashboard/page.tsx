'use client';
import { useAuthStore } from '../../store/authStore';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { AdminDashboard } from '../../components/dashboard/AdminDashboard';
import { EmployeeDashboard } from '../../components/dashboard/EmployeeDashboard';
import { getJobTitleLabel, getRoleLabel } from '../../lib/utils';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const isManager = user?.role === 'TIER1_GLOBAL_ADMIN' || user?.role === 'TIER2_BRAND_MANAGER';
  const titleLabel = getJobTitleLabel(user?.jobTitle) || getRoleLabel(user?.role);

  return (
    <DashboardShell title="Dashboard">
      <div className="space-y-6">
        {/* Welcome banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-6 sm:p-8 text-white shadow-card">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <h1 className="text-2xl font-bold">
              Welcome back, {user?.firstName || user?.email || 'there'}!
            </h1>
            <p className="text-primary-100 mt-1.5">
              {titleLabel}
              {user?.brand ? ` — ${user.brand.name}` : ''}
            </p>
          </div>
        </div>

        {isManager ? <AdminDashboard /> : <EmployeeDashboard />}
      </div>
    </DashboardShell>
  );
}
