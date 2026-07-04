'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { ChatRoom } from '../../../components/chat/ChatRoom';
import { DirectMessage } from '../../../components/chat/DirectMessage';
import { chatApi } from '../../../lib/api';
import { ChatRoom as ChatRoomType } from '../../../types';
import { cn } from '../../../lib/utils';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { getApiErrorMessage } from '../../../lib/errors';
import { useAuthStore } from '../../../store/authStore';
import { getDisplayName } from '../../../lib/utils';
import { Skeleton } from '../../../components/ui/LoadingScreen';

const ChatRoomsSkeleton = () => (
  <div className="space-y-1 p-3">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="rounded-lg border border-gray-100 px-3 py-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-5" />
        </div>
        <Skeleton className="mt-2 h-3 w-16" />
      </div>
    ))}
  </div>
);

const ChatPageSkeleton = () => (
  <div className="flex h-[calc(100vh-8rem)] -m-6">
    <div className="w-72 bg-white border-r border-gray-200">
      <div className="border-b border-gray-200 p-4">
        <Skeleton className="h-8 w-28" />
      </div>
      <ChatRoomsSkeleton />
    </div>
    <div className="flex-1 bg-white p-4">
      <div className="space-y-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className={index % 2 === 0 ? 'flex justify-start' : 'flex justify-end'}>
            <Skeleton className={index % 2 === 0 ? 'h-14 w-72 rounded-2xl' : 'h-12 w-56 rounded-2xl'} />
          </div>
        ))}
      </div>
    </div>
  </div>
);

function ChatPageContent() {
  const [rooms, setRooms] = useState<ChatRoomType[]>([]);
  const [activeRoom, setActiveRoom] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const currentUser = useAuthStore((state) => state.user);
  const searchParams = useSearchParams();
  const roomParam = searchParams.get('room');

  const fetchRooms = () => {
    setLoading(true);
    setError('');
    chatApi.rooms()
      .then(({ data }) => {
        const roomsList = Array.isArray(data) ? data : [];
        setRooms(roomsList);
        // Use query param room if provided, otherwise fall back to first room
        setActiveRoom((current) => {
          const target = roomParam ?? current;
          return target && roomsList.some((room) => room.id === target)
            ? target
            : roomsList[0]?.id ?? null;
        });
      })
      .catch((err: unknown) => {
        setRooms([]);
        setError(getApiErrorMessage(err, 'Could not load chat rooms.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchRooms(); }, [roomParam]);

  const handleRoomCreated = (roomId: string) => {
    fetchRooms();
    setActiveRoom(roomId);
  };

  const activeRoomData = rooms.find((r) => r.id === activeRoom);

  return (
    <DashboardShell title="Chat">
      <div className="flex h-[calc(100vh-8rem)] -m-6">
        {/* Sidebar */}
        <div className="w-72 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <DirectMessage onRoomCreated={handleRoomCreated} />
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <ChatRoomsSkeleton />
            ) : error ? (
              <div className="p-3">
                <ErrorMessage message={error} onRetry={fetchRooms} />
              </div>
            ) : rooms.length === 0 ? (
              <div className="text-center py-8 text-sm text-gray-500">No chat rooms available.</div>
            ) : (
              rooms.map((room) => (
                <button
                  key={room.id}
                  onClick={() => setActiveRoom(room.id)}
                  className={cn(
                    'w-full text-left px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors',
                    activeRoom === room.id && 'bg-primary-50 border-l-2 border-l-primary-600'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-900">
                      {room.type === 'DIRECT'
                        ? (() => {
                            const otherUser = room.members?.find((member) => member.userId !== currentUser?.id)?.user;
                            return otherUser
                              ? getDisplayName(otherUser.firstName, otherUser.lastName, otherUser.email)
                              : 'Direct message';
                          })()
                        : room.name}
                    </span>
                    {room._count && room._count.messages > 0 && (
                      <span className="text-xs text-gray-400">{room._count.messages}</span>
                    )}
                  </div>
                  <span className="text-xs text-gray-500">{room.type}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Main chat area */}
        {activeRoom && activeRoomData ? (
          <ChatRoom roomId={activeRoom} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Select a chat room to start messaging
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<DashboardShell title="Chat"><ChatPageSkeleton /></DashboardShell>}>
      <ChatPageContent />
    </Suspense>
  );
}
