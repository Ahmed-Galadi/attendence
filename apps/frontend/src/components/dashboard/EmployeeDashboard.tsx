'use client';
import { useEffect, useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Timer, CalendarRange, TrendingUp, Plane, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';
import { analyticsApi } from '../../lib/api';
import { EmployeeSummary } from '../../types';
import { getApiErrorMessage } from '../../lib/errors';
import { formatMinutes, minutesToHours, cn } from '../../lib/utils';
import { StatCard } from './StatCard';
import { AttendanceButton } from '../attendance/AttendanceButton';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Badge } from '../ui/Badge';

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const leaveTypeLabel: Record<string, string> = {
  VACATION: 'Vacation',
  SICK: 'Sick',
  PERSONAL: 'Personal',
  UNPAID: 'Unpaid',
};

export const EmployeeDashboard = () => {
  const [data, setData] = useState<EmployeeSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError('');
    analyticsApi
      .me()
      .then(({ data }) => setData(data))
      .catch((err) => setError(getApiErrorMessage(err, 'Could not load your summary.')))
      .finally(() => setLoading(false));
  }, [retry]);

  const series = (data?.dailySeries ?? []).map((d) => ({
    date: d.date,
    hours: +(d.workedMinutes / 60).toFixed(2),
  }));

  const remainingPct = data
    ? Math.round((data.leave.vacationRemaining / Math.max(1, data.leave.annualAllowance)) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Top row: clock in/out + key stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AttendanceButton />

        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            label="Today"
            value={data ? minutesToHours(data.today?.workedMinutes ?? 0) + 'h' : '—'}
            icon={Timer}
            tone="primary"
            hint={data?.today?.checkIn ? `In at ${format(new Date(data.today.checkIn), 'h:mm a')}` : 'Not checked in'}
          />
          <StatCard label="This week" value={data ? minutesToHours(data.weekMinutes) + 'h' : '—'} icon={CalendarRange} tone="sky" />
          <StatCard label="This month" value={data ? minutesToHours(data.month.workedMinutes) + 'h' : '—'} icon={TrendingUp} tone="emerald" />
          <StatCard
            label="Leave left"
            value={data ? `${data.leave.vacationRemaining}d` : '—'}
            icon={Plane}
            tone="violet"
            hint={data ? `of ${data.leave.annualAllowance} days` : undefined}
          />
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => setRetry((r) => r + 1)} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Worked hours chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-primary-600" />
            <h3 className="font-semibold text-gray-900">Your hours — last 14 days</h3>
          </div>
          {loading ? (
            <div className="h-[240px] rounded-lg bg-gray-50 animate-pulse" />
          ) : series.length === 0 ? (
            <p className="py-16 text-center text-sm text-gray-400">No attendance recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={series} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="empHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#255c99" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#255c99" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="h" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  labelFormatter={fmtDay}
                  formatter={(v: number) => [`${v}h`, 'Worked']}
                />
                <Area type="monotone" dataKey="hours" stroke="#255c99" strokeWidth={2} fill="url(#empHours)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Month summary + leave */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">This month</h3>
            <div className="space-y-3 text-sm">
              <Row label="Days present" value={data ? `${data.month.presentDays}` : '—'} />
              <Row label="Late arrivals" value={data ? `${data.month.lateDays}` : '—'} accent={data && data.month.lateDays > 0 ? 'amber' : undefined} />
              <Row label="Overtime" value={data ? formatMinutes(data.month.overtimeMinutes) : '—'} accent={data && data.month.overtimeMinutes > 0 ? 'emerald' : undefined} />
              <Row label="Missing hours" value={data ? formatMinutes(data.month.missingMinutes) : '—'} accent={data && data.month.missingMinutes > 0 ? 'red' : undefined} />
            </div>
            {data && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                  <span>Leave remaining</span>
                  <span className="font-medium text-gray-700">{data.leave.vacationRemaining}/{data.leave.annualAllowance} days</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full bg-primary-500" style={{ width: `${remainingPct}%` }} />
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays className="h-4 w-4 text-primary-600" />
              <h3 className="font-semibold text-gray-900">Upcoming leave</h3>
            </div>
            {data && data.leave.upcoming.length > 0 ? (
              <ul className="space-y-3">
                {data.leave.upcoming.map((l) => (
                  <li key={l.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(l.startDate), 'MMM d')} – {format(new Date(l.endDate), 'MMM d')}
                      </p>
                      <p className="text-xs text-gray-400">{l.days} working day{l.days === 1 ? '' : 's'}</p>
                    </div>
                    <Badge variant="info">{leaveTypeLabel[l.type] ?? l.type}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-center text-sm text-gray-400">No upcoming leave booked.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const Row = ({ label, value, accent }: { label: string; value: string; accent?: 'emerald' | 'amber' | 'red' }) => (
  <div className="flex items-center justify-between">
    <span className="text-gray-500">{label}</span>
    <span
      className={cn(
        'font-semibold tabular-nums',
        accent === 'emerald' && 'text-emerald-600',
        accent === 'amber' && 'text-amber-600',
        accent === 'red' && 'text-red-600',
        !accent && 'text-gray-900'
      )}
    >
      {value}
    </span>
  </div>
);
