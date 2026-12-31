import axiosClient from './axiosClient';
import type {
  ApiResponse,
  Customer,
  InquiryStatus,
  OrderStatus,
  PagedOrders,
  Product,
  ProductInquiry,
  SalesOrder,
  SalesTarget,
} from '../types';

export const salesApi = {
  async listProducts(): Promise<Product[]> {
    const res = await axiosClient.get<ApiResponse<Product[]>>('/sales/products');
    return res.data.data;
  },

  async createProduct(payload: {
    sku: string;
    name: string;
    category: string;
    unitPrice: number;
    stockQuantity: number;
  }): Promise<Product> {
    const res = await axiosClient.post<ApiResponse<Product>>('/sales/products', payload);
    return res.data.data;
  },

  async updateProduct(
    id: string,
    payload: { name?: string; category?: string; unitPrice?: number; stockQuantity?: number; active?: boolean }
  ): Promise<Product> {
    const res = await axiosClient.patch<ApiResponse<Product>>(`/sales/products/${id}`, payload);
    return res.data.data;
  },

  async listCustomers(): Promise<Customer[]> {
    const res = await axiosClient.get<ApiResponse<Customer[]>>('/sales/customers');
    return res.data.data;
  },

  async createCustomer(payload: {
    name: string;
    email?: string;
    phone?: string;
    companyName?: string;
  }): Promise<Customer> {
    const res = await axiosClient.post<ApiResponse<Customer>>('/sales/customers', payload);
    return res.data.data;
  },

  async listOrders(params?: { status?: OrderStatus; periodMonth?: string }): Promise<SalesOrder[]> {
    const res = await axiosClient.get<ApiResponse<SalesOrder[]>>('/sales/orders', { params });
    return res.data.data;
  },

  async searchOrders(params: {
    q?: string;
    status?: OrderStatus;
    periodMonth?: string;
    page?: number;
    size?: number;
  }): Promise<PagedOrders> {
    const res = await axiosClient.get<ApiResponse<PagedOrders>>('/sales/orders/search', { params });
    return res.data.data;
  },

  async exportOrdersExcel(params?: { status?: OrderStatus; periodMonth?: string }): Promise<void> {
    const res = await axiosClient.get('/sales/orders/export', {
      params,
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sales-orders.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  },

  async createOrder(payload: {
    customerId: string;
    totalAmount?: number;
    orderDate?: string;
    note?: string;
    items?: Array<{ productId: string; quantity: number }>;
  }): Promise<SalesOrder> {
    const res = await axiosClient.post<ApiResponse<SalesOrder>>('/sales/orders', payload);
    return res.data.data;
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<SalesOrder> {
    const res = await axiosClient.patch<ApiResponse<SalesOrder>>(`/sales/orders/${id}/status`, { status });
    return res.data.data;
  },

  async listTargets(periodMonth?: string): Promise<SalesTarget[]> {
    const res = await axiosClient.get<ApiResponse<SalesTarget[]>>('/sales/targets', {
      params: periodMonth ? { periodMonth } : undefined,
    });
    return res.data.data;
  },

  async upsertTarget(payload: {
    employeeId: string;
    periodMonth: string;
    targetAmount: number;
  }): Promise<SalesTarget> {
    const res = await axiosClient.put<ApiResponse<SalesTarget>>('/sales/targets', payload);
    return res.data.data;
  },

  async listInquiries(): Promise<ProductInquiry[]> {
    const res = await axiosClient.get<ApiResponse<ProductInquiry[]>>('/sales/inquiries');
    return res.data.data;
  },

  async updateInquiryStatus(id: string, status: InquiryStatus): Promise<ProductInquiry> {
    const res = await axiosClient.patch<ApiResponse<ProductInquiry>>(`/sales/inquiries/${id}/status`, { status });
    return res.data.data;
  },
};
