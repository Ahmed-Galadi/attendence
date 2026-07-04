import { Server, Socket } from 'socket.io';
import { chatService } from '../../services/chat.service';
import { Role } from '@prisma/client';
import { logger } from '../../lib/logger';
import { getDisplayName } from '../../lib/utils';

export const registerChatHandlers = (io: Server, socket: Socket) => {
  const user = socket.data.user;

  // Client joins a specific chat room channel
  socket.on('chat:join', async (
    roomId: string,
    acknowledge?: (result: { ok: boolean; message?: string }) => void
  ) => {
    try {
      await chatService.ensureRoomMembership(roomId, user.sub);
      await socket.join(`room:${roomId}`);
      acknowledge?.({ ok: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not join room';
      acknowledge?.({ ok: false, message });
    }
  });

  socket.on('chat:leave', (roomId: string) => {
    socket.leave(`room:${roomId}`);
  });

  // Client sends a message
  socket.on('chat:message', async (
    data: { roomId: string; content: string },
    acknowledge?: (result: { ok: boolean; message?: string }) => void
  ) => {
    try {
      const content = typeof data.content === 'string' ? data.content.trim() : '';
      if (!content || content.length > 2000) {
        throw new Error('Message must be between 1 and 2000 characters');
      }

      const message = await chatService.sendMessage(
        data.roomId, user.sub, content, user.role as Role
      );
      // Broadcast to all room members
      io.to(`room:${data.roomId}`).emit('chat:message', message);
      acknowledge?.({ ok: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send message';
      socket.emit('chat:error', { message });
      acknowledge?.({ ok: false, message });
      logger.error('Socket chat:message error', { error: message });
    }
  });

  // Typing indicators
  socket.on('chat:typing', (roomId: string) => {
    if (!socket.rooms.has(`room:${roomId}`)) return;
    const displayName = getDisplayName(user.firstName, user.lastName, user.email);
    socket.to(`room:${roomId}`).emit('chat:typing', {
      userId: user.sub,
      name: displayName,
      roomId,
    });
  });

  socket.on('chat:stop_typing', (roomId: string) => {
    if (!socket.rooms.has(`room:${roomId}`)) return;
    socket.to(`room:${roomId}`).emit('chat:stop_typing', { userId: user.sub, roomId });
  });

  // Mark messages as read
  socket.on('chat:mark_read', async (
    data: { roomId: string; messageIds: string[] },
    acknowledge?: (result: { ok: boolean }) => void
  ) => {
    try {
      const { roomId, messageIds } = data;
      if (!roomId || !messageIds?.length) {
        acknowledge?.({ ok: false });
        return;
      }

      await chatService.markMessagesAsRead(roomId, user.sub, messageIds);

      // Notify the room that these messages were read by this user
      io.to(`room:${roomId}`).emit('chat:messages_read', {
        userId: user.sub,
        roomId,
        messageIds,
      });

      acknowledge?.({ ok: true });
    } catch (err: unknown) {
      logger.error('Socket chat:mark_read error', { error: err instanceof Error ? err.message : 'Unknown' });
      acknowledge?.({ ok: false });
    }
  });
};
