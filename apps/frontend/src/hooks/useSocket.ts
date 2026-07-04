'use client';
import { useEffect } from 'react';
import { getSocket } from '../lib/socket';
import { useChatStore } from '../store/chatStore';
import { usePresenceStore } from '../store/presenceStore';
import { Message } from '../types';

export const useSocket = () => {
  const { addMessage, setTyping, updateMessageStatus } = useChatStore();

  useEffect(() => {
    const socket = getSocket();
    const presence = usePresenceStore.getState();

    const handlePresenceList = ({ online }: { online: string[] }) => presence.setList(online);
    const handlePresenceOnline = ({ userId }: { userId: string }) => usePresenceStore.getState().add(userId);
    const handlePresenceOffline = ({ userId }: { userId: string }) => usePresenceStore.getState().remove(userId);

    const handleMessage = (message: Message) => {
      addMessage(message.chatRoomId, message);
    };

    const handleTyping = ({ userId, name, roomId }: { userId: string; name: string; roomId: string }) => {
      setTyping(roomId, userId, name, true);
    };

    const handleStopTyping = ({ userId, roomId }: { userId: string; roomId: string }) => {
      setTyping(roomId, userId, '', false);
    };

    const handleMessagesRead = ({ roomId, messageIds, userId: _userId }: { roomId: string; messageIds: string[]; userId: string }) => {
      // We don't update status for own messages (we track that on send)
      // But we track it so the UI can show who's read what — for now just mark them
      updateMessageStatus(roomId, messageIds, 'READ');
    };

    socket.on('chat:message', handleMessage);
    socket.on('chat:typing', handleTyping);
    socket.on('chat:stop_typing', handleStopTyping);
    socket.on('chat:messages_read', handleMessagesRead);
    socket.on('presence:list', handlePresenceList);
    socket.on('presence:online', handlePresenceOnline);
    socket.on('presence:offline', handlePresenceOffline);

    return () => {
      socket.off('chat:message', handleMessage);
      socket.off('chat:typing', handleTyping);
      socket.off('chat:stop_typing', handleStopTyping);
      socket.off('chat:messages_read', handleMessagesRead);
      socket.off('presence:list', handlePresenceList);
      socket.off('presence:online', handlePresenceOnline);
      socket.off('presence:offline', handlePresenceOffline);
    };
  }, [addMessage, setTyping, updateMessageStatus]);
};
