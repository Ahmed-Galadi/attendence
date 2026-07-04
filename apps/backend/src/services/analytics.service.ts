import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { LeaveStatus, LeaveType, Prisma, Role } from '@prisma/client';
import {
  getPolicyForUser,
  getPolicyForBrand,
  diffMinutes,
  overtimeMinutes,
  missingMinutes,
  startOfDay,
  startOfMonth,
  startOfWeek,
  addDays,
  isWorkday,
  workingDaysBetween,
} from '../lib/workhours';

/** Minutes worked for a record, counting an open (checked-in, not-out) shift up to `now`. */
function liveWorkedMinutes(
  record: { checkIn: Date | null; checkOut: Date | null; workedMinutes: number | null },
  now: Date
): number {
  if (record.workedMinutes != null) return record.workedMinutes;
  if (record.checkIn && !record.checkOut) return diffMinutes(record.checkIn, now);
  return 0;
}

export interface GroupAttendanceStats {
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  onLeaveToday: number;
  totalMinutesToday: number;
  checkedIn: {
    id: string;
    name: string;
    email: string;
    checkIn: string | null;
    status: string;
  }[];
  notCheckedIn: {
    id: string;
    name: string;
    email: string;
    status: string;
  }[];
}

export class AnalyticsService {
  // ─── Employee summary ─────────────────────────────────────────
  async employeeSummary(userId: string) {
    const now = new Date();
    const today = startOfDay(now);
    const weekStart = startOfWeek(now);
    const monthStart = startOfMonth(now);
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const last14Start = addDays(today, -13);

    const policy = await getPolicyForUser(userId);

    const [todayRecord, monthRecords, recent, approvedLeaves] = await Promise.all([
      prisma.attendanceRecord.findUnique({ where: { userId_date: { userId, date: today } } }),
      prisma.attendanceRecord.findMany({
        where: { userId, date: { gte: monthStart } },
        orderBy: { date: 'asc' },
      }),
      prisma.attendanceRecord.findMany({
        where: { userId, date: { gte: last14Start } },
        orderBy: { date: 'asc' },
      }),
      prisma.leaveRequest.findMany({
        where: { userId, status: LeaveStatus.APPROVED, endDate: { gte: yearStart } },
        orderBy: { startDate: 'asc' },
      }),
    ]);

    // Week / month worked totals
    const weekMinutes = monthRecords
      .filter((r) => r.date >= weekStart)
      .reduce((sum, r) => sum + liveWorkedMinutes(r, now), 0);

    let monthMinutes = 0;
    let presentDays = 0;
    let lateDays = 0;
    let overtime = 0;
    let missing = 0;
    for (const r of monthRecords) {
      const worked = liveWorkedMinutes(r, now);
      monthMinutes += worked;
      if (r.checkIn) presentDays++;
      if (r.status === 'LATE') lateDays++;
      if (r.checkOut) {
        overtime += overtimeMinutes(worked, policy.standardMinutes);
        missing += missingMinutes(worked, policy.standardMinutes);
      }
    }

    // Leave balance: vacation days used this calendar year (working days only).
    const vacationUsed = approvedLeaves
      .filter((l) => l.type === LeaveType.VACATION)
      .reduce((sum, l) => {
        const start = l.startDate < yearStart ? yearStart : l.startDate;
        return sum + workingDaysBetween(start, l.endDate, policy.workdays);
      }, 0);

    const upcoming = approvedLeaves
      .filter((l) => startOfDay(l.endDate) >= today)
      .slice(0, 5)
      .map((l) => ({
        id: l.id,
        type: l.type,
        startDate: l.startDate,
        endDate: l.endDate,
        days: workingDaysBetween(l.startDate, l.endDate, policy.workdays),
      }));

    const dailySeries = recent.map((r) => ({
      date: r.date,
      workedMinutes: liveWorkedMinutes(r, now),
      status: r.status,
    }));

    return {
      today: todayRecord
        ? {
            status: todayRecord.status,
            checkIn: todayRecord.checkIn,
            checkOut: todayRecord.checkOut,
            workedMinutes: liveWorkedMinutes(todayRecord, now),
            earlyDeparture: todayRecord.earlyDeparture,
          }
        : null,
      weekMinutes,
      month: {
        workedMinutes: monthMinutes,
        overtimeMinutes: overtime,
        missingMinutes: missing,
        presentDays,
        lateDays,
      },
      leave: {
        annualAllowance: policy.annualLeaveDays,
        vacationUsed,
        vacationRemaining: Math.max(0, policy.annualLeaveDays - vacationUsed),
        upcoming,
      },
      policy: {
        standardMinutes: policy.standardMinutes,
        workdayStartMin: policy.workdayStartMin,
        workdayEndMin: policy.workdayEndMin,
      },
      dailySeries,
    };
  }

