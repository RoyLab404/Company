export type Role = 'ADMIN' | 'HR' | 'MANAGER' | 'STAFF';

export type TerminationStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'EXECUTED';

export interface TerminationRequest {
  id: string;
  requestCode: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  jobTitle: string;
  departmentId: string;
  departmentName: string;
  requestedBy: string;
  requestedByName: string;
  approvedBy: string | null;
  approvedByName: string | null;
  executedBy: string | null;
  executedByName: string | null;
  reason: string;
  effectiveDate: string;
  status: TerminationStatus;
  reviewNote: string | null;
  createdAt: string;
  executedAt: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageMeta {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface CurrentUser {
  userId: string;
  username: string;
  role: Role;
  employeeId: string;
  departmentId: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  tokenType: string;
  user: CurrentUser;
}

export interface Department {
  id: string;
  code: string;
  name: string;
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  jobTitle: string;
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  baseSalary: number;
  commissionRate: number;
  status: 'ACTIVE' | 'INACTIVE';
  hireDate: string;
}

export interface Attendance {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentId: string;
  workDate: string;
  status: 'PRESENT' | 'LEAVE_REQUESTED' | 'LEAVE_APPROVED' | 'LEAVE_REJECTED' | 'ABSENT';
  workHours: number;
  note: string | null;
  approvedBy: string | null;
}

export interface Payroll {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  periodMonth: string;
  baseSalary: number;
  workingDays: number;
  overtimeHours: number;
  overtimePay: number;
  salesRevenue: number;
  commissionAmount: number;
  bonus: number;
  insuranceDeduction: number;
  taxDeduction: number;
  deduction: number;
  netSalary: number;
  status: 'DRAFT' | 'FINALIZED' | 'PAID';
}

export interface PagedPayrolls {
  content: Payroll[];
  page: PageMeta;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  stockQuantity: number;
  active: boolean;
}

export interface PublicProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  inStock: boolean;
  stockQuantity: number;
}

export type InquiryStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';

export interface ProductInquiry {
  id: string;
  inquiryCode: string;
  customerName: string;
  companyName: string | null;
  email: string;
  phone: string;
  totalEstimate: number;
  itemsSummary: string;
  note: string | null;
  status: InquiryStatus;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  ownerEmployeeId: string;
  ownerEmployeeName: string;
  departmentId: string;
  departmentName: string;
}

export type OrderStatus = 'DRAFT' | 'CONFIRMED' | 'PAID' | 'CANCELLED';

export interface SalesOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  salesEmployeeId: string;
  salesEmployeeName: string;
  departmentId: string;
  departmentName: string;
  totalAmount: number;
  status: OrderStatus;
  orderDate: string;
  paidAt: string | null;
  note: string | null;
  items: OrderItem[];
}

export interface PagedOrders {
  content: SalesOrder[];
  page: PageMeta;
}

export interface SalesTarget {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  periodMonth: string;
  targetAmount: number;
  achievedAmount: number;
  achievementPercent: number;
}

export interface DashboardSummary {
  periodMonth: string;
  totalPaidRevenue: number;
  pipelineConfirmedAmount: number;
  totalTargetAmount: number;
  targetAchievementPercent: number;
  totalOrdersCount: number;
  paidOrdersCount: number;
  activeEmployeeCount: number;
  totalPayrollCost: number;
  revenuePerEmployee: number;
  payrollToRevenuePercent: number;
  monthlyTrend: Array<{
    periodMonth: string;
    revenue: number;
    payrollCost: number;
    targetAmount: number;
  }>;
  departmentPerformance: Array<{
    departmentCode: string;
    departmentName: string;
    revenue: number;
    targetAmount: number;
    employeeCount: number;
  }>;
  topPerformers: Array<{
    employeeCode: string;
    employeeName: string;
    departmentName: string;
    revenue: number;
    targetAmount: number;
    achievementPercent: number;
  }>;
  orderStatusBreakdown: Array<{
    status: OrderStatus;
    count: number;
    amount: number;
  }>;
}

export interface AuditLog {
  id: string;
  actorUserId: string | null;
  actorUsername: string | null;
  actorRole: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  endpoint: string | null;
  httpMethod: string | null;
  outcome: 'ALLOWED' | 'DENIED';
  detail: string | null;
  createdAt: string;
}

export interface PagedAuditLogs {
  content: AuditLog[];
  page: PageMeta;
}
