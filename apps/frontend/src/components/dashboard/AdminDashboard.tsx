'use client';
import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Plane,
  Timer,
  CalendarClock,
  TrendingUp,
} from 'lucide-react';
import { analyticsApi } from '../../lib/api';
import { AdminDashboard as AdminData } from '../../types';
import { getApiErrorMessage } from '../../lib/errors';
import { formatMinutes, minutesToHours } from '../../lib/utils';
import { StatCard } from './StatCard';
import { ErrorMessage } from '../ui/ErrorMessage';

const fmtDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const ChartCard = ({ title, icon: Icon, children }: { title: string; icon: typeof Users; children: React.ReactNode }) => (
  <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
    <div className="flex items-center gap-2 mb-4">
      <Icon className="h-4 w-4 text-primary-600" />
      <h3 className="font-semibold text-gray-900">{title}</h3>
    </div>
    {children}
  </div>
);

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #e2e8f0',
  boxShadow: '0 10px 25px -5px rgb(15 23 42 / 0.10)',
  fontSize: 12,
};

export const AdminDashboard = () => {
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError('');
    analyticsApi
      .dashboard()
      .then(({ data }) => setData(data))
      .catch((err) => setError(getApiErrorMessage(err, 'Could not load workforce analytics.')))
      .finally(() => setLoading(false));
  }, [retry]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-white border border-gray-200/80 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) return <ErrorMessage message={error} onRetry={() => setRetry((r) => r + 1)} />;
  if (!data) return null;

  const { stats, trend, departmentBreakdown, overtimeLeaders, onLeaveList, upcomingLeave } = data;
  const deptData = departmentBreakdown.map((d) => ({ ...d, absent: Math.max(0, d.headcount - d.presentToday) }));
  const overtimeData = overtimeLeaders.map((o) => ({ name: o.name.split(' ')[0], minutes: o.minutes, hours: +(o.minutes / 60).toFixed(1) }));

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Employees" value={stats.totalEmployees} icon={Users} tone="primary" />
        <StatCard label="Present today" value={stats.presentToday} icon={UserCheck} tone="emerald" hint={`${stats.lateToday} arrived late`} />
        <StatCard label="Absent today" value={stats.absentToday} icon={UserX} tone="red" />
        <StatCard label="On leave" value={stats.onLeaveToday} icon={Plane} tone="violet" />
        <StatCard label="Late today" value={stats.lateToday} icon={Clock} tone="amber" />
        <StatCard label="Hours today" value={minutesToHours(stats.totalMinutesToday)} hint="across the team" icon={Timer} tone="sky" />
        <StatCard label="Hours this month" value={minutesToHours(stats.totalMinutesMonth)} icon={TrendingUp} tone="primary" />
        <StatCard label="Pending leave" value={stats.pendingLeave} hint="awaiting review" icon={CalendarClock} tone="amber" />
      </div>

      {/* Time off — on leave today + upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Plane className="h-4 w-4 text-violet-600" />
            <h3 className="font-semibold text-gray-900">On leave today</h3>
            <span className="ml-auto text-sm font-medium text-gray-400">{onLeaveList.length}</span>
          </div>
          {onLeaveList.length === 0 ? (
            <p className="py-2 text-sm text-gray-400">Everyone is in today.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {onLeaveList.map((p, i) => (
                <li key={i} className="flex items-center gap-2 rounded-lg bg-violet-50 ring-1 ring-violet-600/10 px-3 py-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-600 text-[0.6rem] font-bold text-white">
                    {p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                  </span>
                  <span className="text-sm font-medium text-gray-800">{p.name}</span>
                  <span className="text-xs text-gray-400">until {fmtDay(p.until.slice(0, 10))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <CalendarClock className="h-4 w-4 text-primary-600" />
            <h3 className="font-semibold text-gray-900">Upcoming leave</h3>
            <span className="ml-auto text-sm font-medium text-gray-400">{upcomingLeave.length}</span>
          </div>
          {upcomingLeave.length === 0 ? (
            <p className="py-2 text-sm text-gray-400">No approved leave scheduled.</p>
          ) : (
            <ul className="space-y-2.5">
              {upcomingLeave.map((p, i) => (
                <li key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-[0.6rem] font-bold text-primary-700">
                      {p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                    </span>
                    <span className="text-sm font-medium text-gray-800 truncate">{p.name}</span>
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">
                    {fmtDay(p.startDate.slice(0, 10))} – {fmtDay(p.endDate.slice(0, 10))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Attendance trend */}
      <ChartCard title="Attendance — last 14 days" icon={TrendingUp}>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={trend} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="present" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#059669" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#059669" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="late" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d97706" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#d97706" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={fmtDay} />
            <Area type="monotone" dataKey="present" stroke="#059669" strokeWidth={2} fill="url(#present)" name="Present" />
            <Area type="monotone" dataKey="late" stroke="#d97706" strokeWidth={2} fill="url(#late)" name="Late" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department attendance */}
        <ChartCard title="Department attendance today" icon={Users}>
          {deptData.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-400">No departments configured.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={deptData} layout="vertical" margin={{ top: 0, right: 12, left: 8, bottom: 0 }} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="presentToday" stackId="a" fill="#255c99" name="Present" radius={[4, 0, 0, 4]} />
                <Bar dataKey="absent" stackId="a" fill="#e2e8f0" name="Out" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Overtime leaders */}
        <ChartCard title="Overtime this month" icon={Timer}>
          {overtimeData.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-400">No overtime recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={overtimeData} margin={{ top: 5, right: 8, left: -18, bottom: 0 }} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="h" />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} formatter={(v: number) => [`${v}h`, 'Overtime']} />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {overtimeData.map((_, i) => (
                    <Cell key={i} fill={['#12273f', '#255c99', '#4f80b8', '#7ea3cc', '#b7d0e9'][i] ?? '#b7d0e9'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
};
