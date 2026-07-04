import { create } from 'zustand';

interface PresenceState {
  online: Set<string>;
  setList: (ids: string[]) => void;
  add: (id: string) => void;
  remove: (id: string) => void;
  reset: () => void;
}

/** Live online (socket-connected) users. Fed by presence:* socket events. */
export const usePresenceStore = create<PresenceState>((set) => ({
  online: new Set<string>(),
  setList: (ids) => set({ online: new Set(ids) }),
  add: (id) => set((s) => new Set(s.online).has(id) ? s : { online: new Set(s.online).add(id) }),
  remove: (id) =>
    set((s) => {
      const next = new Set(s.online);
      next.delete(id);
      return { online: next };
    }),
  reset: () => set({ online: new Set<string>() }),
}));
