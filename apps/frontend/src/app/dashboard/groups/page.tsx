'use client';
import { useState, useEffect } from 'react';
import { Settings2, Users, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { brandsApi, workPolicyApi } from '../../../lib/api';
import { Brand as Group, WorkPolicy } from '../../../types';
import { Badge } from '../../../components/ui/Badge';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { getApiErrorMessage } from '../../../lib/errors';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Skeleton } from '../../../components/ui/LoadingScreen';

const GroupsGridSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="rounded-xl border border-gray-200 bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="mt-4 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-2/3" />
        <div className="mt-5 flex items-center gap-2">
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    ))}
  </div>
);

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

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [form, setForm] = useState({ name: '', description: '' });
  const [policyGroup, setPolicyGroup] = useState<Group | null>(null);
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
    setLoading(true);
    setError('');
    brandsApi.list()
      .then(({ data }) => setGroups(Array.isArray(data) ? data : []))
      .catch((err: unknown) => {
        setGroups([]);
        setError(getApiErrorMessage(err, 'Could not load groups.'));
      })
      .finally(() => setLoading(false));
  }, [retryKey]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await brandsApi.create({
        name: form.name,
        description: form.description || undefined,
      });
      setForm({ name: '', description: '' });
      setIsCreateOpen(false);
      setRetryKey((key) => key + 1);
    } catch (err: unknown) {
      setCreateError(getApiErrorMessage(err, 'Could not create the group.'));
    } finally {
      setCreating(false);
    }
  };

  const openPolicy = async (group: Group) => {
    setPolicyGroup(group);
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
  };

  const handlePolicySave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!policyGroup) return;
    setPolicySaving(true);
    setPolicyError('');
    try {
      const workdayStartMin = timeToMinutes(policyForm.workdayStart);
      const lateAfterMin = workdayStartMin + Number(policyForm.lateGraceMinutes || 0);
      const workdayEndMin = timeToMinutes(policyForm.absentAfter);
      await workPolicyApi.update(policyGroup.id, {
        workdayStartMin,
        lateAfterMin,
        workdayEndMin,
        standardMinutes: Number(policyForm.standardMinutes),
        annualLeaveDays: Number(policyForm.annualLeaveDays),
        sickDays: Number(policyForm.sickDays),
      });
      setPolicyGroup(null);
    } catch (err: unknown) {
      setPolicyError(getApiErrorMessage(err, 'Could not save the work policy.'));
    } finally {
      setPolicySaving(false);
    }
  };

  return (
    <DashboardShell title="Groups">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">All Groups</h3>
          <Button onClick={() => setIsCreateOpen(true)}>New Group</Button>
        </div>

        {loading ? (
          <GroupsGridSkeleton />
        ) : error ? (
          <ErrorMessage message={error} onRetry={() => setRetryKey((key) => key + 1)} />
        ) : groups.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No groups found.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">                {groups.map((group) => (
              <div key={group.id} className="bg-white rounded-xl border border-gray-200 p-6 space-y-3 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">
                    <Link href={`/dashboard/groups/${group.id}`} className="hover:text-primary-700 transition-colors">
                      {group.name}
                    </Link>
                  </h3>
                  <Badge variant={group.isActive ? 'success' : 'danger'}>
                    {group.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {group.description && (
                  <Link href={`/dashboard/groups/${group.id}`} className="block text-sm text-gray-600 hover:text-gray-800 transition-colors">
                    {group.description}
                  </Link>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Users className="h-4 w-4" />
                  <span>{group._count?.users ?? 0} employees</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => openPolicy(group)}>
                    <Settings2 className="h-4 w-4" />
                    Policy
                  </Button>
                  <Link
                    href={`/dashboard/groups/${group.id}`}
                    className="flex-1"
                  >
                    <Button size="sm" variant="secondary" className="w-full">
                      <ExternalLink className="h-4 w-4" />
                      Details
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          if (!creating) setIsCreateOpen(false);
        }}
        title="Create Group"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            id="group-name"
            label="Group Name"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            minLength={2}
            maxLength={100}
            required
          />
          <div>
            <label htmlFor="group-description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="group-description"
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              rows={3}
              maxLength={500}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          {createError && <ErrorMessage message={createError} />}
          <Button type="submit" loading={creating} className="w-full">
            Create Group
          </Button>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(policyGroup)}
        onClose={() => {
          if (!policySaving) setPolicyGroup(null);
        }}
        title={policyGroup ? `${policyGroup.name} Policy` : 'Work Policy'}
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
              id="workday-start"
              label="Workday Start"
              type="time"
              value={policyForm.workdayStart}
              onChange={(event) => setPolicyForm((current) => ({ ...current, workdayStart: event.target.value }))}
              required
            />
            <Input
              id="late-grace"
              label="Late After Minutes"
              type="number"
              min={0}
              max={720}
              value={policyForm.lateGraceMinutes}
              onChange={(event) => setPolicyForm((current) => ({ ...current, lateGraceMinutes: event.target.value }))}
              required
            />
            <Input
              id="absent-after"
              label="Absent If No Check-In By"
              type="time"
              value={policyForm.absentAfter}
              onChange={(event) => setPolicyForm((current) => ({ ...current, absentAfter: event.target.value }))}
              required
            />
            <Input
              id="standard-minutes"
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
                id="annual-leave-days"
                label="Annual Leave Days"
                type="number"
                min={0}
                max={365}
                value={policyForm.annualLeaveDays}
                onChange={(event) => setPolicyForm((current) => ({ ...current, annualLeaveDays: event.target.value }))}
                required
              />
              <Input
                id="sick-days"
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
