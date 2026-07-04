'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Camera } from 'lucide-react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { usersApi, chatApi } from '../../../lib/api';
import { useAuthStore } from '../../../store/authStore';
import { User } from '../../../types';
import { Card, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Avatar } from '../../../components/ui/Avatar';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { Badge } from '../../../components/ui/Badge';
import { useRouter } from 'next/navigation';
import { getApiErrorMessage } from '../../../lib/errors';
import { getDisplayName, getJobTitleLabel, cn, presenceStatus, presenceMeta } from '../../../lib/utils';
import { usePresenceStore } from '../../../store/presenceStore';

const roleBadgeVariant = (role: string) => {
  switch (role) {
    case 'TIER1_GLOBAL_ADMIN': return 'danger' as const;
    case 'TIER2_BRAND_MANAGER': return 'warning' as const;
    case 'TIER3_EMPLOYEE': return 'neutral' as const;
    default: return 'neutral' as const;
  }
};

const roleLabel = (role: string) => {
  switch (role) {
    case 'TIER1_GLOBAL_ADMIN': return 'Admin';
    case 'TIER2_BRAND_MANAGER': return 'Group Admin';
    case 'TIER3_EMPLOYEE': return 'Employee';
    default: return role;
  }
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [creatingDmUserId, setCreatingDmUserId] = useState<string | null>(null);
  const currentUser = useAuthStore((s) => s.user);
  const setAuth = useAuthStore((s) => s.setAuth);
  const accessToken = useAuthStore((s) => s.accessToken);
  const online = usePresenceStore((s) => s.online);
  const router = useRouter();

  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarTargetId, setAvatarTargetId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const canManageAvatar = (e: User) =>
    e.id === currentUser?.id ||
    currentUser?.role === 'TIER1_GLOBAL_ADMIN' ||
    (currentUser?.role === 'TIER2_BRAND_MANAGER' &&
      e.role === 'TIER3_EMPLOYEE' &&
      e.brandId === currentUser?.brandId);

  const pickAvatar = (id: string) => { setAvatarTargetId(id); fileRef.current?.click(); };

  const onAvatarFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !avatarTargetId) return;
    if (file.size > 5 * 1024 * 1024) { setError('Image must be 5 MB or smaller.'); return; }
    setUploadingId(avatarTargetId);
    setError('');
    try {
      const { data } = await usersApi.uploadAvatar(avatarTargetId, file);
      setEmployees((prev) => prev.map((u) => (u.id === data.id ? { ...u, avatarUrl: data.avatarUrl } : u)));
      if (data.id === currentUser?.id && accessToken) setAuth(data, accessToken);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not upload avatar.'));
    } finally {
      setUploadingId(null);
      setAvatarTargetId(null);
    }
  };

  const fetchEmployees = () => {
    setLoading(true);
    setError('');
    usersApi.list()
      .then(({ data }: { data: User[] }) => {
        setEmployees(Array.isArray(data) ? data : []);
      })
      .catch((err: unknown) => {
        setEmployees([]);
        setError(getApiErrorMessage(err, 'Could not load employees.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchEmployees(); }, []);

  const handleSendMessage = async (targetUserId: string) => {
    setCreatingDmUserId(targetUserId);
    try {
      const { data } = await chatApi.createDM(targetUserId);
      router.push(`/dashboard/chat?room=${data.id}`);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not open direct message.'));
    } finally {
      setCreatingDmUserId(null);
    }
  };

  const filtered = employees.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const fullName = getDisplayName(u.firstName, u.lastName, '').toLowerCase();
    return fullName.includes(q) || u.email.toLowerCase().includes(q) || getJobTitleLabel(u.jobTitle).toLowerCase().includes(q);
  });

  return (
    <DashboardShell title="Employees">
      <div className="space-y-6">
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={onAvatarFile}
        />
        {/* Search */}
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or job title..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {error && <ErrorMessage message={error} onRetry={fetchEmployees} />}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gray-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {search ? 'No employees match your search.' : 'No employees found.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((employee) => {
              const isCurrentUser = employee.id === currentUser?.id;
              const jobTitle = getJobTitleLabel(employee.jobTitle);
              return (
                <Card
                  key={employee.id}
                  className={cn(
                    'transition-all duration-200 hover:shadow-md hover:-translate-y-0.5',
                    !employee.isActive && 'opacity-70'
                  )}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="relative shrink-0 group/avatar">
                        <Avatar
                          firstName={employee.firstName}
                          lastName={employee.lastName}
                          avatarUrl={employee.avatarUrl}
                          size="lg"
                          online={online.has(employee.id)}
                        />
                        {canManageAvatar(employee) && (
                          <button
                            type="button"
                            title="Change photo"
                            onClick={() => pickAvatar(employee.id)}
                            disabled={uploadingId === employee.id}
                            className="absolute inset-0 flex items-center justify-center rounded-full bg-gray-900/55 text-white opacity-0 transition-opacity group-hover/avatar:opacity-100 disabled:opacity-100"
                          >
                            {uploadingId === employee.id ? (
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            ) : (
                              <Camera className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-gray-900 truncate">
                            {getDisplayName(employee.firstName, employee.lastName, employee.email)}
                          </h3>
                          <Badge variant={roleBadgeVariant(employee.role)}>
                            {roleLabel(employee.role)}
                          </Badge>
                        </div>

                        <p className="text-xs text-gray-500 mt-0.5 truncate">{employee.email}</p>

                        {jobTitle && (
                          <p className="text-xs text-gray-600 mt-1">{jobTitle}</p>
                        )}

                        <div className="flex items-center gap-3 mt-2">
                          {(() => {
                            const meta = presenceMeta[presenceStatus(employee)];
                            return (
                              <span className={cn('inline-flex items-center gap-1 text-xs', meta.text)}>
                                <span className={cn('w-1.5 h-1.5 rounded-full', meta.dot)} />
                                {meta.label}
                              </span>
                            );
                          })()}
                          {employee.brand && (
                            <span className="text-xs text-gray-400">{employee.brand.name}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-4 grid grid-cols-1 gap-2 border-t border-gray-100 pt-3 sm:grid-cols-2">
                      <Link
                        href={`/dashboard/users/${employee.id}`}
                        className="inline-flex w-full items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:border-gray-400 hover:bg-gray-50"
                      >
                        View Profile
                      </Link>
                      {!isCurrentUser && employee.isActive && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full"
                          loading={creatingDmUserId === employee.id}
                          disabled={creatingDmUserId !== null}
                          onClick={() => handleSendMessage(employee.id)}
                        >
                          <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          Send Message
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
