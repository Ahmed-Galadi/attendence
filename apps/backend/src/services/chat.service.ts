import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { Role, ChatRoomType } from '@prisma/client';

export class ChatService {
  async getRoomsForUser(userId: string) {
    return prisma.chatRoom.findMany({
      where: { members: { some: { userId } } },
      include: {
        _count: { select: { messages: true } },
        members: {
          select: {
            userId: true,
            lastReadAt: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
  }

  async getDirectMessageCandidates(userId: string) {
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { brandId: true, role: true },
    });
    if (!currentUser) throw new AppError(404, 'User not found');
    if (currentUser.role === Role.TIER3_EMPLOYEE && !currentUser.brandId) return [];

    return prisma.user.findMany({
      where: {
        id: { not: userId },
        ...(currentUser.role === Role.TIER3_EMPLOYEE ? { brandId: currentUser.brandId } : {}),
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        jobTitle: true,
        avatarUrl: true,
        brandId: true,
        brand: { select: { id: true, name: true } },
        isActive: true,
        createdAt: true,
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });
  }

  async ensureRoomMembership(roomId: string, userId: string) {
    const membership = await prisma.chatRoomMember.findUnique({
      where: { chatRoomId_userId: { chatRoomId: roomId, userId } },
      select: { id: true },
    });
    if (!membership) throw new AppError(403, 'You are not a member of this room');
  }

  async getMessages(roomId: string, userId: string, page = 1, limit = 50) {
    await this.ensureRoomMembership(roomId, userId);

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { chatRoomId: roomId, deletedAt: null } }),
      prisma.message.findMany({
        where: { chatRoomId: roomId, deletedAt: null },
        include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      messages: messages.reverse(),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async sendMessage(roomId: string, senderId: string, content: string, callerRole: Role) {
    const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
    if (!room) throw new AppError(404, 'Room not found');

    await this.ensureRoomMembership(roomId, senderId);

    // Announcements room: only Tier 2+ can post
    if (
      room.type === ChatRoomType.ANNOUNCEMENT &&
      callerRole === Role.TIER3_EMPLOYEE
    ) {
      throw new AppError(403, 'Only managers can post in Announcements');
    }

    return prisma.message.create({
      data: { content, chatRoomId: roomId, senderId },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
  }

  async markMessagesAsRead(roomId: string, userId: string, messageIds: string[]) {
    // Only mark messages that were sent by OTHER users as read
    await prisma.message.updateMany({
      where: {
        id: { in: messageIds },
        chatRoomId: roomId,
        senderId: { not: userId },
        status: { not: 'READ' },
      },
      data: { status: 'READ' },
    });

    // Update the user's lastReadAt in this room
    await prisma.chatRoomMember.updateMany({
      where: { chatRoomId: roomId, userId },
      data: { lastReadAt: new Date() },
    });
  }

  async markAllAsRead(roomId: string, userId: string) {
    await prisma.message.updateMany({
      where: {
        chatRoomId: roomId,
        senderId: { not: userId },
        status: { not: 'READ' },
      },
      data: { status: 'READ' },
    });

    await prisma.chatRoomMember.updateMany({
      where: { chatRoomId: roomId, userId },
      data: { lastReadAt: new Date() },
    });
  }

  async createDirectRoom(user1Id: string, user2Id: string, callerRole: Role) {
    if (user1Id === user2Id) throw new AppError(400, 'Cannot create a direct message with yourself');

    const [u1, u2] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user1Id },
        select: { brandId: true, isActive: true },
      }),
      prisma.user.findUnique({
        where: { id: user2Id },
        select: { brandId: true, isActive: true },
      }),
    ]);
    if (!u1 || !u2) throw new AppError(404, 'User not found');
    if (!u1.isActive || !u2.isActive) throw new AppError(409, 'Cannot message an inactive user');

    if (callerRole === Role.TIER3_EMPLOYEE) {
      if (!u1.brandId) throw new AppError(403, 'You must belong to a group to start direct messages');
      if (u1.brandId !== u2.brandId) {
        throw new AppError(403, 'Employees can only DM members of their own group');
      }
    }

    // Find or create DM room
    const existing = await prisma.chatRoom.findFirst({
      where: {
        type: ChatRoomType.DIRECT,
        members: { every: { userId: { in: [user1Id, user2Id] } } },
        AND: [
          { members: { some: { userId: user1Id } } },
          { members: { some: { userId: user2Id } } },
        ],
      },
    });

    if (existing) return existing;

    const participantIds = [user1Id, user2Id].sort();
    const roomId = `dm-${participantIds.join('-')}`;

    return prisma.$transaction(async (tx) => {
      const room = await tx.chatRoom.upsert({
        where: { id: roomId },
        update: {},
        create: {
          id: roomId,
          name: 'Direct message',
          type: ChatRoomType.DIRECT,
        },
      });
      await tx.chatRoomMember.createMany({
        data: participantIds.map((participantId) => ({
          chatRoomId: room.id,
          userId: participantId,
        })),
        skipDuplicates: true,
      });
      return room;
    });
  }
}

export const chatService = new ChatService();
