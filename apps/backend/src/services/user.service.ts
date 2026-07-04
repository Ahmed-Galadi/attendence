import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { config } from '../config/env';
import { AttendanceStatus, LeaveStatus, Prisma, Role } from '@prisma/client';
import { onLeaveUserIds } from '../lib/presence';
import { uploadObject, removeObjectByUrl } from '../lib/storage';
import {
  addDays,
  diffMinutes,
  getPolicyForBrand,
  isWorkday,
  minutesSinceMidnight,
  startOfDay,
} from '../lib/workhours';

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const userSelect = {
  id: true, email: true, firstName: true, lastName: true,
  role: true, jobTitle: true, avatarUrl: true, isActive: true,
  brandId: true, createdAt: true, updatedAt: true,
  brand: { select: { id: true, name: true } },
} as const;

export class UserService {
  async findAll(callerRole: Role, callerBrandId: string | null, filterBrandId?: string | null) {
    if (callerRole === Role.TIER2_BRAND_MANAGER && !callerBrandId) {
      throw new AppError(403, 'Group admin has no group assigned');
    }

    if (callerRole === Role.TIER2_BRAND_MANAGER) {
      filterBrandId = undefined; // group admins can only see their own group
    }

    const where =
      callerRole === Role.TIER1_GLOBAL_ADMIN
        ? filterBrandId ? { brandId: filterBrandId } : {}
        : { brandId: callerBrandId! };

    const users = await prisma.user.findMany({ where, select: userSelect, orderBy: { createdAt: 'desc' } });
    const onLeave = await onLeaveUserIds(users.map((u) => u.id));
    return users.map((u) => ({ ...u, onLeaveToday: onLeave.has(u.id) }));
  }

  async findById(id: string, callerRole: Role, callerBrandId: string | null) {
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) throw new AppError(404, 'User not found');

    if (callerRole !== Role.TIER1_GLOBAL_ADMIN && user.brandId !== callerBrandId) {
      throw new AppError(403, 'Access denied');
    }

