import { Target } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { hrApi } from '../api/hrApi';
import { salesApi } from '../api/salesApi';
import { getSwrCache, setSwrCache } from '../api/swrCache';
import { useAuth } from '../auth/AuthContext';
import { AnimatedProgressBar } from '../components/MotionPrimitives';
import { Modal } from '../components/ui/Modal';
import { Button, Card, FieldLabel, Input, MiniMetricTile, Select } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import type { Employee, SalesTarget } from '../types';
import { formatPercent, formatVnd } from '../utils/format';

export function TargetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const initialCache = getSwrCache<{ targets: SalesTarget[]; employees: Employee[] }>('targets:2026-12');
  const [targets, setTargets] = useState<SalesTarget[]>(() => initialCache?.targets ?? []);
  const [employees, setEmployees] = useState<Employee[]>(() => initialCache?.employees ?? []);
  const [periodMonth, setPeriodMonth] = useState<string>('2026-12');
  const [loading, setLoading] = useState(() => !initialCache);
  const [modalOpen, setModalOpen] = useState(false);

  const [employeeId, setEmployeeId] = useState(() => initialCache?.employees[0]?.id ?? '');
  const [targetPeriod, setTargetPeriod] = useState('2026-12');
  const [targetAmount, setTargetAmount] = useState('150000000');

  const loadData = async () => {
    const key = `targets:${periodMonth}`;
    const cached = getSwrCache<{ targets: SalesTarget[]; employees: Employee[] }>(key);
    if (cached) {
      setTargets(cached.targets);
      setEmployees(cached.employees);
      setLoading(false);
    } else if (targets.length === 0) {
      setLoading(true);
    }
    try {
      const [tgts, emps] = await Promise.all([
        salesApi.listTargets(periodMonth === 'ALL' ? undefined : periodMonth),
        hrApi.listEmployees(),
      ]);
      setSwrCache(key, { targets: tgts, employees: emps });
      setTargets(tgts);
      setEmployees(emps);
      if (emps.length > 0 && !employeeId) {
        setEmployeeId(emps[0].id);
      }
    } catch {
      if (!cached) toast.error('Không tải được dữ liệu chỉ tiêu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [periodMonth]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await salesApi.upsertTarget({
        employeeId,
        periodMonth: targetPeriod,
        targetAmount: Number(targetAmount),
      });
      toast.success('Đã cập nhật chỉ tiêu doanh số');
      setModalOpen(false);
      loadData();
    } catch {
      toast.error('Không thể cập nhật chỉ tiêu');
    }
  };

  const totalTarget = targets.reduce((s, t) => s + t.targetAmount, 0);
  const totalAchieved = targets.reduce((s, t) => s + t.achievedAmount, 0);
  const overallRate = totalTarget > 0 ? (totalAchieved / totalTarget) * 100 : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Chỉ tiêu Doanh số theo Kỳ</h1>
          <p className="mt-1 text-xs text-slate-600">
            Theo dõi tỷ lệ hoàn thành mục tiêu doanh thu PAID của từng nhân viên
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Select value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="h-9 text-xs font-semibold">
            <option value="2027-01">01/2027</option>
            <option value="2026-12">12/2026</option>
            <option value="2026-11">11/2026</option>
            <option value="2026-10">10/2026</option>
            <option value="2026-09">09/2026</option>
            <option value="2026-08">08/2026</option>
            <option value="2026-07">07/2026</option>
            <option value="ALL">Tất cả kỳ</option>
          </Select>
          {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Target className="h-4 w-4" />
              Giao chỉ tiêu
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <MiniMetricTile label="Tổng chỉ tiêu giao" value={formatVnd(totalTarget)} hint={`${targets.length} bản ghi KPI`} />
        <MiniMetricTile label="Tổng đã đạt (PAID)" value={formatVnd(totalAchieved)} hint="Tính từ đơn hàng đã thu tiền" />
        <MiniMetricTile label="Tỷ lệ hoàn thành chung" value={formatPercent(overallRate)} hint="Mục tiêu chuẩn ≥ 80%" />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                <th className="px-4 py-3">Kỳ</th>
                <th className="px-4 py-3">Mã NV</th>
                <th className="px-4 py-3">Nhân viên</th>
                <th className="px-4 py-3">Phòng ban</th>
                <th className="px-4 py-3 text-right">Chỉ tiêu</th>
                <th className="px-4 py-3 text-right">Đã đạt (PAID)</th>
                <th className="px-4 py-3">Tiến độ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/80">
              {targets.map((row) => {
                const pct = Math.min(Math.round(row.achievementPercent), 100);
                return (
                  <tr
                    key={row.id}
                    className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                  >
                    <td className="whitespace-nowrap px-4 py-3 mono-num text-xs text-slate-600">
                      {row.periodMonth}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-medium text-slate-900">
                      {row.employeeCode}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{row.employeeName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{row.departmentName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right num-tabular text-slate-700">
                      {formatVnd(row.targetAmount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right num-tabular font-semibold text-slate-900">
                      {formatVnd(row.achievedAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex min-w-[140px] items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                          <AnimatedProgressBar
                            percent={pct}
                            className={row.achievementPercent >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'}
                          />
                        </div>
                        <span className="num-tabular w-12 text-right text-xs text-slate-700">
                          {row.achievementPercent.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && targets.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    Chưa có chỉ tiêu nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} title="Thiết lập chỉ tiêu doanh số" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <FieldLabel>Nhân viên</FieldLabel>
            <Select className="w-full" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeCode} — {e.fullName} ({e.departmentName})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Kỳ tháng</FieldLabel>
            <Select className="w-full" value={targetPeriod} onChange={(e) => setTargetPeriod(e.target.value)}>
              <option value="2027-01">2027-01</option>
              <option value="2026-12">2026-12</option>
              <option value="2026-11">2026-11</option>
              <option value="2026-10">2026-10</option>
              <option value="2026-09">2026-09</option>
              <option value="2026-08">2026-08</option>
              <option value="2026-07">2026-07</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Mục tiêu doanh số (VND)</FieldLabel>
            <Input
              type="number"
              min={1000000}
              step={5000000}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Lưu chỉ tiêu
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
