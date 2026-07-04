'use client';
import { useState, useRef } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { Card, CardHeader, CardContent } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Avatar } from '../../../components/ui/Avatar';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { authApi, usersApi } from '../../../lib/api';
import { useAuthStore } from '../../../store/authStore';
import { getApiErrorMessage } from '../../../lib/errors';
import { getJobTitleLabel, getRoleLabel } from '../../../lib/utils';

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setAuth = useAuthStore((s) => s.setAuth);
  const accessToken = useAuthStore((s) => s.accessToken);

  // Profile form state
  const [profile, setProfile] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    jobTitle: getJobTitleLabel(user?.jobTitle),
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Password form state
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Avatar upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  const handleAvatarSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow re-selecting same file
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Image must be 5 MB or smaller.');
      return;
    }
    setAvatarSaving(true);
    setAvatarError('');
    try {
      const { data } = await usersApi.uploadAvatar(user.id, file);
      if (accessToken) setAuth(data, accessToken);
    } catch (err: unknown) {
      setAvatarError(getApiErrorMessage(err, 'Could not upload avatar.'));
    } finally {
      setAvatarSaving(false);
    }
  };

  const profileChanged =
    profile.firstName !== (user?.firstName ?? '') ||
    profile.lastName !== (user?.lastName ?? '') ||
    profile.jobTitle !== getJobTitleLabel(user?.jobTitle);

  const handleProfileSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError('');
    setProfileSuccess(false);

    try {
      const payload: { firstName?: string; lastName?: string; jobTitle?: string | null } = {};
      if (profile.firstName !== user?.firstName) payload.firstName = profile.firstName;
      if (profile.lastName !== user?.lastName) payload.lastName = profile.lastName;
      if (profile.jobTitle !== getJobTitleLabel(user?.jobTitle)) payload.jobTitle = profile.jobTitle || null;

      if (Object.keys(payload).length === 0) {
        setProfileSuccess(true);
        return;
      }

      const { data } = await authApi.updateProfile(payload);
      if (accessToken) setAuth(data.user, accessToken);
      setProfileSuccess(true);
    } catch (err: unknown) {
      setProfileError(getApiErrorMessage(err, 'Could not update profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordSaving(true);
    setPasswordError('');
    setPasswordSuccess(false);

    if (password.newPassword !== password.confirmPassword) {
      setPasswordError('Passwords do not match.');
      setPasswordSaving(false);
      return;
    }

    try {
      await authApi.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setPasswordSuccess(true);
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: unknown) {
      setPasswordError(getApiErrorMessage(err, 'Could not change password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <DashboardShell title="Settings">
      <div className="max-w-2xl space-y-8">
        {/* Avatar Section */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Photo</h3>
            <p className="text-sm text-gray-500 mt-1">JPEG, PNG, WebP or GIF, up to 5 MB.</p>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-5">
              <Avatar
                firstName={user?.firstName}
                lastName={user?.lastName}
                avatarUrl={user?.avatarUrl}
                size="xl"
              />
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarSelect}
                />
                <Button
                  type="button"
                  variant="secondary"
                  loading={avatarSaving}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {user?.avatarUrl ? 'Change photo' : 'Upload photo'}
                </Button>
                {avatarError && <p className="text-xs text-red-600">{avatarError}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Section */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Profile</h3>
            <p className="text-sm text-gray-500 mt-1">
              Update your personal information.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="first-name"
                  label="First Name"
                  value={profile.firstName}
                  onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
                  minLength={1}
                  maxLength={50}
                  required
                />
                <Input
                  id="last-name"
                  label="Last Name"
                  value={profile.lastName}
                  onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
                  minLength={1}
                  maxLength={50}
                  required
                />
              </div>
              <Input
                id="job-title"
                label="Job Title"
                value={profile.jobTitle}
                onChange={(e) => setProfile((p) => ({ ...p, jobTitle: e.target.value }))}
                maxLength={100}
                placeholder="e.g. Senior Software Engineer"
              />
              {profileError && <ErrorMessage message={profileError} />}
              {profileSuccess && (
                <p className="text-sm text-green-600 font-medium">Profile updated successfully.</p>
              )}
              <Button type="submit" loading={profileSaving} disabled={!profileChanged}>
                Save Changes
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password Section */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Change Password</h3>
            <p className="text-sm text-gray-500 mt-1">
              Choose a strong password that you don&apos;t use elsewhere.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <Input
                id="current-password"
                label="Current Password"
                type="password"
                value={password.currentPassword}
                onChange={(e) => setPassword((p) => ({ ...p, currentPassword: e.target.value }))}
                minLength={1}
                required
              />
              <Input
                id="new-password"
                label="New Password"
                type="password"
                value={password.newPassword}
                onChange={(e) => setPassword((p) => ({ ...p, newPassword: e.target.value }))}
                minLength={8}
                maxLength={72}
                required
              />
              <Input
                id="confirm-password"
                label="Confirm New Password"
                type="password"
                value={password.confirmPassword}
                onChange={(e) => setPassword((p) => ({ ...p, confirmPassword: e.target.value }))}
                minLength={8}
                maxLength={72}
                required
              />
              {passwordError && <ErrorMessage message={passwordError} />}
              {passwordSuccess && (
                <p className="text-sm text-green-600 font-medium">Password changed successfully.</p>
              )}
              <Button type="submit" loading={passwordSaving}>
                Change Password
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Account Info */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Account</h3>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-gray-200">
              <div className="flex justify-between py-3">
                <dt className="text-sm font-medium text-gray-500">Email</dt>
                <dd className="text-sm text-gray-900">{user?.email}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-sm font-medium text-gray-500">Role</dt>
                <dd className="text-sm text-gray-900">
                  {getRoleLabel(user?.role)}
                </dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-sm font-medium text-gray-500">Group</dt>
                <dd className="text-sm text-gray-900">{user?.brand?.name ?? '—'}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="text-sm text-green-600 font-medium">Active</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
