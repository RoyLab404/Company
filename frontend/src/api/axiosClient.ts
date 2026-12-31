import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, LoginResponse } from '../types';

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const url = original?.url ?? '';

    if (
      error.response?.status === 401 &&
      !original?._retry &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/refresh')
    ) {
      const storedRefresh = localStorage.getItem('refresh_token');
      if (storedRefresh) {
        original._retry = true;
        if (!refreshPromise) {
          refreshPromise = axios
            .post<ApiResponse<LoginResponse>>('/api/auth/refresh', { refreshToken: storedRefresh })
            .then((res) => {
              const data = res.data.data;
              localStorage.setItem('access_token', data.token);
              localStorage.setItem('refresh_token', data.refreshToken);
              return data.token;
            })
            .catch(() => {
              localStorage.removeItem('access_token');
              localStorage.removeItem('refresh_token');
              return null;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newToken = await refreshPromise;
        if (newToken) {
          original.headers.Authorization = `Bearer ${newToken}`;
          return axiosClient(original);
        }
      }

      if (!window.location.pathname.startsWith('/login')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
