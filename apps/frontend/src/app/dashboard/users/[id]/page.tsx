'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { format } from 'date-fns';
import { DashboardShell } from '../../../../components/layout/DashboardShell';
import { Avatar } from '../../../../components/ui/Avatar';
import { Badge } from '../../../../components/ui/Badge';
import { Button } from '../../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../../components/ui/Card';
import { ErrorMessage } from '../../../../components/ui/ErrorMessage';
import { Skeleton } from '../../../../components/ui/LoadingScreen';
import { attendanceApi, brandsApi, usersApi } from '../../../../lib/api';
import { getApiErrorMessage } from '../../../../lib/errors';
import { formatMinutes, getDisplayName, getJobTitleLabel, getRoleLabel } from '../../../../lib/utils';
import { AttendanceDayStatus, Brand, Role, UserAttendanceProfile } from '../../../../types';
import { useAuthStore } from '../../../../store/authStore';

const statusVariant = (status: AttendanceDayStatus) => {
  switch (status) {
    case 'PRESENT': return 'success' as const;
    case 'LATE': return 'warning' as const;
    case 'ABSENT': return 'danger' as const;
    case 'ON_LEAVE': return 'violet' as const;
    case 'PENDING': return 'neutral' as const;
    case 'OFF': return 'neutral' as const;
    default: return 'neutral' as const;
  }
};

const statusLabel = (status: AttendanceDayStatus) => {
  switch (status) {
    case 'ON_LEAVE': return 'On Leave';
    case 'PENDING': return 'Not Checked In';
    case 'OFF': return 'Off Day';
    default: return status.charAt(0) + status.slice(1).toLowerCase();
  }
};

const ProfileSkeleton = () => (
  <div className="space-y-6">
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
    </div>
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    </div>
  </div>
);

