import { prisma } from './prisma';
import { LeaveStatus } from '@prisma/client';
import { startOfDay } from './workhours';

/**
 * Which of the given users are on APPROVED leave on `date` (defaults to today).
 * "On leave" is a derived presence status — it never touches `isActive`
 * (which controls login), it's computed from approved leave date ranges.
 */
export async function onLeaveUserIds(userIds: string[], date = new Date()): Promise<Set<string>> {
  if (userIds.length === 0) return new Set();
  const day = startOfDay(date);
  const leaves = await prisma.leaveRequest.findMany({
    where: {
      userId: { in: userIds },
      status: LeaveStatus.APPROVED,
      startDate: { lte: day },
      endDate: { gte: day },
    },
    select: { userId: true },
  });
  return new Set(leaves.map((l) => l.userId));
}
