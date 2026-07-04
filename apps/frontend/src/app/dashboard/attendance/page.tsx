'use client';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { AttendanceButton } from '../../../components/attendance/AttendanceButton';
import { AttendanceHistory } from '../../../components/attendance/AttendanceHistory';

export default function AttendancePage() {
  return (
    <DashboardShell title="Attendance">
      <div className="space-y-6">
        <AttendanceButton />
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">History</h3>
          <AttendanceHistory />
        </div>
      </div>
    </DashboardShell>
  );
}
