import axiosClient from './axiosClient';
import type {
  ApiResponse,
  Attendance,
  Department,
  Employee,
  PagedPayrolls,
  Payroll,
  Role,
  TerminationRequest,
} from '../types';

export const hrApi = {
  async listDepartments(): Promise<Department[]> {
    const res = await axiosClient.get<ApiResponse<Department[]>>('/hr/departments');
    return res.data.data;
  },

  async createDepartment(payload: { code: string; name: string }): Promise<Department> {
    const res = await axiosClient.post<ApiResponse<Department>>('/hr/departments', payload);
    return res.data.data;
  },

  async listEmployees(): Promise<Employee[]> {
    const res = await axiosClient.get<ApiResponse<Employee[]>>('/hr/employees');
    return res.data.data;
  },

  async createEmployee(payload: {
    employeeCode: string;
    fullName: string;
    email: string;
    jobTitle: string;
    departmentId: string;
    baseSalary: number;
    commissionRate: number;
    hireDate?: string;
    username?: string;
    password?: string;
    role?: Role;
  }): Promise<Employee> {
    const res = await axiosClient.post<ApiResponse<Employee>>('/hr/employees', payload);
    return res.data.data;
  },

  async updateEmployee(
    id: string,
    payload: {
      jobTitle?: string;
      baseSalary?: number;
      commissionRate?: number;
      status?: 'ACTIVE' | 'INACTIVE';
    }
  ): Promise<Employee> {
    const res = await axiosClient.patch<ApiResponse<Employee>>(`/hr/employees/${id}`, payload);
    return res.data.data;
  },

  async listAttendances(): Promise<Attendance[]> {
    const res = await axiosClient.get<ApiResponse<Attendance[]>>('/hr/attendances');
    return res.data.data;
  },

  async submitAttendance(payload: {
    workDate: string;
    status: 'PRESENT' | 'LEAVE_REQUESTED';
    workHours?: number;
    note?: string;
  }): Promise<Attendance> {
    const res = await axiosClient.post<ApiResponse<Attendance>>('/hr/attendances', payload);
    return res.data.data;
  },

  async approveAttendance(id: string): Promise<Attendance> {
    const res = await axiosClient.patch<ApiResponse<Attendance>>(`/hr/attendances/${id}/approve`);
    return res.data.data;
  },

  async rejectAttendance(id: string): Promise<Attendance> {
    const res = await axiosClient.patch<ApiResponse<Attendance>>(`/hr/attendances/${id}/reject`);
    return res.data.data;
  },

  async listPayrolls(periodMonth?: string): Promise<Payroll[]> {
    const res = await axiosClient.get<ApiResponse<Payroll[]>>('/hr/payrolls', {
      params: periodMonth ? { periodMonth } : undefined,
    });
    return res.data.data;
  },

  async searchPayrolls(params: {
    periodMonth?: string;
    page?: number;
    size?: number;
  }): Promise<PagedPayrolls> {
    const res = await axiosClient.get<ApiResponse<PagedPayrolls>>('/hr/payrolls/search', { params });
    return res.data.data;
  },

  async exportPayrollsExcel(periodMonth?: string): Promise<void> {
    const res = await axiosClient.get('/hr/payrolls/export', {
      params: periodMonth ? { periodMonth } : undefined,
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payrolls-${periodMonth || 'all'}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async downloadPayslipPdf(id: string, employeeCode: string, periodMonth: string): Promise<void> {
    const res = await axiosClient.get(`/hr/payrolls/${id}/payslip`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payslip-${employeeCode}-${periodMonth}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async generatePayroll(periodMonth: string): Promise<Payroll[]> {
    const res = await axiosClient.post<ApiResponse<Payroll[]>>('/hr/payrolls/generate', { periodMonth });
    return res.data.data;
  },

  async updatePayrollStatus(id: string, status: 'DRAFT' | 'FINALIZED' | 'PAID'): Promise<Payroll> {
    const res = await axiosClient.patch<ApiResponse<Payroll>>(`/hr/payrolls/${id}/status`, { status });
    return res.data.data;
  },

  async listTerminations(): Promise<TerminationRequest[]> {
    const res = await axiosClient.get<ApiResponse<TerminationRequest[]>>('/hr/terminations');
    return res.data.data;
  },

  async proposeTermination(payload: {
    employeeId: string;
    reason: string;
    effectiveDate?: string;
  }): Promise<TerminationRequest> {
    const res = await axiosClient.post<ApiResponse<TerminationRequest>>('/hr/terminations', payload);
    return res.data.data;
  },

  async approveTermination(id: string, reviewNote?: string): Promise<TerminationRequest> {
    const res = await axiosClient.patch<ApiResponse<TerminationRequest>>(`/hr/terminations/${id}/approve`, {
      reviewNote,
    });
    return res.data.data;
  },

  async rejectTermination(id: string, reviewNote?: string): Promise<TerminationRequest> {
    const res = await axiosClient.patch<ApiResponse<TerminationRequest>>(`/hr/terminations/${id}/reject`, {
      reviewNote,
    });
    return res.data.data;
  },

  async executeTermination(id: string): Promise<TerminationRequest> {
    const res = await axiosClient.patch<ApiResponse<TerminationRequest>>(`/hr/terminations/${id}/execute`);
    return res.data.data;
  },
};