  // ─── Admin / manager dashboard ────────────────────────────────
  async adminDashboard(callerRole: Role, callerBrandId: string | null) {
    if (callerRole === Role.TIER3_EMPLOYEE) {
      throw new AppError(403, 'Not authorized to view workforce analytics');
    }
    if (callerRole === Role.TIER2_BRAND_MANAGER && !callerBrandId) {
      throw new AppError(403, 'Group admin has no group assigned');
    }

    const now = new Date();
    const today = startOfDay(now);
    const monthStart = startOfMonth(now);
    const last14Start = addDays(today, -13);

    // Workforce in scope = non-admin users (TIER1 sees all groups, TIER2 only theirs).
    const userWhere: Prisma.UserWhereInput = {
      role: { not: Role.TIER1_GLOBAL_ADMIN },
      isActive: true,
    };
    if (callerRole === Role.TIER2_BRAND_MANAGER) userWhere.brandId = callerBrandId;

    const workforce = await prisma.user.findMany({
      where: userWhere,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        brandId: true,
        department: { select: { id: true, name: true } },
      },
    });
    const ids = workforce.map((u) => u.id);
    const totalEmployees = workforce.length;

    const policy = await getPolicyForBrand(
      callerRole === Role.TIER2_BRAND_MANAGER ? callerBrandId : null
    );

    if (ids.length === 0) {
      return this.emptyDashboard(totalEmployees, today, policy.workdays);
    }

