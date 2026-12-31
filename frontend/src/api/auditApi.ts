import axiosClient from './axiosClient';
import type { ApiResponse, PagedAuditLogs } from '../types';

export const auditApi = {
  async list(params?: { outcome?: string; page?: number; size?: number }): Promise<PagedAuditLogs> {
    const res = await axiosClient.get<ApiResponse<PagedAuditLogs>>('/audit-logs', { params });
    return res.data.data;
  },
};
