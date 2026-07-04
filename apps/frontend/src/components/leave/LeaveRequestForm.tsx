'use client';
import { useState } from 'react';
import { leaveApi } from '../../lib/api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { getApiErrorMessage } from '../../lib/errors';

const leaveTypes = ['VACATION', 'SICK', 'PERSONAL', 'UNPAID'] as const;

export const LeaveRequestForm = ({ onSuccess }: { onSuccess: () => void }) => {
  const [form, setForm] = useState({
    type: 'VACATION' as typeof leaveTypes[number],
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await leaveApi.create({
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
      });
      onSuccess();
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, 'Could not submit the leave request. Please try again.'));
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type</label>
        <select
          value={form.type}
          onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as typeof leaveTypes[number] }))}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        >
          {leaveTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <Input
        type="date" label="Start Date" value={form.startDate}
        onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} required
      />
      <Input
        type="date" label="End Date" value={form.endDate}
        onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} required
      />
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
        <textarea
          value={form.reason}
          onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
          rows={3}
          required
          minLength={10}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
      </div>
      {error && <ErrorMessage message={error} />}
      <Button type="submit" loading={loading} className="w-full">Submit Request</Button>
    </form>
  );
};