    const [records14, monthRecords, approvedLeaves, pendingLeaveCount, upcomingLeaveRows] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { userId: { in: ids }, date: { gte: last14Start } },
        select: { userId: true, date: true, status: true, checkIn: true, checkOut: true, workedMinutes: true },
      }),
      prisma.attendanceRecord.findMany({
        where: { userId: { in: ids }, date: { gte: monthStart } },
        select: { userId: true, checkIn: true, checkOut: true, workedMinutes: true },
      }),
      prisma.leaveRequest.findMany({
        where: {
          userId: { in: ids },
          status: LeaveStatus.APPROVED,
          startDate: { lte: today },
          endDate: { gte: today },
        },
        select: {
          userId: true,
          type: true,
          endDate: true,
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.leaveRequest.count({
        where: { userId: { in: ids }, status: LeaveStatus.PENDING },
      }),
      prisma.leaveRequest.findMany({
        where: { userId: { in: ids }, status: LeaveStatus.APPROVED, startDate: { gt: today } },
        orderBy: { startDate: 'asc' },
        take: 6,
        select: {
          type: true,
          startDate: true,
          endDate: true,
          user: { select: { firstName: true, lastName: true } },
        },
      }),
    ]);

    const onLeaveTodayIds = new Set(approvedLeaves.map((l) => l.userId));
    const onLeaveList = approvedLeaves.map((l) => ({
      name: `${l.user.firstName} ${l.user.lastName}`,
      type: l.type,
      until: l.endDate,
    }));
    const upcomingLeave = upcomingLeaveRows.map((l) => ({
      name: `${l.user.firstName} ${l.user.lastName}`,
      type: l.type,
      startDate: l.startDate,
      endDate: l.endDate,
    }));
    const todayKey = today.getTime();
    const todayRecords = records14.filter((r) => startOfDay(r.date).getTime() === todayKey);

    const presentToday = todayRecords.filter((r) => r.checkIn).length;
    const lateToday = todayRecords.filter((r) => r.status === 'LATE').length;
    const onLeaveToday = onLeaveTodayIds.size;
    const totalMinutesToday = todayRecords.reduce((s, r) => s + liveWorkedMinutes(r, now), 0);
    const absentToday = isWorkday(today, policy.workdays)
      ? Math.max(0, totalEmployees - presentToday - onLeaveToday)
      : 0;

    // 14-day attendance trend (present / late / absent counts per day)
    const trend: { date: string; present: number; late: number; absent: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const day = addDays(last14Start, i);
      const key = day.getTime();
      const dayRecords = records14.filter((r) => startOfDay(r.date).getTime() === key);
      const present = dayRecords.filter((r) => r.checkIn).length;
      const late = dayRecords.filter((r) => r.status === 'LATE').length;
      const absent = isWorkday(day, policy.workdays) ? Math.max(0, totalEmployees - present) : 0;
      trend.push({ date: day.toISOString().slice(0, 10), present, late, absent });
    }

    // Department breakdown (present today vs headcount)
    const deptMap = new Map<string, { name: string; headcount: number; presentToday: number }>();
    const presentTodayIds = new Set(todayRecords.filter((r) => r.checkIn).map((r) => r.userId));
    for (const u of workforce) {
      const name = u.department?.name ?? 'Unassigned';
      const key = u.department?.id ?? 'unassigned';
      const entry = deptMap.get(key) ?? { name, headcount: 0, presentToday: 0 };
      entry.headcount++;
      if (presentTodayIds.has(u.id)) entry.presentToday++;
      deptMap.set(key, entry);
    }
    const departmentBreakdown = Array.from(deptMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    // Overtime leaders this month
    const overtimeByUser = new Map<string, number>();
    for (const r of monthRecords) {
      if (!r.checkOut) continue;
      const ot = overtimeMinutes(r.workedMinutes ?? 0, policy.standardMinutes);
      if (ot > 0) overtimeByUser.set(r.userId, (overtimeByUser.get(r.userId) ?? 0) + ot);
    }
    const nameById = new Map(workforce.map((u) => [u.id, `${u.firstName} ${u.lastName}`]));
    const overtimeLeaders = Array.from(overtimeByUser.entries())
      .map(([userId, minutes]) => ({ userId, name: nameById.get(userId) ?? 'Unknown', minutes }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 5);

    const totalMinutesMonth = monthRecords.reduce((s, r) => s + liveWorkedMinutes(r, now), 0);

    return {
      stats: {
        totalEmployees,
        presentToday,
        absentToday,
        lateToday,
        onLeaveToday,
        totalMinutesToday,
        totalMinutesMonth,
        pendingLeave: pendingLeaveCount,
      },
      trend,
      departmentBreakdown,
      overtimeLeaders,
      onLeaveList,
      upcomingLeave,
    };
  }

  // ─── Group attendance stats ────────────────────────────────────
  async groupAttendanceStats(brandId: string, callerRole: Role, callerBrandId: string | null) {
    if (callerRole === Role.TIER3_EMPLOYEE) {
      throw new AppError(403, 'Not authorized to view group attendance stats');
    }

    // Group admins can only view their own group
    if (callerRole === Role.TIER2_BRAND_MANAGER) {
      if (!callerBrandId || callerBrandId !== brandId) {
        throw new AppError(403, 'You can only view attendance stats for your own group');
      }
    }

    const now = new Date();
    const today = startOfDay(now);

    const brand = await prisma.brand.findUnique({
      where: { id: brandId },
      select: { id: true, name: true, isActive: true },
    });
    if (!brand) throw new AppError(404, 'Group not found');

    // All active, non-global-admin users in this group (inactive users excluded from attendance stats)
    const users = await prisma.user.findMany({
      where: {
        brandId,
        role: { not: Role.TIER1_GLOBAL_ADMIN },
        isActive: true,
      },
      select: { id: true, firstName: true, lastName: true, email: true },
    });

    const userIds = users.map((u) => u.id);
    const totalEmployees = users.length;

    const policy = await getPolicyForBrand(brandId);

    if (totalEmployees === 0) {
      return {
        totalEmployees: 0,
        presentToday: 0,
        lateToday: 0,
        absentToday: 0,
        onLeaveToday: 0,
        totalMinutesToday: 0,
        checkedIn: [],
        notCheckedIn: [],
      };
    }

    const [todayRecords, approvedLeavesToday] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { userId: { in: userIds }, date: today },
        select: { userId: true, checkIn: true, checkOut: true, status: true, workedMinutes: true },
      }),
      prisma.leaveRequest.findMany({
        where: {
          userId: { in: userIds },
          status: LeaveStatus.APPROVED,
          startDate: { lte: today },
          endDate: { gte: today },
        },
        select: { userId: true },
      }),
    ]);

    const onLeaveUserIds = new Set(approvedLeavesToday.map((l) => l.userId));
    const recordByUser = new Map(todayRecords.map((r) => [r.userId, r]));

    const checkedIn: { id: string; name: string; email: string; checkIn: string | null; status: string }[] = [];
    const notCheckedIn: { id: string; name: string; email: string; status: string }[] = [];

    let totalMinutesToday = 0;
    let presentCount = 0;
    let lateCount = 0;
    const markedAbsentUserIds = new Set<string>();

    for (const user of users) {
      const name = `${user.firstName} ${user.lastName}`;
      const record = recordByUser.get(user.id);

      // Already marked absent today (attendance record exists but no check-in)
      if (record && !record.checkIn && record.status === 'ABSENT') {
        markedAbsentUserIds.add(user.id);
        continue;
      }

      if (record?.checkIn) {
        totalMinutesToday += record.workedMinutes ?? 0;
        if (record.status === 'LATE') lateCount++;
        else presentCount++;
        checkedIn.push({
          id: user.id,
          name,
          email: user.email,
          checkIn: record.checkIn.toISOString(),
          status: record.status,
        });
      } else {
        const status = onLeaveUserIds.has(user.id)
          ? 'on_leave'
          : isWorkday(today, policy.workdays)
            ? 'absent'
            : 'off';
        notCheckedIn.push({
          id: user.id,
          name,
          email: user.email,
          status,
        });
      }
    }

    // Users who are not expected to check in (on leave, marked absent, or day off)
    const notExpectedUserIds = new Set([...onLeaveUserIds, ...markedAbsentUserIds]);
    const isTodayWorkday = isWorkday(today, policy.workdays);
    const absentToday = isTodayWorkday
      ? Math.max(0, totalEmployees - presentCount - lateCount - notExpectedUserIds.size)
      : 0;

    return {
      totalEmployees,
      presentToday: presentCount,
      lateToday: lateCount,
      absentToday,
      onLeaveToday: onLeaveUserIds.size,
      totalMinutesToday,
      checkedIn,
      notCheckedIn,
    };
  }

  private emptyDashboard(totalEmployees: number, today: Date, workdays: readonly number[]) {
    const trend = Array.from({ length: 14 }, (_, i) => ({
      date: addDays(addDays(today, -13), i).toISOString().slice(0, 10),
      present: 0,
      late: 0,
      absent: 0,
    }));
    return {
      stats: {
        totalEmployees,
        presentToday: 0,
        absentToday: 0,
        lateToday: 0,
        onLeaveToday: 0,
        totalMinutesToday: 0,
        totalMinutesMonth: 0,
        pendingLeave: 0,
      },
      trend,
      departmentBreakdown: [],
      overtimeLeaders: [],
      onLeaveList: [],
      upcomingLeave: [],
    };
  }
}

export const analyticsService = new AnalyticsService();
