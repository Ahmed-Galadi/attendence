'use client';
import { useState, useEffect, useRef } from 'react';
import { chatApi } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { Message } from '../../types';
import { MessageBubble } from './MessageBubble';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { getApiErrorMessage } from '../../lib/errors';
import { Skeleton } from '../ui/LoadingScreen';

const messageSkeletonClass = (index: number) =>
  index % 3 === 0 ? 'h-16 w-72 rounded-2xl' : index % 3 === 1 ? 'h-12 w-56 rounded-2xl' : 'h-14 w-64 rounded-2xl';

export const ChatRoom = ({ roomId }: { roomId: string }) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { messages, setMessages, typingUsers } = useChatStore();
  const currentUser = useAuthStore((s) => s.user);
  const roomMessages = messages[roomId] ?? [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Ref to avoid stale closure in the socket join effect
  const roomMessagesRef = useRef(roomMessages);
  roomMessagesRef.current = roomMessages;

  useEffect(() => {
    setLoadingMessages(true);
    setError('');
    chatApi.messages(roomId)
      .then(({ data }) => {
        const msgs = data.messages ?? data ?? [];
        setMessages(roomId, Array.isArray(msgs) ? msgs : []);
      })
      .catch((err: unknown) => {
        setMessages(roomId, []);
        setError(getApiErrorMessage(err, 'Could not load messages for this room.'));
      })
      .finally(() => setLoadingMessages(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, retryKey]);

  useEffect(() => {
    scrollToBottom();
  }, [roomMessages]);

  // Mark messages as read after they load
  useEffect(() => {
    if (!currentUser?.id || roomMessages.length === 0) return;
    const socket = getSocket();
    if (!socket.connected) return;

    const unreadOthersMessagesIds = roomMessages
      .filter((msg) => msg.senderId !== currentUser?.id && msg.status !== 'READ')
      .map((msg) => msg.id);

    if (unreadOthersMessagesIds.length > 0) {
      socket.emit('chat:mark_read', { roomId, messageIds: unreadOthersMessagesIds });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, roomMessages.length, currentUser?.id]);

  // Join socket room
  useEffect(() => {
    const socket = getSocket();
    const joinRoom = () => {
      socket.emit(
        'chat:join',
        roomId,
        (result: { ok: boolean; message?: string }) => {
          if (!result.ok) setError(result.message ?? 'Could not join this chat room.');
        }
      );
    };

    const socketConnected = socket.connected;

    if (socketConnected) joinRoom();
    socket.on('connect', joinRoom);

    return () => {
      socket.off('connect', joinRoom);
      if (socket.connected) {
        socket.emit('chat:leave', roomId);
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    setError('');
    const content = input.trim();
    const socket = getSocket();
    if (!socket.connected) {
      setError('Chat is disconnected. Wait for the connection to recover and try again.');
      setSending(false);
      return;
    }

    socket.timeout(5000).emit(
      'chat:message',
      { roomId, content },
      (timeoutError: Error | null, result?: { ok: boolean; message?: string }) => {
        if (timeoutError || !result?.ok) {
          setError(result?.message ?? 'Could not send the message. Your text has been kept so you can try again.');
        } else {
          setInput('');
        }
        setSending(false);
      }
    );
  };

  const handleTyping = () => {
    const socket = getSocket();
    if (socket.connected) {
      socket.emit('chat:typing', roomId);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('chat:stop_typing', roomId);
      }, 2000);
    }
  };

  const typingList = typingUsers[roomId] ?? [];

  const currentUserId = currentUser?.id;

  if (loadingMessages) {
    return (
      <div className="flex-1 flex flex-col bg-white">
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className={index % 2 === 0 ? 'flex justify-start' : 'flex justify-end'}>
              <div className="max-w-[70%] space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className={messageSkeletonClass(index)} />
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-200 bg-white p-4">
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {error && (
        <div className="p-4 pb-0">
          <ErrorMessage message={error} onRetry={() => setRetryKey((key) => key + 1)} />
        </div>
      )}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {roomMessages.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No messages yet. Start the conversation!</div>
        ) : (
          roomMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUser?.id}
            />
          ))
        )}
        {typingList.length > 0 && (
          <p className="text-xs text-gray-400 italic">
            {typingList.map((t) => t.name).join(', ')}{' '}
            {typingList.length === 1 ? 'is' : 'are'} typing...
          </p>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSend} className="border-t border-gray-200 p-4 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleTyping}
            placeholder="Type a message..."
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
            disabled={sending}
          />
          <Button type="submit" loading={sending} disabled={!input.trim()}>
            Send
          </Button>
        </div>
      </form>
    </div>
  );
};
