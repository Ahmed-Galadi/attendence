'use client';
import { useState } from 'react';
import { chatApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ErrorMessage } from '../ui/ErrorMessage';
import { getApiErrorMessage } from '../../lib/errors';
import { User } from '../../types';
import { getDisplayName } from '../../lib/utils';
import { Skeleton } from '../ui/LoadingScreen';

interface DirectMessageProps {
  onRoomCreated: (roomId: string) => void;
}

export const DirectMessage = ({ onRoomCreated }: DirectMessageProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [creatingUserId, setCreatingUserId] = useState<string | null>(null);
  const currentUser = useAuthStore((s) => s.user);

  const openModal = async () => {
    setIsOpen(true);
    setLoading(true);
    setError('');
    try {
      const { data } = await chatApi.users();
      setUsers(Array.isArray(data) ? data.filter((u: User) => u.id !== currentUser?.id) : []);
    } catch (err: unknown) {
      setUsers([]);
      setError(getApiErrorMessage(err, 'Could not load users for direct messaging.'));
    } finally { setLoading(false); }
  };

  const startDM = async (targetUserId: string) => {
    setCreatingUserId(targetUserId);
    setError('');
    try {
      const { data } = await chatApi.createDM(targetUserId);
      onRoomCreated(data.id);
      setIsOpen(false);
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, 'Could not create the direct message.'));
    } finally {
      setCreatingUserId(null);
    }
  };

  return (
    <>
      <Button variant="secondary" size="sm" onClick={openModal}>
        + New DM
      </Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Start a Direct Message">
        {error && <div className="mb-3"><ErrorMessage message={error} onRetry={openModal} /></div>}
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 rounded-lg px-3 py-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
              </div>
            ))}
          </div>
        ) : !error && users.length === 0 ? (
          <p className="text-sm text-gray-500">No other users available.</p>
        ) : (
          <div className="max-h-60 overflow-y-auto space-y-1">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => startDM(u.id)}
                disabled={creatingUserId !== null}
                className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-100 transition-colors"
              >
                <span className="font-medium">{getDisplayName(u.firstName, u.lastName, u.email)}</span>
                <span className="text-gray-500 ml-2">{u.email}</span>
                {creatingUserId === u.id && <span className="text-gray-400 ml-2">Creating...</span>}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
};