export default function UserProfilePage() {
  const params = useParams<{ id: string }>();
  const currentUser = useAuthStore((state) => state.user);
  const [profile, setProfile] = useState<UserAttendanceProfile | null>(null);
  const [groups, setGroups] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<'check-in' | 'absent' | null>(null);
  const [form, setForm] = useState<{ role: Role; brandId: string }>({
    role: 'TIER3_EMPLOYEE',
    brandId: '',
  });

  const isGlobalAdmin = currentUser?.role === 'TIER1_GLOBAL_ADMIN';
  const canManageAttendance = useMemo(() => {
    if (!profile || !currentUser) return false;
    if (currentUser.role === 'TIER1_GLOBAL_ADMIN') return profile.user.role !== 'TIER1_GLOBAL_ADMIN';
    return (
      currentUser.role === 'TIER2_BRAND_MANAGER' &&
      profile.user.role === 'TIER3_EMPLOYEE' &&
      profile.user.brandId === currentUser.brandId
    );
  }, [currentUser, profile]);

  const today = profile?.days[0];
  const canCheckIn = canManageAttendance && today && !today.checkIn;
  const canMarkAbsent = canManageAttendance && today && !today.checkIn && today.status !== 'OFF' && today.status !== 'ON_LEAVE';

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const [{ data: profileData }, groupsResponse] = await Promise.all([
        usersApi.profile(params.id, 45),
        isGlobalAdmin ? brandsApi.list() : Promise.resolve({ data: [] }),
      ]);
      setProfile(profileData);
      setGroups(Array.isArray(groupsResponse.data) ? groupsResponse.data : []);
      setForm({
        role: profileData.user.role,
        brandId: profileData.user.brandId ?? '',
      });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not load this user profile.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadProfile(); }, [params.id, isGlobalAdmin]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        role: form.role,
        brandId: form.role === 'TIER1_GLOBAL_ADMIN' ? null : form.brandId,
      };
      await usersApi.update(profile.user.id, payload);
      await loadProfile();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not update this user.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAttendanceAction = async (action: 'check-in' | 'absent') => {
    if (!profile) return;
    setActionLoading(action);
    setError('');
    try {
      if (action === 'check-in') {
        await attendanceApi.checkInUser(profile.user.id);
      } else {
        await attendanceApi.markUserAbsent(profile.user.id);
      }
      await loadProfile();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, action === 'check-in' ? 'Could not check in this user.' : 'Could not mark this user absent.'));
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <DashboardShell title="User Profile">
      {loading ? (
        <ProfileSkeleton />
      ) : error && !profile ? (
        <ErrorMessage message={error} onRetry={loadProfile} />
      ) : profile ? (
        <div className="space-y-6">
          {error && <ErrorMessage message={error} onRetry={loadProfile} />}

          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-center gap-4">
                  <Avatar
                    firstName={profile.user.firstName}
                    lastName={profile.user.lastName}
                    avatarUrl={profile.user.avatarUrl}
                    size="lg"
                  />
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {getDisplayName(profile.user.firstName, profile.user.lastName, profile.user.email)}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">{profile.user.email}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge variant={profile.user.role === 'TIER1_GLOBAL_ADMIN' ? 'danger' : profile.user.role === 'TIER2_BRAND_MANAGER' ? 'warning' : 'info'}>
                        {getRoleLabel(profile.user.role)}
                      </Badge>
                      <span className="text-sm text-gray-500">{profile.user.brand?.name ?? 'Platform'}</span>
                      {profile.user.jobTitle && (
                        <span className="text-sm text-gray-500">{getJobTitleLabel(profile.user.jobTitle)}</span>
                      )}
                    </div>
                  </div>
                </div>

                {canManageAttendance && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      loading={actionLoading === 'check-in'}
                      disabled={!canCheckIn || actionLoading !== null}
                      onClick={() => handleAttendanceAction('check-in')}
                    >
                      Check In User
                    </Button>
                    <Button
                      variant="danger"
                      loading={actionLoading === 'absent'}
                      disabled={!canMarkAbsent || actionLoading !== null}
                      onClick={() => handleAttendanceAction('absent')}
                    >
                      Mark Absent
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {isGlobalAdmin && (
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold text-gray-900">Access</h3>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
                  <div>
                    <label htmlFor="role" className="mb-1.5 block text-sm font-medium text-gray-700">Role</label>
                    <select
                      id="role"
                      value={form.role}
                      onChange={(event) => setForm((current) => ({ ...current, role: event.target.value as Role }))}
                      className="block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/10"
                    >
                      <option value="TIER3_EMPLOYEE">Employee</option>
                      <option value="TIER2_BRAND_MANAGER">Group Admin</option>
                      <option value="TIER1_GLOBAL_ADMIN">Global Admin</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="group" className="mb-1.5 block text-sm font-medium text-gray-700">Group</label>
                    <select
                      id="group"
                      value={form.brandId}
                      onChange={(event) => setForm((current) => ({ ...current, brandId: event.target.value }))}
                      disabled={form.role === 'TIER1_GLOBAL_ADMIN'}
                      className="block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm disabled:bg-gray-100 disabled:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/10"
                    >
                      <option value="">Select group</option>
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>{group.name}</option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" loading={saving} disabled={saving || (form.role !== 'TIER1_GLOBAL_ADMIN' && !form.brandId)}>
                    Save Access
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Daily Attendance</h3>
                <p className="text-sm text-gray-500">
                  Late after {profile.policy.lateAfterMin - profile.policy.workdayStartMin} min · absent after {Math.floor(profile.policy.workdayEndMin / 60).toString().padStart(2, '0')}:{(profile.policy.workdayEndMin % 60).toString().padStart(2, '0')}
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Check In</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Check Out</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Worked</th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {profile.days.map((day) => (
                      <tr key={day.date} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                          {format(new Date(day.date), 'MMM d, yyyy')}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <Badge variant={statusVariant(day.status)}>{statusLabel(day.status)}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                          {day.checkIn ? format(new Date(day.checkIn), 'h:mm a') : '—'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                          {day.checkOut ? format(new Date(day.checkOut), 'h:mm a') : '—'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                          {formatMinutes(day.workedMinutes)}
                        </td>
                        <td className="max-w-[260px] truncate px-6 py-4 text-sm text-gray-600">
                          {day.note ?? (day.earlyDeparture ? 'Left early' : '—')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </DashboardShell>
  );
}
