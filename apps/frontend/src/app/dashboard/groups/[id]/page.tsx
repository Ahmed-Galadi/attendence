'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Users, Settings2, ArrowLeft, Building2, CheckCircle2, Clock, AlertTriangle, CalendarX } from 'lucide-react';
import { DashboardShell } from '../../../../components/layout/DashboardShell';
import { Card } from '../../../../components/ui/Card';
import { brandsApi, usersApi, workPolicyApi, analyticsApi, attendanceApi } from '../../../../lib/api';
import { Brand, User, WorkPolicy, GroupAttendanceStats } from '../../../../types';
import { Badge } from '../../../../components/ui/Badge';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { ErrorMessage } from '../../../../components/ui/ErrorMessage';
import { Skeleton } from '../../../../components/ui/LoadingScreen';
import { getApiErrorMessage } from '../../../../lib/errors';
import { getDisplayName, getRoleLabel, getJobTitleLabel, formatMinutes, presenceStatus, presenceMeta } from '../../../../lib/utils';
import { useToast } from '../../../../hooks/useToast';
import { Avatar } from '../../../../components/ui/Avatar';
import { useAuthStore } from '../../../../store/authStore';

const roleVariant = (role: string) => {
  switch (role) {
    case 'TIER1_GLOBAL_ADMIN': return 'danger' as const;
    case 'TIER2_BRAND_MANAGER': return 'warning' as const;
    case 'TIER3_EMPLOYEE': return 'info' as const;
    default: return 'neutral' as const;
  }
};

const minutesToTime = (minutes: number) => {
  const safe = Math.max(0, Math.min(1439, minutes));
  const hours = Math.floor(safe / 60).toString().padStart(2, '0');
  const mins = (safe % 60).toString().padStart(2, '0');
  return `${hours}:${mins}`;
};

const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const policyToForm = (policy: WorkPolicy) => ({
  workdayStart: minutesToTime(policy.workdayStartMin),
  lateGraceMinutes: Math.max(0, policy.lateAfterMin - policy.workdayStartMin).toString(),
  absentAfter: minutesToTime(policy.workdayEndMin),
  standardMinutes: policy.standardMinutes.toString(),
  annualLeaveDays: policy.annualLeaveDays.toString(),
  sickDays: policy.sickDays.toString(),
});

