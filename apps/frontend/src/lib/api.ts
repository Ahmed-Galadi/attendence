import axios, { AxiosError } from 'axios';
import { useAuthStore } from '../store/authStore';
import { connectSocket } from './socket';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api',
  withCredentials: true, // sends cookies (refresh token)
});

let isRefreshing = false;
let failedQueue: { resolve: (v: string) => void; reject: (e: unknown) => void }[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
};

// Attach access token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    const requestUrl = original?.url ?? '';
    const isAuthRequest = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/refresh');

    if (error.response?.status !== 401 || original?._retry || isAuthRequest) {
      return Promise.reject(error);
    }
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        original!.headers!.Authorization = `Bearer ${token}`;
        return api(original!);
      });
    }
    original!._retry = true;
    isRefreshing = true;
    try {
      const { data } = await api.post<{ accessToken: string }>('/auth/refresh');
      useAuthStore.getState().setAccessToken(data.accessToken);
      connectSocket(data.accessToken);
      processQueue(null, data.accessToken);
      original!.headers!.Authorization = `Bearer ${data.accessToken}`;
      return api(original!);
    } catch (err) {
      processQueue(err, null);
      useAuthStore.getState().clearAuth();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;

// ── Typed API helpers ──────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ accessToken: string; user: import('../types').User }>('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<{ user: import('../types').User }>('/auth/me'),
  updateProfile: (data: { firstName?: string; lastName?: string; jobTitle?: string | null }) =>
    api.patch<{ user: import('../types').User }>('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),
};

export const usersApi = {
  list: (brandId?: string) => api.get('/users', { params: { ...(brandId ? { brandId } : {}) } }),
  getById: (id: string) => api.get(`/users/${id}`),
  profile: (id: string, days = 30) =>
    api.get<import('../types').UserAttendanceProfile>(`/users/${id}/profile`, { params: { days } }),
  create: (data: unknown) => api.post('/users', data),
  update: (id: string, data: Partial<import('../types').User>) => api.patch<import('../types').User>(`/users/${id}`, data),
  transfer: (id: string, targetBrandId: string) =>
    api.post(`/users/${id}/transfer`, { targetBrandId }),
  uploadAvatar: (id: string, file: File) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return api.post<import('../types').User>(`/users/${id}/avatar`, fd);
  },
};

export const brandsApi = {
  list: () => api.get('/brands'),
  getById: (id: string) => api.get(`/brands/${id}`),
  create: (data: unknown) => api.post('/brands', data),
  update: (id: string, data: unknown) => api.patch(`/brands/${id}`, data),
};

export const attendanceApi = {
  today: () => api.get('/attendance/today'),
  history: (params?: Record<string, unknown>) =>
    api.get('/attendance', { params }),
  checkIn: (note?: string) => api.post('/attendance/check-in', { note }),
  checkOut: (note?: string) => api.post('/attendance/check-out', { note }),
  checkInUser: (userId: string, note?: string) =>
    api.post(`/attendance/users/${userId}/check-in`, { note }),
  markUserAbsent: (userId: string, note?: string) =>
    api.post(`/attendance/users/${userId}/absent`, { note }),
};

export const workPolicyApi = {
  get: (brandId?: string | null) =>
    api.get<import('../types').WorkPolicy>('/work-policies', { params: { ...(brandId ? { brandId } : {}) } }),
  update: (brandId: string | null, data: Partial<import('../types').WorkPolicy>) =>
    api.patch<import('../types').WorkPolicy>('/work-policies', data, { params: { ...(brandId ? { brandId } : {}) } }),
};

export const leaveApi = {
  list: (status?: string) => api.get('/leave', { params: { status } }),
  create: (data: unknown) => api.post('/leave', data),
  review: (id: string, data: unknown) => api.patch(`/leave/${id}/review`, data),
};

export const analyticsApi = {
  me: () => api.get<import('../types').EmployeeSummary>('/analytics/me'),
  dashboard: () => api.get<import('../types').AdminDashboard>('/analytics/dashboard'),
  groupStats: (brandId: string) =>
    api.get<import('../types').GroupAttendanceStats>(`/analytics/groups/${brandId}`),
};

export const chatApi = {
  rooms: () => api.get('/chat/rooms'),
  users: () => api.get<import('../types').User[]>('/chat/users'),
  messages: (roomId: string, page = 1) =>
    api.get(`/chat/rooms/${roomId}/messages`, { params: { page } }),
  send: (roomId: string, content: string) =>
    api.post(`/chat/rooms/${roomId}/messages`, { content }),
  createDM: (targetUserId: string) => api.post('/chat/dm', { targetUserId }),
};
