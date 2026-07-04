'use client';
import { useState, useEffect } from 'react';
import { attendanceApi } from '../../lib/api';
import { AttendanceRecord } from '../../types';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ErrorMessage } from '../ui/ErrorMessage';
import { getApiErrorMessage } from '../../lib/errors';
import { format } from 'date-fns';

export const AttendanceButton = () => {
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');

  const loadToday = async () => {
    setInitialLoading(true);
    setError('');
    try {
      const { data } = await attendanceApi.today();
      setRecord(data?.checkedIn === false ? null : data);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Could not load today's attendance status."));
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    void loadToday();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCheckIn = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await attendanceApi.checkIn();
      setRecord(data);
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, 'Check-in failed. Please try again.'));
    } finally { setLoading(false); }
  };

  const handleCheckOut = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await attendanceApi.checkOut();
      setRecord(data);
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, 'Check-out failed. Please try again.'));
    } finally { setLoading(false); }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary-600" />
          <h3 className="font-semibold text-gray-900">Today&apos;s Attendance</h3>
        </div>
        <span className="text-xs font-medium text-gray-500">{format(new Date(), 'EEE, MMM d')}</span>
      </div>

      {initialLoading ? (
        <div className="space-y-2">
          <div className="h-6 w-24 rounded-md bg-gray-100 animate-pulse" />
          <div className="h-4 w-40 rounded-md bg-gray-100 animate-pulse" />
        </div>
      ) : record ? (
        <div className="space-y-3">
          <Badge variant={record.status === 'PRESENT' ? 'success' : record.status === 'LATE' ? 'warning' : 'danger'}>
            {record.status}
          </Badge>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs text-gray-500">Checked in</p>
              <p className="font-medium text-gray-900">
                {record.checkIn ? format(new Date(record.checkIn), 'h:mm a') : '—'}
              </p>
            </div>
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs text-gray-500">Checked out</p>
              <p className="font-medium text-gray-900">
                {record.checkOut ? format(new Date(record.checkOut), 'h:mm a') : 'Not yet'}
              </p>
            </div>
          </div>
          {!record.checkOut && (
            <Button onClick={handleCheckOut} loading={loading} variant="secondary" className="w-full">
              {!loading && <LogOut className="h-4 w-4" />}
              Check Out
            </Button>
          )}
        </div>
      ) : (
        <Button onClick={handleCheckIn} loading={loading} className="w-full">
          {!loading && <LogIn className="h-4 w-4" />}
          Check In
        </Button>
      )}

      {error && <ErrorMessage message={error} onRetry={loadToday} />}
    </div>
  );
};
