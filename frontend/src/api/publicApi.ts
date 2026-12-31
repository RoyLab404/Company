import axios from 'axios';
import type { ApiResponse, PublicProduct } from '../types';

const publicClient = axios.create({
  baseURL: '/api/public',
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface PublicInquiryResult {
  id: string;
  inquiryCode: string;
  totalEstimate: number;
  itemsSummary: string;
}

export const publicApi = {
  async listProducts(): Promise<PublicProduct[]> {
    const res = await publicClient.get<ApiResponse<PublicProduct[]>>('/products');
    return res.data.data;
  },

  async submitInquiry(payload: {
    customerName: string;
    companyName?: string;
    email: string;
    phone: string;
    note?: string;
    items: Array<{ productId: string; quantity: number }>;
  }): Promise<PublicInquiryResult> {
    const res = await publicClient.post<ApiResponse<PublicInquiryResult>>('/inquiries', payload);
    return res.data.data;
  },
};
