import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  FileWarning,
  Pencil,
  Plus,
  Search,
  ShieldBan,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { hrApi } from '../api/hrApi';
import { getSwrCache, setSwrCache } from '../api/swrCache';
import { useAuth } from '../auth/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Button, Card, DatePicker, FieldLabel, Input, MiniMetricTile, SegmentedTabs, Select } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import type { Attendance, Department, Employee, Role, TerminationRequest } from '../types';
import { formatPercent, formatVnd } from '../utils/format';

export function EmployeesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManageHr = user?.role === 'ADMIN' || user?.role === 'HR';
  const canProposeTermination = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const canViewTerminations = user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'MANAGER';

  const initialHr = getSwrCache<{
    employees: Employee[];
    departments: Department[];
    attendances: Attendance[];
    terminations: TerminationRequest[];
  }>('hr:all');

  const [tab, setTab] = useState<'employees' | 'attendances' | 'departments' | 'terminations'>('employees');
  const [employees, setEmployees] = useState<Employee[]>(() => initialHr?.employees ?? []);
  const [departments, setDepartments] = useState<Department[]>(() => initialHr?.departments ?? []);
  const [attendances, setAttendances] = useState<Attendance[]>(() => initialHr?.attendances ?? []);
  const [terminations, setTerminations] = useState<TerminationRequest[]>(() => initialHr?.terminations ?? []);
  const [loading, setLoading] = useState(() => !initialHr);

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [attModalOpen, setAttModalOpen] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [proposeTarget, setProposeTarget] = useState<Employee | null>(null);
  const [termReason, setTermReason] = useState('');
  const [termEffectiveDate, setTermEffectiveDate] = useState('2026-12-31');
  const [reviewTarget, setReviewTarget] = useState<{ item: TerminationRequest; action: 'APPROVE' | 'REJECT' } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [empStatusFilter, setEmpStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [empDeptFilter, setEmpDeptFilter] = useState<string>('ALL');

  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');

  const [employeeCode, setEmployeeCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [baseSalary, setBaseSalary] = useState('14000000');
  const [commissionRate, setCommissionRate] = useState('0.05');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('STAFF');

  const [editJobTitle, setEditJobTitle] = useState('');
  const [editBaseSalary, setEditBaseSalary] = useState('');
  const [editCommissionRate, setEditCommissionRate] = useState('');

  const [workDate, setWorkDate] = useState('2026-12-30');
  const [attStatus, setAttStatus] = useState<'PRESENT' | 'LEAVE_REQUESTED'>('PRESENT');
  const [workHours, setWorkHours] = useState('8');
  const [attNote, setAttNote] = useState('');

  const loadData = async () => {
    const cached = getSwrCache<{
      employees: Employee[];
      departments: Department[];
      attendances: Attendance[];
      terminations: TerminationRequest[];
    }>('hr:all');
    if (!cached && employees.length === 0) {
      setLoading(true);
    }
    try {
      const [emps, depts, atts, terms] = await Promise.all([
        hrApi.listEmployees(),
        hrApi.listDepartments(),
        hrApi.listAttendances(),
        canViewTerminations ? hrApi.listTerminations() : Promise.resolve([]),
      ]);
      setSwrCache('hr:all', {
        employees: emps,
        departments: depts,
        attendances: atts,
        terminations: terms,
      });
      setEmployees(emps);
      setDepartments(depts);
      setAttendances(atts);
      setTerminations(terms);
      if (depts.length > 0 && !departmentId) {
        setDepartmentId(depts[0].id);
      }
    } catch {
      if (!cached) toast.error('Không tải được dữ liệu nhân sự');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateEmployee = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await hrApi.createEmployee({
        employeeCode,
        fullName,
        email,
        jobTitle,
        departmentId,
        baseSalary: Number(baseSalary),
        commissionRate: Number(commissionRate),
        ...(newUsername.trim()
          ? {
              username: newUsername.trim(),
              password: newPassword,
              role: newRole,
            }
          : {}),
      });
      toast.success('Đã thêm nhân viên mới');
      setEmpModalOpen(false);
      setEmployeeCode('');
      setFullName('');
      setEmail('');
      setJobTitle('');
      setNewUsername('');
      setNewPassword('');
      setNewRole('STAFF');
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể thêm nhân viên');
    }
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmp(emp);
    setEditJobTitle(emp.jobTitle);
    setEditBaseSalary(String(emp.baseSalary));
    setEditCommissionRate(String(emp.commissionRate));
  };

  const handleEditEmployee = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    try {
      await hrApi.updateEmployee(editingEmp.id, {
        jobTitle: editJobTitle,
        baseSalary: Number(editBaseSalary),
        commissionRate: Number(editCommissionRate),
      });
      toast.success(`Đã cập nhật hồ sơ ${editingEmp.employeeCode}`);
      setEditingEmp(null);
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể cập nhật nhân viên');
    }
  };

  const handleReactivateEmployee = async (emp: Employee) => {
    try {
      await hrApi.updateEmployee(emp.id, { status: 'ACTIVE' });
      toast.success(`Đã khôi phục nhân viên ${emp.employeeCode}`);
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Thao tác bị từ chối');
    }
  };

  const handleProposeTermination = async (e: FormEvent) => {
    e.preventDefault();
    if (!proposeTarget) return;
    try {
      const res = await hrApi.proposeTermination({
        employeeId: proposeTarget.id,
        reason: termReason,
        effectiveDate: termEffectiveDate || undefined,
      });
      toast.success(
        res.status === 'APPROVED'
          ? `Đã lập & duyệt hồ sơ ${res.requestCode}, chuyển phòng HR thực thi`
          : `Đã gửi đề xuất sa thải ${res.requestCode} chờ Giám Đốc duyệt`
      );
      setProposeTarget(null);
      setTermReason('');
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể lập đề xuất sa thải');
    }
  };

  const handleReviewTermination = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      if (reviewTarget.action === 'APPROVE') {
        await hrApi.approveTermination(reviewTarget.item.id, reviewNote || undefined);
        toast.success(`Đã phê duyệt hồ sơ ${reviewTarget.item.requestCode}, chờ HR thực thi`);
      } else {
        await hrApi.rejectTermination(reviewTarget.item.id, reviewNote || undefined);
        toast.success(`Đã từ chối hồ sơ ${reviewTarget.item.requestCode}`);
      }
      setReviewTarget(null);
      setReviewNote('');
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể xử lý hồ sơ');
    }
  };

  const handleExecuteTermination = async (item: TerminationRequest) => {
    try {
      await hrApi.executeTermination(item.id);
      toast.success(`HR đã thực thi sa thải ${item.employeeCode} (${item.requestCode}) và khóa tài khoản đăng nhập`);
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể thực thi sa thải');
    }
  };

  const handleCreateDepartment = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await hrApi.createDepartment({
        code: deptCode.trim().toUpperCase(),
        name: deptName.trim(),
      });
      toast.success('Đã tạo phòng ban mới');
      setDeptModalOpen(false);
      setDeptCode('');
      setDeptName('');
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể tạo phòng ban');
    }
  };

  const handleSubmitAttendance = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await hrApi.submitAttendance({
        workDate,
        status: attStatus,
        workHours: Number(workHours),
        note: attNote || undefined,
      });
      toast.success('Đã lưu chấm công / nghỉ phép');
      setAttModalOpen(false);
      setAttNote('');
      loadData();
    } catch {
      toast.error('Không thể lưu bản ghi chấm công');
    }
  };

  const handleReviewLeave = async (id: string, approve: boolean) => {
    try {
      if (approve) {
        await hrApi.approveAttendance(id);
      } else {
        await hrApi.rejectAttendance(id);
      }
      toast.success(approve ? 'Đã duyệt nghỉ phép' : 'Đã từ chối nghỉ phép');
      loadData();
    } catch {
      toast.error('Không có quyền duyệt');
    }
  };

  const activeCount = employees.filter((e) => e.status === 'ACTIVE').length;
  const totalBase = employees.filter((e) => e.status === 'ACTIVE').reduce((s, e) => s + e.baseSalary, 0);
  const pendingLeaves = attendances.filter((a) => a.status === 'LEAVE_REQUESTED').length;

  const filteredEmployees = employees.filter((e) => {
    if (empStatusFilter !== 'ALL' && e.status !== empStatusFilter) return false;
    if (empDeptFilter !== 'ALL' && e.departmentId !== empDeptFilter) return false;
    const q = empSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      e.employeeCode.toLowerCase().includes(q) ||
      e.fullName.toLowerCase().includes(q) ||
      e.jobTitle.toLowerCase().includes(q) ||
      (e.departmentName ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Nhân sự &amp; Chấm công</h1>
          <p className="mt-1 text-xs text-slate-600">
            Quản lý hồ sơ nhân viên, mức lương cơ bản, sa thải / khôi phục tài khoản và duyệt nghỉ phép
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={() => setAttModalOpen(true)}>
            <CalendarCheck className="h-4 w-4" />
            Chấm công / Xin nghỉ
          </Button>
          {canManageHr && (
            <>
              <Button variant="secondary" onClick={() => setDeptModalOpen(true)}>
                <Building2 className="h-4 w-4" />
                Thêm phòng ban
              </Button>
              <Button variant="primary" onClick={() => setEmpModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Thêm nhân viên
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniMetricTile label="Nhân sự hoạt động" value={`${activeCount}/${employees.length}`} hint="Đang làm việc (ACTIVE)" />
        <MiniMetricTile label="Quỹ lương cứng / tháng" value={formatVnd(totalBase)} hint="Nhân sự đang ACTIVE" />
        <MiniMetricTile label="Đơn nghỉ chờ duyệt" value={`${pendingLeaves} đơn`} hint="Trạng thái LEAVE_REQUESTED" />
        <MiniMetricTile label="Số phòng ban" value={`${departments.length} phòng`} hint="Cơ cấu tổ chức hệ thống" />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
          <SegmentedTabs
            value={tab}
            onChange={setTab}
            options={[
              { value: 'employees', label: `Danh sách nhân viên (${employees.length})` },
              { value: 'attendances', label: `Chấm công & Nghỉ phép (${attendances.length})` },
              { value: 'departments', label: `Phòng ban (${departments.length})` },
              ...(canViewTerminations
                ? [{ value: 'terminations' as const, label: `Hồ sơ sa thải (${terminations.length})` }]
                : []),
            ]}
          />

          {tab === 'employees' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEmpStatusFilter(st)}
                    className={`h-8 rounded-full border px-3 text-[11px] font-semibold transition cursor-pointer ${
                      empStatusFilter === st
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-stone-200 bg-white text-slate-600 hover:border-stone-300'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả' : st}
                  </button>
                ))}
              </div>
              <div className="flex w-full flex-wrap items-center gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 pl-3 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.12)] sm:w-auto sm:rounded-full sm:p-1 sm:pl-3">
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <input
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Tìm mã NV, tên, chức danh..."
                  className="h-7 min-w-0 flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 outline-none sm:h-6 sm:w-44 sm:flex-initial"
                />
                {empSearch && (
                  <button
                    type="button"
                    onClick={() => setEmpSearch('')}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
                {departments.length > 1 && (
                  <>
                    <div className="h-4 w-px bg-stone-200" />
                    <Select
                      value={empDeptFilter}
                      onChange={(e) => setEmpDeptFilter(e.target.value)}
                      className="h-6 border-0 bg-transparent text-xs shadow-none"
                    >
                      <option value="ALL">Mọi phòng ban</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code}
                        </option>
                      ))}
                    </Select>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <AnimatePresence mode="wait">
            {tab === 'employees' ? (
              <motion.table
                key="employees-table"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="w-full text-left text-sm"
              >
                <thead>
                  <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                    <th className="px-4 py-3">Mã NV</th>
                    <th className="px-4 py-3">Họ tên</th>
                    <th className="px-4 py-3">Chức danh</th>
                    <th className="px-4 py-3">Phòng ban</th>
                    <th className="px-4 py-3 text-right">Lương cơ bản</th>
                    <th className="px-4 py-3 text-right">Hoa hồng</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    {(canManageHr || canProposeTermination) && <th className="px-4 py-3 text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80">
                  {filteredEmployees.map((e) => (
                    <tr
                      key={e.id}
                      className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-medium text-slate-900">
                        {e.employeeCode}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{e.fullName}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{e.jobTitle}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{e.departmentName}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right num-tabular font-medium text-slate-900">
                        {formatVnd(e.baseSalary)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right num-tabular text-slate-700">
                        {formatPercent(e.commissionRate * 100)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge value={e.status} />
                      </td>
                      {(canManageHr || canProposeTermination) && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canManageHr && (
                              <Button size="sm" variant="ghost" title="Chỉnh sửa hồ sơ" onClick={() => openEditModal(e)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {e.status === 'ACTIVE' ? (
                              canProposeTermination &&
                              e.id !== user?.employeeId && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => {
                                    setProposeTarget(e);
                                    setTermReason('');
                                  }}
                                >
                                  <UserX className="h-3.5 w-3.5" />
                                  Đề xuất sa thải
                                </Button>
                              )
                            ) : (
                              canManageHr && (
                                <Button size="sm" variant="success" onClick={() => handleReactivateEmployee(e)}>
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Khôi phục
                                </Button>
                              )
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {!loading && filteredEmployees.length === 0 && (
                    <tr>
                      <td
                        colSpan={canManageHr || canProposeTermination ? 8 : 7}
                        className="px-4 py-8 text-center text-xs text-slate-400"
                      >
                        Không tìm thấy nhân viên phù hợp bộ lọc
                      </td>
                    </tr>
                  )}
                </tbody>
              </motion.table>
            ) : tab === 'attendances' ? (
              <motion.table
                key="attendances-table"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="w-full text-left text-sm"
              >
                <thead>
                  <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                    <th className="px-4 py-3">Ngày</th>
                    <th className="px-4 py-3">Mã NV</th>
                    <th className="px-4 py-3">Họ tên</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Giờ làm</th>
                    <th className="px-4 py-3">Ghi chú</th>
                    <th className="px-4 py-3 text-right">Phê duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80">
                  {attendances.map((a) => (
                    <tr
                      key={a.id}
                      className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 mono-num text-xs text-slate-600">{a.workDate}</td>
                      <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-medium text-slate-900">
                        {a.employeeCode}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{a.employeeName}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge value={a.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right num-tabular text-slate-700">{a.workHours}</td>
                      <td className="px-4 py-3 text-slate-600">{a.note || '-'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {a.status === 'LEAVE_REQUESTED' && user?.role !== 'STAFF' && (
                          <div className="inline-flex items-center gap-1.5">
                            <Button size="sm" variant="success" onClick={() => handleReviewLeave(a.id, true)}>
                              Duyệt
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => handleReviewLeave(a.id, false)}>
                              Từ chối
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </motion.table>
            ) : tab === 'departments' ? (
              <motion.table
                key="departments-table"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="w-full text-left text-sm"
              >
                <thead>
                  <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                    <th className="px-4 py-3">Mã phòng ban</th>
                    <th className="px-4 py-3">Tên phòng ban</th>
                    <th className="px-4 py-3 text-right">Nhân sự hoạt động</th>
                    <th className="px-4 py-3 text-right">Tổng nhân sự</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80">
                  {departments.map((d) => {
                    const deptEmps = employees.filter((e) => e.departmentId === d.id);
                    const deptActive = deptEmps.filter((e) => e.status === 'ACTIVE').length;
                    return (
                      <tr
                        key={d.id}
                        className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                      >
                        <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-semibold text-indigo-700">
                          {d.code}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{d.name}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right num-tabular font-medium text-emerald-700">
                          {deptActive}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right num-tabular text-slate-700">
                          {deptEmps.length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </motion.table>
            ) : (
              <motion.table
                key="terminations-table"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="w-full text-left text-sm"
              >
                <thead>
                  <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                    <th className="px-4 py-3">Mã hồ sơ</th>
                    <th className="px-4 py-3">Nhân viên</th>
                    <th className="px-4 py-3">Lý do &amp; Ghi chú</th>
                    <th className="px-4 py-3">Phê duyệt / Thực thi</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80">
                  {terminations.map((t) => (
                    <tr
                      key={t.id}
                      className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="mono-num text-xs font-semibold text-slate-900">{t.requestCode}</div>
                        <div className="text-[11px] text-slate-400">Hiệu lực: {t.effectiveDate}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="font-medium text-slate-900">{t.employeeName}</div>
                        <div className="text-[11px] text-slate-500">
                          <span className="mono-num">{t.employeeCode}</span> • {t.departmentName}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-slate-700">
                        <div>{t.reason}</div>
                        {t.reviewNote && (
                          <div className="mt-1 text-[11px] text-slate-500">Ghi chú: {t.reviewNote}</div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        <div>Đề xuất: {t.requestedByName}</div>
                        {t.approvedByName && <div>Duyệt: {t.approvedByName}</div>}
                        {t.executedByName && <div>Thực thi: {t.executedByName}</div>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge value={t.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {t.status === 'PENDING_APPROVAL' && user?.role === 'ADMIN' && (
                            <>
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => {
                                  setReviewTarget({ item: t, action: 'APPROVE' });
                                  setReviewNote('');
                                }}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Duyệt
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => {
                                  setReviewTarget({ item: t, action: 'REJECT' });
                                  setReviewNote('');
                                }}
                              >
                                Từ chối
                              </Button>
                            </>
                          )}
                          {t.status === 'APPROVED' && user?.role === 'HR' && (
                            <Button size="sm" variant="danger" onClick={() => handleExecuteTermination(t)}>
                              <ShieldBan className="h-3.5 w-3.5" />
                              Thực thi sa thải
                            </Button>
                          )}
                          {t.status === 'APPROVED' && user?.role !== 'HR' && (
                            <span className="text-[11px] font-medium text-indigo-600">Chờ HR thực thi</span>
                          )}
                          {t.status === 'PENDING_APPROVAL' && user?.role !== 'ADMIN' && (
                            <span className="text-[11px] text-amber-700">Chờ Giám Đốc duyệt</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && terminations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                        Chưa có hồ sơ đề xuất sa thải nào
                      </td>
                    </tr>
                  )}
                </tbody>
              </motion.table>
            )}
          </AnimatePresence>
        </div>
      </Card>

      {/* Modal: Create Employee + Optional Login Account */}
      <Modal open={empModalOpen} title="Thêm nhân viên mới" onClose={() => setEmpModalOpen(false)}>
        <form onSubmit={handleCreateEmployee} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Mã nhân viên</FieldLabel>
              <Input value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} placeholder="EMP-008" required />
            </div>
            <div>
              <FieldLabel>Phòng ban</FieldLabel>
              <Select className="w-full" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel>Họ tên</FieldLabel>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Minh Hoàng" required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Email</FieldLabel>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="hoang@company.local" required />
            </div>
            <div>
              <FieldLabel>Chức danh</FieldLabel>
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Chuyên Viên Kinh Doanh" required />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Lương cơ bản</FieldLabel>
              <Input type="number" min={0} step={500000} value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} required />
            </div>
            <div>
              <FieldLabel>Hoa hồng (0.05 = 5%)</FieldLabel>
              <Input type="number" min={0} max={1} step={0.01} value={commissionRate} onChange={(e) => setCommissionRate(e.target.value)} required />
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#faf9f6] p-3.5 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Cấp tài khoản đăng nhập (Tùy chọn)
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <FieldLabel>Tên đăng nhập</FieldLabel>
                <Input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="staff_a3" />
              </div>
              <div>
                <FieldLabel>Vai trò</FieldLabel>
                <Select className="w-full" value={newRole} onChange={(e) => setNewRole(e.target.value as Role)}>
                  <option value="STAFF">STAFF</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="HR">HR</option>
                  {user?.role === 'ADMIN' && <option value="ADMIN">ADMIN</option>}
                </Select>
              </div>
            </div>
            {newUsername.trim() && (
              <div>
                <FieldLabel>Mật khẩu (tối thiểu 6 ký tự)</FieldLabel>
                <Input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEmpModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Tạo nhân viên
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Employee Compensation / Role */}
      <Modal
        open={Boolean(editingEmp)}
        title={`Cập nhật hồ sơ — ${editingEmp?.employeeCode ?? ''}`}
        description={editingEmp?.fullName}
        onClose={() => setEditingEmp(null)}
      >
        <form onSubmit={handleEditEmployee} className="space-y-3.5">
          <div>
            <FieldLabel>Chức danh</FieldLabel>
            <Input value={editJobTitle} onChange={(e) => setEditJobTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Lương cơ bản</FieldLabel>
              <Input type="number" min={0} step={500000} value={editBaseSalary} onChange={(e) => setEditBaseSalary(e.target.value)} required />
            </div>
            <div>
              <FieldLabel>Hoa hồng (0.05 = 5%)</FieldLabel>
              <Input type="number" min={0} max={1} step={0.01} value={editCommissionRate} onChange={(e) => setEditCommissionRate(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditingEmp(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Propose Termination */}
      <Modal
        open={Boolean(proposeTarget)}
        title="Lập hồ sơ đề xuất sa thải"
        description={proposeTarget ? `${proposeTarget.employeeCode} — ${proposeTarget.fullName}` : ''}
        onClose={() => setProposeTarget(null)}
      >
        {proposeTarget && (
          <form onSubmit={handleProposeTermination} className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
              <div className="flex items-start gap-2">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  {user?.role === 'ADMIN'
                    ? 'Hồ sơ do Giám Đốc lập sẽ được duyệt tự động (APPROVED) và chuyển xuống phòng Nhân sự (HR) thực thi ngừng kích hoạt.'
                    : 'Hồ sơ sau khi lập sẽ ở trạng thái PENDING_APPROVAL để Giám Đốc xem xét duyệt, sau đó phòng Nhân sự (HR) mới thực thi khóa tài khoản.'}
                </div>
              </div>
            </div>
            <div>
              <FieldLabel>Ngày hiệu lực dự kiến</FieldLabel>
              <DatePicker value={termEffectiveDate} onChange={setTermEffectiveDate} />
            </div>
            <div>
              <FieldLabel>Lý do &amp; cơ sở đề xuất</FieldLabel>
              <Input
                value={termReason}
                onChange={(e) => setTermReason(e.target.value)}
                placeholder="Ví dụ: Không đạt KPI 2 quý liên tiếp / vi phạm nội quy"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setProposeTarget(null)}>
                Hủy
              </Button>
              <Button type="submit" variant="danger">
                <UserX className="h-3.5 w-3.5" />
                Gửi hồ sơ sa thải
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Approve / Reject Termination (ADMIN) */}
      <Modal
        open={Boolean(reviewTarget)}
        title={reviewTarget?.action === 'APPROVE' ? 'Phê duyệt đề xuất sa thải' : 'Từ chối đề xuất sa thải'}
        description={
          reviewTarget
            ? `${reviewTarget.item.requestCode} — ${reviewTarget.item.employeeCode} (${reviewTarget.item.employeeName})`
            : ''
        }
        onClose={() => setReviewTarget(null)}
      >
        {reviewTarget && (
          <form onSubmit={handleReviewTermination} className="space-y-4">
            <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-3 text-xs text-slate-700">
              Lý do đề xuất: <strong>{reviewTarget.item.reason}</strong>
            </div>
            <div>
              <FieldLabel>Ghi chú phê duyệt của Giám Đốc</FieldLabel>
              <Input
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  reviewTarget.action === 'APPROVE'
                    ? 'Đồng ý phê duyệt, chuyển HR thực thi'
                    : 'Nêu rõ lý do từ chối'
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setReviewTarget(null)}>
                Đóng
              </Button>
              <Button type="submit" variant={reviewTarget.action === 'APPROVE' ? 'success' : 'danger'}>
                {reviewTarget.action === 'APPROVE' ? 'Xác nhận phê duyệt' : 'Xác nhận từ chối'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Create Department */}
      <Modal open={deptModalOpen} title="Thêm phòng ban mới" onClose={() => setDeptModalOpen(false)}>
        <form onSubmit={handleCreateDepartment} className="space-y-3.5">
          <div>
            <FieldLabel>Mã phòng ban</FieldLabel>
            <Input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="SALES_C" required />
          </div>
          <div>
            <FieldLabel>Tên phòng ban</FieldLabel>
            <Input value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Phòng Kinh Doanh C" required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setDeptModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Lưu phòng ban
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Submit Attendance / Leave */}
      <Modal open={attModalOpen} title="Gửi chấm công / Đơn nghỉ phép" onClose={() => setAttModalOpen(false)}>
        <form onSubmit={handleSubmitAttendance} className="space-y-3.5">
          <div>
            <FieldLabel>Ngày chấm công</FieldLabel>
            <DatePicker value={workDate} onChange={setWorkDate} />
          </div>
          <div>
            <FieldLabel>Trạng thái</FieldLabel>
            <Select className="w-full" value={attStatus} onChange={(e) => setAttStatus(e.target.value as 'PRESENT' | 'LEAVE_REQUESTED')}>
              <option value="PRESENT">Đi làm (PRESENT)</option>
              <option value="LEAVE_REQUESTED">Xin nghỉ phép (LEAVE_REQUESTED)</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Số giờ làm</FieldLabel>
            <Input type="number" min={0} max={24} value={workHours} onChange={(e) => setWorkHours(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Ghi chú</FieldLabel>
            <Input value={attNote} onChange={(e) => setAttNote(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAttModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Gửi
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