export default function GroupDetailPage() {
  const params = useParams();
  const groupId = params.id as string;
  const currentUser = useAuthStore((s) => s.user);
  const isGlobalAdmin = currentUser?.role === 'TIER1_GLOBAL_ADMIN';

  const [group, setGroup] = useState<Brand | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [stats, setStats] = useState<GroupAttendanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mark absent state
  const [markingAbsent, setMarkingAbsent] = useState<string | null>(null);
  const { show: showToast } = useToast();

  const refreshStats = async () => {
    try {
      const { data } = await analyticsApi.groupStats(groupId);
      setStats(data);
    } catch { /* ignore */ }
  };

  const handleMarkAbsent = async (userId: string, userName: string) => {
    if (!window.confirm(`Mark ${userName} as absent for today?`)) return;
    setMarkingAbsent(userId);
    try {
      await attendanceApi.markUserAbsent(userId);
      showToast(`${userName} marked as absent`, 'success');
      // Remove from list immediately so UI reflects the change
      setStats((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          notCheckedIn: prev.notCheckedIn.filter((p) => p.id !== userId),
        };
      });
      // Also refresh from backend for accurate counts
      await refreshStats();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, 'Could not mark absent'), 'error');
    } finally {
      setMarkingAbsent(null);
    }
  };

  // Policy modal state
  const [policyOpen, setPolicyOpen] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    workdayStart: '09:00',
    lateGraceMinutes: '30',
    absentAfter: '17:00',
    standardMinutes: '480',
    annualLeaveDays: '22',
    sickDays: '10',
  });
  const [policyLoading, setPolicyLoading] = useState(false);
  const [policySaving, setPolicySaving] = useState(false);
  const [policyError, setPolicyError] = useState('');

  useEffect(() => {
    if (!groupId) return;
    setLoading(true);
    setError('');

    Promise.all([
      brandsApi.getById(groupId),
      usersApi.list(groupId),
      workPolicyApi.get(groupId),
      analyticsApi.groupStats(groupId).catch(() => null),
    ])
      .then(([groupRes, usersRes, policyRes, statsRes]) => {
        setGroup(groupRes.data);
        setMembers(Array.isArray(usersRes.data) ? usersRes.data : []);
        setPolicyForm(policyToForm(policyRes.data));
        if (statsRes?.data) setStats(statsRes.data);
      })
      .catch((err: unknown) => {
        setError(getApiErrorMessage(err, 'Could not load group details.'));
      })
      .finally(() => setLoading(false));
  }, [groupId]);

  const handlePolicySave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!group) return;
    setPolicySaving(true);
    setPolicyError('');
    try {
      const workdayStartMin = timeToMinutes(policyForm.workdayStart);
      const lateAfterMin = workdayStartMin + Number(policyForm.lateGraceMinutes || 0);
      const workdayEndMin = timeToMinutes(policyForm.absentAfter);
      await workPolicyApi.update(group.id, {
        workdayStartMin,
        lateAfterMin,
        workdayEndMin,
        standardMinutes: Number(policyForm.standardMinutes),
        annualLeaveDays: Number(policyForm.annualLeaveDays),
        sickDays: Number(policyForm.sickDays),
      });
      setPolicyOpen(false);
    } catch (err: unknown) {
      setPolicyError(getApiErrorMessage(err, 'Could not save the work policy.'));
    } finally {
      setPolicySaving(false);
    }
  };

  return (
    <DashboardShell title={group?.name ?? 'Group Details'}>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <Link
          href="/dashboard/groups"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Groups
        </Link>

        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : error ? (
          <ErrorMessage message={error} />
        ) : !group ? (
          <div className="text-center py-12 text-gray-500">Group not found.</div>
        ) : (
          <>
            {/* Group Header */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <Building2 className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{group.name}</h2>
                    {group.description && (
                      <p className="text-sm text-gray-500 mt-1">{group.description}</p>
                    )}
                  </div>
                </div>
                <Badge variant={group.isActive ? 'success' : 'danger'}>
                  {group.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500 mt-4 pt-4 border-t border-gray-100">
                <Users className="h-4 w-4" />
                <span>{stats?.totalEmployees ?? members.length} employee{(stats?.totalEmployees ?? members.length) !== 1 ? 's' : ''}</span>
              </div>
            </div>

            {/* Today's Attendance Stats */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="p-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{stats.presentToday}</p>
                    <p className="text-xs text-gray-500">Present</p>
                  </div>
                </Card>
                <Card className="p-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{stats.lateToday}</p>
                    <p className="text-xs text-gray-500">Late</p>
                  </div>
                </Card>
                <Card className="p-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{stats.absentToday}</p>
                    <p className="text-xs text-gray-500">Absent</p>
                  </div>
                </Card>
                <Card className="p-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <CalendarX className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{stats.onLeaveToday}</p>
                    <p className="text-xs text-gray-500">On Leave</p>
                  </div>
                </Card>
              </div>
            )}

            {/* Employees Section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900">Employees</h3>
              </div>
              {members.length === 0 ? (
                <div className="text-center py-12 text-gray-500">No employees in this group.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Job Title</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Profile</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {members.map((member) => (
                        <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <Avatar
                                firstName={member.firstName}
                                lastName={member.lastName}
                                avatarUrl={member.avatarUrl}
                                size="sm"
                              />
                              <span className="text-sm font-medium text-gray-900">
                                {getDisplayName(member.firstName, member.lastName, member.email)}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{member.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge variant={roleVariant(member.role)}>{getRoleLabel(member.role)}</Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {getJobTitleLabel(member.jobTitle) || '—'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {(() => {
                              const meta = presenceMeta[presenceStatus(member)];
                              return <Badge variant={meta.badge}>{meta.label}</Badge>;
                            })()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <Link
                              href={`/dashboard/users/${member.id}`}
                              className="text-sm font-medium text-primary-700 hover:text-primary-900"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Today's Check-ins */}
            {stats && (stats.checkedIn.length > 0 || stats.notCheckedIn.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Checked In */}
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Checked In Today
                    </h3>
                    <span className="text-sm text-gray-500">{stats.checkedIn.length}</span>
                  </div>
                  {stats.checkedIn.length === 0 ? (
                    <div className="text-center py-8 text-sm text-gray-500">No one has checked in yet.</div>
                  ) : (
                    <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                      {stats.checkedIn.map((person) => (
                        <div key={person.id} className="flex items-center justify-between px-5 py-2.5 hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={`h-2 w-2 rounded-full shrink-0 ${person.status === 'LATE' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                            <Link href={`/dashboard/users/${person.id}`} className="text-sm font-medium text-gray-900 hover:text-primary-700 truncate">
                              {person.name}
                            </Link>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {person.checkIn && (
                              <span className="text-xs text-gray-500">
                                {new Date(person.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                            <Badge variant={person.status === 'LATE' ? 'warning' : 'success'}>
                              {person.status === 'LATE' ? 'Late' : 'Present'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Not Checked In */}
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-gray-400" />
                      Not Checked In
                    </h3>
                    <span className="text-sm text-gray-500">{stats.notCheckedIn.length}</span>
                  </div>
                  {stats.notCheckedIn.length === 0 ? (
                    <div className="text-center py-8 text-sm text-gray-500">Everyone has checked in!</div>
                  ) : (
                    <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                      {stats.notCheckedIn.map((person) => (
                        <div key={person.id} className="flex items-center justify-between px-5 py-2.5 hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={`h-2 w-2 rounded-full shrink-0 ${
                              person.status === 'on_leave' ? 'bg-violet-400' :
                              person.status === 'off' ? 'bg-gray-300' :
                              'bg-red-400'
                            }`} />
                            <Link href={`/dashboard/users/${person.id}`} className="text-sm font-medium text-gray-900 hover:text-primary-700 truncate">
                              {person.name}
                            </Link>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant={
                              person.status === 'on_leave' ? 'violet' :
                              person.status === 'off' ? 'neutral' :
                              'danger'
                            }>
                              {person.status === 'on_leave' ? 'On Leave' :
                               person.status === 'off' ? 'Day Off' :
                               'Absent'}
                            </Badge>
                            {(currentUser?.role === 'TIER1_GLOBAL_ADMIN' || currentUser?.role === 'TIER2_BRAND_MANAGER') && person.status === 'absent' && (
                              <button
                                onClick={() => handleMarkAbsent(person.id, person.name)}
                                disabled={markingAbsent === person.id}
                                className="text-xs font-medium text-primary-700 hover:text-primary-900 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
                              >
                                {markingAbsent === person.id ? 'Marking...' : 'Mark Absent'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Work Policy Section */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Work Policy</h3>
                {isGlobalAdmin && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      setPolicyOpen(true);
                      setPolicyLoading(true);
                      setPolicyError('');
                      try {
                        const { data } = await workPolicyApi.get(group.id);
                        setPolicyForm(policyToForm(data));
                      } catch (err: unknown) {
                        setPolicyError(getApiErrorMessage(err, 'Could not load the work policy.'));
                      } finally {
                        setPolicyLoading(false);
                      }
                    }}
                  >
                    <Settings2 className="h-4 w-4" />
                    Edit
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
                <div>
                  <p className="text-gray-500">Workday Start</p>
                  <p className="font-medium text-gray-900">{policyForm.workdayStart}</p>
                </div>
                <div>
                  <p className="text-gray-500">Late After</p>
                  <p className="font-medium text-gray-900">{policyForm.lateGraceMinutes} min</p>
                </div>
                <div>
                  <p className="text-gray-500">Absent If No Check-In By</p>
                  <p className="font-medium text-gray-900">{policyForm.absentAfter}</p>
                </div>
                <div>
                  <p className="text-gray-500">Standard Hours/Day</p>
                  <p className="font-medium text-gray-900">{formatMinutes(Number(policyForm.standardMinutes))}</p>
                </div>
                <div>
                  <p className="text-gray-500">Annual Leave</p>
                  <p className="font-medium text-gray-900">{policyForm.annualLeaveDays} days</p>
                </div>
                <div>
                  <p className="text-gray-500">Sick Days</p>
                  <p className="font-medium text-gray-900">{policyForm.sickDays} days</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Edit Policy Modal */}
      <Modal
        isOpen={policyOpen}
        onClose={() => {
          if (!policySaving) setPolicyOpen(false);
        }}
        title={group ? `${group.name} Policy` : 'Work Policy'}
      >
        {policyLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <form onSubmit={handlePolicySave} className="space-y-4">
            <Input
              id="detail-workday-start"
              label="Workday Start"
              type="time"
              value={policyForm.workdayStart}
              onChange={(event) => setPolicyForm((current) => ({ ...current, workdayStart: event.target.value }))}
              required
            />
            <Input
              id="detail-late-grace"
              label="Late After Minutes"
              type="number"
              min={0}
              max={720}
              value={policyForm.lateGraceMinutes}
              onChange={(event) => setPolicyForm((current) => ({ ...current, lateGraceMinutes: event.target.value }))}
              required
            />
            <Input
              id="detail-absent-after"
              label="Absent If No Check-In By"
              type="time"
              value={policyForm.absentAfter}
              onChange={(event) => setPolicyForm((current) => ({ ...current, absentAfter: event.target.value }))}
              required
            />
            <Input
              id="detail-standard-minutes"
              label="Standard Minutes Per Day"
              type="number"
              min={1}
              max={1440}
              value={policyForm.standardMinutes}
              onChange={(event) => setPolicyForm((current) => ({ ...current, standardMinutes: event.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                id="detail-annual-leave-days"
                label="Annual Leave Days"
                type="number"
                min={0}
                max={365}
                value={policyForm.annualLeaveDays}
                onChange={(event) => setPolicyForm((current) => ({ ...current, annualLeaveDays: event.target.value }))}
                required
              />
              <Input
                id="detail-sick-days"
                label="Sick Days"
                type="number"
                min={0}
                max={365}
                value={policyForm.sickDays}
                onChange={(event) => setPolicyForm((current) => ({ ...current, sickDays: event.target.value }))}
                required
              />
            </div>
            {policyError && <ErrorMessage message={policyError} />}
            <Button type="submit" loading={policySaving} className="w-full">
              Save Policy
            </Button>
          </form>
        )}
      </Modal>
    </DashboardShell>
  );
}
