import { Calculator, ChevronLeft, ChevronRight, Download, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { hrApi } from '../api/hrApi';
import { getSwrCache, setSwrCache } from '../api/swrCache';
import { useAuth } from '../auth/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { Button, Card, MiniMetricTile, Select } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import type { Payroll } from '../types';
import { formatVnd } from '../utils/format';

export function PayrollPage() {
  const { user } = useAuth();
  const toast = useToast();
  const initialPay = getSwrCache<{
    payrolls: Payroll[];
    total: number;
    totalPages: number;
    summaryList: Payroll[];
  }>('payrolls:2026-12:0');
  const [payrolls, setPayrolls] = useState<Payroll[]>(() => initialPay?.payrolls ?? []);
  const [summaryList, setSummaryList] = useState<Payroll[]>(() => initialPay?.summaryList ?? []);
  const [periodMonth, setPeriodMonth] = useState<string>('2026-12');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(() => initialPay?.total ?? 0);
  const [totalPages, setTotalPages] = useState(() => initialPay?.totalPages ?? 1);
  const [loading, setLoading] = useState(() => !initialPay);
  const [generating, setGenerating] = useState(false);

  const loadPayrolls = async (targetPage = page) => {
    const key = `payrolls:${periodMonth}:${targetPage}`;
    const cached = getSwrCache<{
      payrolls: Payroll[];
      total: number;
      totalPages: number;
      summaryList: Payroll[];
    }>(key);
    if (cached) {
      setPayrolls(cached.payrolls);
      setTotal(cached.total);
      setTotalPages(cached.totalPages);
      setSummaryList(cached.summaryList);
      setLoading(false);
    } else if (payrolls.length === 0) {
      setLoading(true);
    }
    try {
      const period = periodMonth === 'ALL' ? undefined : periodMonth;
      const [paged, full] = await Promise.all([
        hrApi.searchPayrolls({ periodMonth: period, page: targetPage, size: 10 }),
        hrApi.listPayrolls(period),
      ]);
      const payload = {
        payrolls: paged.content,
        total: paged.page.totalElements,
        totalPages: Math.max(paged.page.totalPages, 1),
        summaryList: full,
      };
      setSwrCache(key, payload);
      setPayrolls(payload.payrolls);
      setTotal(payload.total);
      setTotalPages(payload.totalPages);
      setSummaryList(payload.summaryList);
    } catch {
      if (!cached) toast.error('Không tải được bảng lương');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayrolls(page);
  }, [periodMonth, page]);

  const handleGenerate = async () => {
    const targetMonth = periodMonth === 'ALL' ? '2026-12' : periodMonth;
    setGenerating(true);
    try {
      await hrApi.generatePayroll(targetMonth);
      toast.success(`Đã tính bảng lương (công, OT, hoa hồng, BHXH 10.5% & thuế TNCN) kỳ ${targetMonth}`);
      loadPayrolls(0);
    } catch {
      toast.error('Không thể chốt bảng lương');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: 'FINALIZED' | 'PAID') => {
    try {
      await hrApi.updatePayrollStatus(id, status);
      toast.success(`Đã cập nhật trạng thái lương sang ${status}`);
      loadPayrolls(page);
    } catch {
      toast.error('Không thể cập nhật trạng thái lương');
    }
  };

  const handleExportExcel = async () => {
    try {
      await hrApi.exportPayrollsExcel(periodMonth === 'ALL' ? undefined : periodMonth);
      toast.success('Đã xuất tệp Excel bảng lương');
    } catch {
      toast.error('Xuất Excel thất bại');
    }
  };

  const handleDownloadPdf = async (row: Payroll) => {
    try {
      await hrApi.downloadPayslipPdf(row.id, row.employeeCode || 'NV', row.periodMonth);
      toast.success(`Đã tải phiếu lương PDF của ${row.employeeCode}`);
    } catch {
      toast.error('Không tải được phiếu lương PDF');
    }
  };

  const totalNet = summaryList.reduce((s, p) => s + p.netSalary, 0);
  const totalCommission = summaryList.reduce((s, p) => s + p.commissionAmount, 0);
  const totalDeductions = summaryList.reduce((s, p) => s + p.insuranceDeduction + p.taxDeduction, 0);
  const paidRows = summaryList.filter((p) => p.status === 'PAID').length;
  const canManagePayroll = user?.role === 'ADMIN' || user?.role === 'HR';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Bảng lương, Bảo hiểm &amp; Thuế TNCN
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Tính đủ ngày công, OT, hoa hồng PAID, BHXH (10.5%), thuế TNCN lũy tiến và xuất phiếu lương PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={periodMonth}
            onChange={(e) => {
              setPage(0);
              setPeriodMonth(e.target.value);
            }}
            className="h-9 text-xs font-semibold"
          >
            <option value="2027-01">01/2027</option>
            <option value="2026-12">12/2026</option>
            <option value="2026-11">11/2026</option>
            <option value="2026-10">10/2026</option>
            <option value="2026-09">09/2026</option>
            <option value="2026-08">08/2026</option>
            <option value="2026-07">07/2026</option>
            <option value="ALL">Tất cả kỳ</option>
          </Select>
          <Button variant="secondary" onClick={handleExportExcel}>
            <Download className="h-4 w-4" />
            Xuất Excel
          </Button>
          {canManagePayroll && (
            <Button variant="primary" disabled={generating} onClick={handleGenerate}>
              <Calculator className="h-4 w-4" />
              {generating ? 'Đang tính...' : 'Tính lương tháng'}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniMetricTile label="Tổng thực nhận" value={formatVnd(totalNet)} hint={`${summaryList.length} phiếu lương`} />
        <MiniMetricTile label="Tổng hoa hồng KD" value={formatVnd(totalCommission)} hint="Kéo tự động từ Sales PAID" />
        <MiniMetricTile label="BHXH & Thuế TNCN" value={formatVnd(totalDeductions)} hint="Khấu trừ theo quy định" />
        <MiniMetricTile label="Đã chi trả (PAID)" value={`${paidRows}/${summaryList.length}`} hint="Phiếu lương hoàn tất" />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                <th className="px-3 py-2.5">Kỳ</th>
                <th className="px-3 py-2.5">Nhân viên</th>
                <th className="px-3 py-2.5 text-right">Công / OT</th>
                <th className="px-3 py-2.5 text-right">Lương cứng</th>
                <th className="px-3 py-2.5 text-right">Hoa hồng</th>
                <th className="px-3 py-2.5 text-right">BH + Thuế</th>
                <th className="px-3 py-2.5 text-right">Thực nhận</th>
                <th className="px-3 py-2.5">Trạng thái</th>
                <th className="px-3 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/80">
              {payrolls.map((row) => (
                <tr
                  key={row.id}
                  className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                >
                  <td className="whitespace-nowrap px-3 py-2.5 mono-num text-xs text-slate-600">{row.periodMonth}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <div className="font-medium text-slate-900">{row.employeeName}</div>
                    <div className="text-[11px] text-slate-400">
                      <span className="mono-num">{row.employeeCode}</span> • {row.departmentName}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right num-tabular text-xs text-slate-700">
                    {row.workingDays}d / {row.overtimeHours}h
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right num-tabular text-slate-700">
                    {formatVnd(row.baseSalary)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right num-tabular font-medium text-emerald-700">
                    {formatVnd(row.commissionAmount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right num-tabular text-rose-700">
                    -{formatVnd(row.insuranceDeduction + row.taxDeduction)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right num-tabular font-semibold text-slate-900">
                    {formatVnd(row.netSalary)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <StatusBadge value={row.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button size="sm" variant="ghost" title="Tải phiếu lương PDF" onClick={() => handleDownloadPdf(row)}>
                        <FileText className="h-3.5 w-3.5 text-indigo-600" />
                        PDF
                      </Button>
                      {canManagePayroll && row.status === 'DRAFT' && (
                        <Button size="sm" onClick={() => handleUpdateStatus(row.id, 'FINALIZED')}>
                          Chốt
                        </Button>
                      )}
                      {canManagePayroll && row.status === 'FINALIZED' && (
                        <Button size="sm" variant="success" onClick={() => handleUpdateStatus(row.id, 'PAID')}>
                          Chi trả
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && payrolls.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-xs text-slate-400">
                    Chưa có bảng lương cho kỳ đã chọn
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-4 py-3 text-xs text-slate-600">
          <span className="num-tabular">
            Tổng {total} phiếu lương — Trang {page + 1}/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" />
              Trước
            </Button>
            <Button size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Sau
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