    const onLeave = await onLeaveUserIds([user.id]);
    return { ...user, onLeaveToday: onLeave.has(user.id) };
  }

  async create(
    data: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role: Role;
      jobTitle?: string;
      brandId?: string;
    },
    callerRole: Role,
    callerBrandId: string | null
  ) {
    const createData = { ...data };

    if (callerRole === Role.TIER2_BRAND_MANAGER) {
      if (!callerBrandId) throw new AppError(403, 'Group admin has no group assigned');
      if (createData.role !== Role.TIER3_EMPLOYEE) {
        throw new AppError(403, 'Group admins can only create employee accounts');
      }
      if (createData.brandId && createData.brandId !== callerBrandId) {
        throw new AppError(403, 'Cannot create users in another group');
      }
      createData.brandId = callerBrandId;
    }

    if (createData.role === Role.TIER1_GLOBAL_ADMIN) {
      createData.brandId = undefined;
    } else if (!createData.brandId) {
      throw new AppError(400, 'A group is required for admins and employees');
    }

    if (createData.brandId) {
      const brand = await prisma.brand.findUnique({
        where: { id: createData.brandId },
        select: { id: true, isActive: true },
      });
      if (!brand) throw new AppError(404, 'Group not found');
      if (!brand.isActive) throw new AppError(409, 'Cannot assign users to an inactive group');
    }

    const existing = await prisma.user.findUnique({ where: { email: createData.email } });
    if (existing) throw new AppError(409, 'Email already in use');

    const passwordHash = await bcrypt.hash(createData.password, config.bcrypt.rounds);
    const { password: _, ...cleanData } = createData;

    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { ...cleanData, passwordHash },
        select: userSelect,
      });

      if (user.brandId) {
        const rooms = await tx.chatRoom.findMany({
          where: { brandId: user.brandId, isDefault: true },
          select: { id: true },
        });
        if (rooms.length) {
          await tx.chatRoomMember.createMany({
            data: rooms.map((room) => ({ chatRoomId: room.id, userId: user.id })),
            skipDuplicates: true,
          });
        }
      }

      return user;
    });
  }

  async update(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      jobTitle?: string | null;
      brandId?: string | null;
      role?: Role;
      isActive?: boolean;
    },
    callerRole: Role,
    callerBrandId: string | null
  ) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError(404, 'User not found');

    if (callerRole === Role.TIER2_BRAND_MANAGER) {
      if (!callerBrandId || user.brandId !== callerBrandId) {
        throw new AppError(403, 'Cannot update users from another group');
      }
      if (user.role !== Role.TIER3_EMPLOYEE) {
        throw new AppError(403, 'Group admins can only update employee accounts');
      }
      if (data.brandId !== undefined) {
        throw new AppError(403, 'Only global admins can change group assignments');
      }
      if (data.role !== undefined) {
        throw new AppError(403, 'Only global admins can change user roles');
      }
    }

    if (callerRole === Role.TIER1_GLOBAL_ADMIN) {
      const { brandId, role, ...profileData } = data;
      const targetRole = role ?? user.role;
      let targetBrandId = brandId !== undefined ? brandId : user.brandId;

      if (targetRole === Role.TIER1_GLOBAL_ADMIN) {
        targetBrandId = null;
      } else if (!targetBrandId) {
        throw new AppError(400, 'Group admins and employees must belong to a group');
      }

      if (targetBrandId) {
        const brand = await prisma.brand.findUnique({
          where: { id: targetBrandId },
          select: { id: true, isActive: true },
        });
        if (!brand) throw new AppError(404, 'Group not found');
        if (!brand.isActive) throw new AppError(409, 'Cannot assign users to an inactive group');
      }

      const groupChanged = targetBrandId !== user.brandId;
      return prisma.$transaction(async (tx) => {
        if (groupChanged) {
          await this.replaceDefaultRoomMembership(tx, id, targetBrandId);
        }
        return tx.user.update({
          where: { id },
          data: { ...profileData, role: targetRole, brandId: targetBrandId },
          select: userSelect,
        });
      });
    }

    const { brandId: _brandId, role: _role, ...profileData } = data;
    return prisma.user.update({ where: { id }, data: profileData, select: userSelect });
  }

  async attendanceProfile(
    targetId: string,
    callerId: string,
    callerRole: Role,
    callerBrandId: string | null,
    days = 30
  ) {
    const safeDays = Math.min(Math.max(days, 1), 90);
    const user = await prisma.user.findUnique({ where: { id: targetId }, select: userSelect });
    if (!user) throw new AppError(404, 'User not found');

    if (callerRole === Role.TIER3_EMPLOYEE && targetId !== callerId) {
      throw new AppError(403, 'You can only view your own profile');
    }
    if (callerRole === Role.TIER2_BRAND_MANAGER && (!callerBrandId || user.brandId !== callerBrandId)) {
      throw new AppError(403, 'Cannot view profiles from another group');
    }

    const now = new Date();
    const today = startOfDay(now);
    const start = addDays(today, -(safeDays - 1));
    const policy = await getPolicyForBrand(user.brandId);

    const [records, leaves] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { userId: targetId, date: { gte: start, lte: today } },
        orderBy: { date: 'desc' },
      }),
      prisma.leaveRequest.findMany({
        where: {
          userId: targetId,
          status: LeaveStatus.APPROVED,
          startDate: { lte: today },
          endDate: { gte: start },
        },
      }),
    ]);

    const recordByDay = new Map(records.map((record) => [startOfDay(record.date).getTime(), record]));
    const daysList = Array.from({ length: safeDays }, (_, index) => {
      const day = addDays(today, -index);
      const key = day.getTime();
      const record = recordByDay.get(key);
      const leave = leaves.find((item) => item.startDate <= day && item.endDate >= day);

      if (record) {
        const workedMinutes =
          record.workedMinutes ??
          (record.checkIn && record.checkOut ? diffMinutes(record.checkIn, record.checkOut) : 0);
        return {
          date: day,
          status: record.status,
          checkIn: record.checkIn,
          checkOut: record.checkOut,
          workedMinutes,
          earlyDeparture: record.earlyDeparture,
          note: record.note,
        };
      }

      const workday = isWorkday(day, policy.workdays);
      const isToday = key === today.getTime();
      const canStillCheckInToday = isToday && minutesSinceMidnight(now) <= policy.workdayEndMin;
      const status = leave
        ? 'ON_LEAVE'
        : !workday
          ? 'OFF'
          : canStillCheckInToday
            ? 'PENDING'
            : 'ABSENT';

      return {
        date: day,
        status,
        checkIn: null,
        checkOut: null,
        workedMinutes: 0,
        earlyDeparture: false,
        note: leave ? `${leave.type.toLowerCase()} leave` : null,
      };
    });

    return {
      user,
      policy,
      days: daysList,
    };
  }

  async setAvatar(
    targetId: string,
    file: { buffer: Buffer; mimetype: string },
    callerId: string,
    callerRole: Role,
    callerBrandId: string | null
  ) {
    const ext = MIME_EXT[file.mimetype];
    if (!ext) throw new AppError(400, 'Unsupported image type. Use JPEG, PNG, WebP or GIF.');

    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) throw new AppError(404, 'User not found');

    // Permission: self, global admin, or a group admin over an employee in their group.
    const isSelf = targetId === callerId;
    if (!isSelf && callerRole !== Role.TIER1_GLOBAL_ADMIN) {
      if (callerRole === Role.TIER2_BRAND_MANAGER) {
        if (!callerBrandId || target.brandId !== callerBrandId || target.role !== Role.TIER3_EMPLOYEE) {
          throw new AppError(403, 'Cannot change this user\'s avatar');
        }
      } else {
        throw new AppError(403, 'You can only change your own avatar');
      }
    }

    const key = `${targetId}-${Date.now()}.${ext}`;
    const url = await uploadObject(key, file.buffer, file.mimetype);
    await removeObjectByUrl(target.avatarUrl); // clean up previous avatar
    return prisma.user.update({ where: { id: targetId }, data: { avatarUrl: url }, select: userSelect });
  }

  async transferBrand(userId: string, targetBrandId: string | null, callerRole: Role) {
    if (callerRole !== Role.TIER1_GLOBAL_ADMIN) {
      throw new AppError(403, 'Only global admins can transfer users');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(404, 'User not found');
    if (user.role !== Role.TIER1_GLOBAL_ADMIN && !targetBrandId) {
      throw new AppError(400, 'Admins and employees must belong to a group');
    }

    if (targetBrandId) {
      const brand = await prisma.brand.findUnique({ where: { id: targetBrandId } });
      if (!brand) throw new AppError(404, 'Target group not found');
      if (!brand.isActive) throw new AppError(409, 'Cannot transfer users to an inactive group');
    }

    return prisma.$transaction(async (tx) => {
      await this.replaceDefaultRoomMembership(tx, userId, targetBrandId);
      const updated = await tx.user.update({
        where: { id: userId },
        data: { brandId: targetBrandId },
        select: userSelect,
      });

      return updated;
    });
  }

  private async replaceDefaultRoomMembership(
    tx: Prisma.TransactionClient,
    userId: string,
    targetBrandId: string | null
  ) {
    await tx.chatRoomMember.deleteMany({ where: { userId } });
    if (!targetBrandId) return;

    const rooms = await tx.chatRoom.findMany({
      where: { brandId: targetBrandId, isDefault: true },
      select: { id: true },
    });
    if (rooms.length) {
      await tx.chatRoomMember.createMany({
        data: rooms.map((room) => ({ chatRoomId: room.id, userId })),
        skipDuplicates: true,
      });
    }
  }
}

export const userService = new UserService();
