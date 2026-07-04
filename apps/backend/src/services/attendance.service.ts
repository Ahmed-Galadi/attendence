import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { AttendanceStatus, Prisma, Role } from '@prisma/client';
import {
  getPolicyForUser,
  minutesSinceMidnight,
  diffMinutes,
  startOfDay,
} from '../lib/workhours';

export class AttendanceService {
  async checkIn(userId: string, note?: string) {
    const today = startOfDay(new Date());

    const existing = await prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (existing?.checkIn) {
      throw new AppError(409, 'Already checked in today');
    }

    const now = new Date();
    const policy = await getPolicyForUser(userId);
    // "Late" is now driven by the group's configurable WorkPolicy, not a hardcoded time.
    const status =
      minutesSinceMidnight(now) > policy.lateAfterMin
        ? AttendanceStatus.LATE
        : AttendanceStatus.PRESENT;

    return prisma.attendanceRecord.upsert({
      where: { userId_date: { userId, date: today } },
      create: { userId, date: today, checkIn: now, status, note },
      update: { checkIn: now, status, note },
    });
  }

  async checkOut(userId: string, note?: string) {
    const today = startOfDay(new Date());

    const record = await prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (!record?.checkIn) throw new AppError(400, 'You must check in before checking out');
    if (record.checkOut) throw new AppError(409, 'Already checked out today');

    const now = new Date();
    const policy = await getPolicyForUser(userId);
    const workedMinutes = diffMinutes(record.checkIn, now);
    const earlyDeparture = minutesSinceMidnight(now) < policy.workdayEndMin;

    return prisma.attendanceRecord.update({
      where: { userId_date: { userId, date: today } },
      data: {
        checkOut: now,
        workedMinutes,
        earlyDeparture,
        note: note ?? record.note,
      },
    });
  }

  async checkInForUser(
    targetUserId: string,
    callerRole: Role,
    callerBrandId: string | null,
    note?: string
  ) {
    if (callerRole === Role.TIER3_EMPLOYEE) {
      throw new AppError(403, 'Employees can only check in themselves');
    }

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, brandId: true, isActive: true },
    });
    if (!target) throw new AppError(404, 'User not found');
    if (!target.isActive) throw new AppError(409, 'Cannot check in an inactive user');

    if (callerRole === Role.TIER2_BRAND_MANAGER) {
      if (!callerBrandId || target.brandId !== callerBrandId || target.role !== Role.TIER3_EMPLOYEE) {
        throw new AppError(403, 'Group admins can only check in employees from their own group');
      }
    }

    return this.checkIn(targetUserId, note ?? 'Checked in by an admin');
  }

  async markAbsentForUser(
    targetUserId: string,
    callerRole: Role,
    callerBrandId: string | null,
    note?: string
  ) {
    if (callerRole === Role.TIER3_EMPLOYEE) {
      throw new AppError(403, 'Employees cannot mark attendance for other users');
    }

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, brandId: true, isActive: true },
    });
    if (!target) throw new AppError(404, 'User not found');
    if (!target.isActive) throw new AppError(409, 'Cannot mark an inactive user absent');

    if (callerRole === Role.TIER2_BRAND_MANAGER) {
      if (!callerBrandId || target.brandId !== callerBrandId || target.role !== Role.TIER3_EMPLOYEE) {
        throw new AppError(403, 'Group admins can only mark employees from their own group absent');
      }
    }

    const today = startOfDay(new Date());
    const existing = await prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId: targetUserId, date: today } },
    });
    if (existing?.checkIn) throw new AppError(409, 'Cannot mark a checked-in user absent');

    return prisma.attendanceRecord.upsert({
      where: { userId_date: { userId: targetUserId, date: today } },
      create: {
        userId: targetUserId,
        date: today,
        status: AttendanceStatus.ABSENT,
        note: note ?? 'Marked absent by an admin',
      },
      update: {
        status: AttendanceStatus.ABSENT,
        note: note ?? existing?.note ?? 'Marked absent by an admin',
      },
    });
  }

  async getHistory(
    callerId: string,
    callerRole: Role,
    callerBrandId: string | null,
    filters: {
      userId?: string;
      startDate?: Date;
      endDate?: Date;
      page: number;
      limit: number;
    }
  ) {
    const { userId, startDate, endDate, page, limit } = filters;

    // Permission check
    if (callerRole === Role.TIER3_EMPLOYEE && userId && userId !== callerId) {
      throw new AppError(403, 'You can only view your own attendance');
    }

    if (callerRole === Role.TIER2_BRAND_MANAGER && !callerBrandId) {
      throw new AppError(403, 'Group admin has no group assigned');
    }

    const where: Prisma.AttendanceRecordWhereInput = {};

    if (callerRole === Role.TIER3_EMPLOYEE) {
      where.userId = callerId;
    } else if (callerRole === Role.TIER2_BRAND_MANAGER) {
      where.user = { brandId: callerBrandId! };
      if (userId) where.userId = userId;
    } else {
      // TIER1 — sees everything
      if (userId) where.userId = userId;
    }

    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const [total, records] = await Promise.all([
      prisma.attendanceRecord.count({ where }),
      prisma.attendanceRecord.findMany({
        where,
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { records, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getTodayStatus(userId: string) {
    const today = startOfDay(new Date());
    return prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });
  }
}

export const attendanceService = new AttendanceService();
