import axiosClient from './axiosClient';
import type { ApiResponse, CurrentUser, LoginResponse } from '../types';

export const authApi = {
  async login(username: string, password: string): Promise<LoginResponse> {
    const res = await axiosClient.post<ApiResponse<LoginResponse>>('/auth/login', { username, password });
    return res.data.data;
  },

  async logout(refreshToken: string | null): Promise<void> {
    await axiosClient.post('/auth/logout', { refreshToken });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await axiosClient.post('/auth/change-password', { currentPassword, newPassword });
  },

  async me(): Promise<CurrentUser> {
    const res = await axiosClient.get<ApiResponse<CurrentUser>>('/auth/me');
    return res.data.data;
  },
};
