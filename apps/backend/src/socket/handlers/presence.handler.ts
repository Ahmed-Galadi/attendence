import { Server, Socket } from 'socket.io';

// Online users, in-memory (fine for MVP). userId -> { open socket count, brandId }.
const online = new Map<string, { count: number; brandId: string | null }>();

const ADMIN_ROOM = 'role:admins';

type PresenceUser = { sub: string; role: string; brandId: string | null };

/** User IDs a viewer may see online: admins see everyone, others see their own group. */
function visibleIds(viewer: PresenceUser): string[] {
  if (viewer.role === 'TIER1_GLOBAL_ADMIN') return Array.from(online.keys());
  return Array.from(online.entries())
    .filter(([, v]) => v.brandId === viewer.brandId)
    .map(([id]) => id);
}

/** Rooms that should hear about `user` going on/offline: their group + all admins. */
function targetsFor(user: PresenceUser): string[] {
  const rooms = [ADMIN_ROOM];
  if (user.brandId) rooms.push(`brand:${user.brandId}`);
  return rooms;
}

export const registerPresenceHandlers = (io: Server, socket: Socket) => {
  const user = socket.data.user as PresenceUser;

  // Admins get a dedicated room so they receive presence for every group.
  if (user.role === 'TIER1_GLOBAL_ADMIN') socket.join(ADMIN_ROOM);

  // Mark online (count tabs/connections).
  const entry = online.get(user.sub) ?? { count: 0, brandId: user.brandId };
  const wasOffline = entry.count === 0;
  entry.count += 1;
  online.set(user.sub, entry);

  // Broadcast to everyone allowed to see this user (first connection only).
  if (wasOffline) {
    for (const room of targetsFor(user)) {
      io.to(room).emit('presence:online', { userId: user.sub });
    }
  }

  // Send the current online list this viewer is allowed to see.
  socket.emit('presence:list', { online: visibleIds(user) });

  socket.on('disconnect', () => {
    const cur = online.get(user.sub);
    if (!cur) return;
    cur.count -= 1;
    if (cur.count <= 0) {
      online.delete(user.sub);
      for (const room of targetsFor(user)) {
        io.to(room).emit('presence:offline', { userId: user.sub });
      }
    } else {
      online.set(user.sub, cur);
    }
  });
};
