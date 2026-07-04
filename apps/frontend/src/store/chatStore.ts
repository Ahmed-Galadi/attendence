import { create } from 'zustand';
import { ChatRoom, Message } from '../types';

export interface TypingUser {
  userId: string;
  name: string;
}

interface ChatState {
  rooms: ChatRoom[];
  activeRoomId: string | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, TypingUser[]>;
  setRooms: (rooms: ChatRoom[]) => void;
  setActiveRoom: (roomId: string) => void;
  addMessage: (roomId: string, message: Message) => void;
  setMessages: (roomId: string, messages: Message[]) => void;
  setTyping: (roomId: string, userId: string, name: string, isTyping: boolean) => void;
  updateMessageStatus: (roomId: string, messageIds: string[], status: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  rooms: [],
  activeRoomId: null,
  messages: {},
  typingUsers: {},

  setRooms: (rooms) => set({ rooms }),

  setActiveRoom: (activeRoomId) => set({ activeRoomId }),

  addMessage: (roomId, message) =>
    set((state) => {
      const current = state.messages[roomId] ?? [];
      if (current.some((item) => item.id === message.id)) return state;
      return {
        messages: {
          ...state.messages,
          [roomId]: [...current, message],
        },
      };
    }),

  setMessages: (roomId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [roomId]: messages },
    })),

  setTyping: (roomId, userId, name, isTyping) =>
    set((state) => {
      const current = state.typingUsers[roomId] ?? [];
      return {
        typingUsers: {
          ...state.typingUsers,
          [roomId]: isTyping
            ? current.some((t) => t.userId === userId)
              ? current
              : [...current, { userId, name }]
            : current.filter((t) => t.userId !== userId),
        },
      };
    }),

  updateMessageStatus: (roomId, messageIds, status) =>
    set((state) => {
      const current = state.messages[roomId] ?? [];
      return {
        messages: {
          ...state.messages,
          [roomId]: current.map((msg) =>
            messageIds.includes(msg.id)
              ? { ...msg, status: status as Message['status'] }
              : msg
          ),
        },
      };
    }),
}));
