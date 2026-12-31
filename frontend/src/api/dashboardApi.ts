import axiosClient from './axiosClient';
import type { ApiResponse, DashboardSummary } from '../types';

const summaryCache = new Map<string, DashboardSummary>();

const cacheKey = (userId?: string, periodMonth?: string) => `${userId ?? 'anon'}:${periodMonth ?? 'ALL'}`;

export const dashboardApi = {
  getCachedSummary(userId?: string, periodMonth?: string): DashboardSummary | null {
    return summaryCache.get(cacheKey(userId, periodMonth)) ?? null;
  },

  async getSummary(periodMonth?: string, userId?: string): Promise<DashboardSummary> {
    const res = await axiosClient.get<ApiResponse<DashboardSummary>>('/dashboard/summary', {
      params: periodMonth ? { periodMonth } : undefined,
    });
    summaryCache.set(cacheKey(userId, periodMonth), res.data.data);
    return res.data.data;
  },
};
