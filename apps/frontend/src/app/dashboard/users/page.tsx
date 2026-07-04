'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { usersApi, brandsApi } from '../../../lib/api';
import { User, Brand } from '../../../types';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { getApiErrorMessage } from '../../../lib/errors';
import { getDisplayName, getJobTitleLabel, getRoleLabel, presenceStatus, presenceMeta } from '../../../lib/utils';
import { Avatar } from '../../../components/ui/Avatar';
import { usePresenceStore } from '../../../store/presenceStore';
import { useAuthStore } from '../../../store/authStore';
import { format } from 'date-fns';
import { Skeleton } from '../../../components/ui/LoadingScreen';

const roleVariant = (role: string) => {
  switch (role) {
    case 'TIER1_GLOBAL_ADMIN': return 'danger' as const;
    case 'TIER2_BRAND_MANAGER': return 'warning' as const;
    case 'TIER3_EMPLOYEE': return 'info' as const;
    default: return 'neutral' as const;
  }
};

const UsersTableSkeleton = () => (
  <div className="overflow-x-auto">
    <table className="min-w-full divide-y divide-gray-200">
      <thead className="bg-gray-50">
        <tr>
          {['Name', 'Email', 'Role', 'Group', 'Job Title', 'Joined', 'Status', ''].map((heading) => (
            <th key={heading} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {Array.from({ length: 6 }).map((_, index) => (
          <tr key={index}>
            <td className="px-6 py-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-4 w-36" />
              </div>
            </td>
            <td className="px-6 py-4"><Skeleton className="h-4 w-44" /></td>
            <td className="px-6 py-4"><Skeleton className="h-6 w-24 rounded-full" /></td>
            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
            <td className="px-6 py-4"><Skeleton className="h-4 w-28" /></td>
            <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
            <td className="px-6 py-4"><Skeleton className="h-6 w-20 rounded-full" /></td>
            <td className="px-6 py-4"><Skeleton className="h-8 w-20" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const online = usePresenceStore((s) => s.online);
  const currentUser = useAuthStore((s) => s.user);
  const isGlobalAdmin = currentUser?.role === 'TIER1_GLOBAL_ADMIN';

  // Create user modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [groups, setGroups] = useState<Brand[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'TIER3_EMPLOYEE',
    brandId: '',
    jobTitle: '',
  });

  useEffect(() => {
    setLoading(true);
    setError('');
    usersApi.list()
      .then(({ data }) => setUsers(Array.isArray(data) ? data : []))
      .catch((err: unknown) => {
        setUsers([]);
        setError(getApiErrorMessage(err, 'Could not load users.'));
      })
      .finally(() => setLoading(false));
  }, [retryKey]);

  const openCreateModal = async () => {
    setIsCreateOpen(true);
    setCreateError('');
    try {
      const { data } = await brandsApi.list();
      setGroups(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await usersApi.create({
        firstName: createForm.firstName,
        lastName: createForm.lastName,
        email: createForm.email,
        password: createForm.password,
        role: createForm.role,
        brandId: createForm.brandId || undefined,
        jobTitle: createForm.jobTitle || undefined,
      });
      setCreateForm({
        firstName: '', lastName: '', email: '', password: '',
        role: 'TIER3_EMPLOYEE', brandId: '', jobTitle: '',
      });
      setIsCreateOpen(false);
      setRetryKey((key) => key + 1);
    } catch (err: unknown) {
      setCreateError(getApiErrorMessage(err, 'Could not create the user.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <DashboardShell title="Users">
      <div className="space-y-6">
        {isGlobalAdmin && (
          <div className="flex items-center justify-between">
            <div />
            <Button onClick={openCreateModal}>Add Employee</Button>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <UsersTableSkeleton />
          ) : error ? (
            <div className="p-6">
              <ErrorMessage message={error} onRetry={() => setRetryKey((key) => key + 1)} />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Group</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Job Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <Avatar
                            firstName={user.firstName}
                            lastName={user.lastName}
                            avatarUrl={user.avatarUrl}
                            size="sm"
                            online={online.has(user.id)}
                          />
                          <span className="text-sm font-medium text-gray-900">
                            {getDisplayName(user.firstName, user.lastName, user.email)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{user.email}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={roleVariant(user.role)}>{getRoleLabel(user.role)}</Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {user.brand?.name ?? '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {getJobTitleLabel(user.jobTitle) || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {format(new Date(user.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {(() => {
                          const meta = presenceMeta[presenceStatus(user)];
                          return <Badge variant={meta.badge}>{meta.label}</Badge>;
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <Link
                          href={`/dashboard/users/${user.id}`}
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
      </div>

      {/* Add Employee Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          if (!creating) setIsCreateOpen(false);
        }}
        title="Add Employee"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              id="emp-first-name"
              label="First Name"
              value={createForm.firstName}
              onChange={(event) => setCreateForm((current) => ({ ...current, firstName: event.target.value }))}
              minLength={1}
              maxLength={50}
              required
            />
            <Input
              id="emp-last-name"
              label="Last Name"
              value={createForm.lastName}
              onChange={(event) => setCreateForm((current) => ({ ...current, lastName: event.target.value }))}
              minLength={1}
              maxLength={50}
              required
            />
          </div>
          <Input
            id="emp-email"
            label="Email"
            type="email"
            value={createForm.email}
            onChange={(event) => setCreateForm((current) => ({ ...current, email: event.target.value }))}
            required
          />
          <Input
            id="emp-password"
            label="Password"
            type="password"
            value={createForm.password}
            onChange={(event) => setCreateForm((current) => ({ ...current, password: event.target.value }))}
            minLength={8}
            maxLength={72}
            required
          />
          <Input
            id="emp-job-title"
            label="Job Title (optional)"
            value={createForm.jobTitle}
            onChange={(event) => setCreateForm((current) => ({ ...current, jobTitle: event.target.value }))}
            maxLength={100}
          />
          <div>
            <label htmlFor="emp-role" className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              id="emp-role"
              value={createForm.role}
              onChange={(event) => setCreateForm((current) => ({ ...current, role: event.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="TIER3_EMPLOYEE">Employee</option>
              <option value="TIER2_BRAND_MANAGER">Group Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="emp-group" className="block text-sm font-medium text-gray-700 mb-1">
              Group
            </label>
            <select
              id="emp-group"
              value={createForm.brandId}
              onChange={(event) => setCreateForm((current) => ({ ...current, brandId: event.target.value }))}
              required
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="" disabled>Select a group</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>{group.name}</option>
              ))}
            </select>
          </div>
          {createError && <ErrorMessage message={createError} />}
          <Button type="submit" loading={creating} className="w-full">
            Create Employee
          </Button>
        </form>
      </Modal>
    </DashboardShell>
  );
}
