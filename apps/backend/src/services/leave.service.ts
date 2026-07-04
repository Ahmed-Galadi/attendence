import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { LeaveStatus, LeaveType, Prisma, Role } from '@prisma/client';

export class LeaveService {
  async create(
    userId: string,
    brandId: string,
    data: { type: LeaveType; startDate: Date; endDate: Date; reason: string }
  ) {
    if (data.endDate < data.startDate) {
      throw new AppError(400, 'End date cannot be before start date');
    }

    // Guard against absurd ranges (real max-consecutive policy lands in Phase 2).
    const days =
      Math.floor((data.endDate.getTime() - data.startDate.getTime()) / 86400000) + 1;
    if (days > 90) {
      throw new AppError(400, 'A single leave request cannot exceed 90 days');
    }

    // Reject overlap with any existing pending or approved leave for this user.
    const overlap = await prisma.leaveRequest.findFirst({
      where: {
        userId,
        status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
        startDate: { lte: data.endDate },
        endDate: { gte: data.startDate },
      },
    });
    if (overlap) {
      throw new AppError(
        409,
        'You already have a pending or approved leave request that overlaps these dates'
      );
    }

    return prisma.leaveRequest.create({
      data: { userId, brandId, ...data },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  async findAll(
    callerRole: Role,
    callerId: string,
    callerBrandId: string | null,
    status?: LeaveStatus
  ) {
    if (callerRole === Role.TIER2_BRAND_MANAGER && !callerBrandId) {
      throw new AppError(403, 'Group admin has no group assigned');
    }

    const where: Prisma.LeaveRequestWhereInput = {};

    if (callerRole === Role.TIER3_EMPLOYEE) {
      where.userId = callerId;
    } else if (callerRole === Role.TIER2_BRAND_MANAGER) {
      where.brandId = callerBrandId!;
    }
    // TIER1 sees all

    if (status) where.status = status;

    return prisma.leaveRequest.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        reviewer: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async review(
    leaveId: string,
    reviewerId: string,
    callerRole: Role,
    callerBrandId: string | null,
    decision: { status: 'APPROVED' | 'REJECTED'; reviewNote?: string }
  ) {
    const leave = await prisma.leaveRequest.findUnique({ where: { id: leaveId } });
    if (!leave) throw new AppError(404, 'Leave request not found');

    // Group admins cannot review their own requests
    if (leave.userId === reviewerId) {
      throw new AppError(403, 'You cannot review your own leave request');
    }

    // Group admin can only review within their group
    if (
      callerRole === Role.TIER2_BRAND_MANAGER &&
      leave.brandId !== callerBrandId
    ) {
      throw new AppError(403, 'Cannot review leave requests from other groups');
    }

    if (leave.status !== LeaveStatus.PENDING) {
      throw new AppError(409, `Leave request is already ${leave.status.toLowerCase()}`);
    }

    // NOTE: Approving leave must NOT deactivate the account — that previously
    // locked employees out of login entirely. "On leave today" is instead
    // derived from approved leave whose date range covers the current day
    // (see analytics.service.ts), so the employee keeps full access.
    return prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: decision.status,
        reviewNote: decision.reviewNote,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, isActive: true } },
        reviewer: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }
}

export const leaveService = new LeaveService();
