'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';

export const useAuth = () => {
  const { user, accessToken, isLoading, setAuth, clearAuth, setLoading } = useAuthStore();
  const router = useRouter();

  // Bootstrap: restore session on page load
  useEffect(() => {
    if (!isLoading) return;

    const token = localStorage.getItem('access_token');
    if (!token) { setLoading(false); return; }

    authApi.me()
      .then(({ data }) => setAuth(data.user, token))
      .catch(() => { clearAuth(); })
      .finally(() => setLoading(false));
  }, [clearAuth, isLoading, setAuth, setLoading]);

  // Connect socket when authenticated
  useEffect(() => {
    if (accessToken) {
      connectSocket(accessToken);
    } else {
      disconnectSocket();
    }
  }, [accessToken]);

  const login = async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    setAuth(data.user, data.accessToken);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Local logout must still succeed when the API is unavailable.
    } finally {
      clearAuth();
      router.push('/login');
    }
  };

  return { user, isLoading, login, logout };
};
