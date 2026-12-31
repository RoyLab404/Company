import { ArrowUpRight, Award, DollarSign, ShieldCheck, Users, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { dashboardApi } from '../api/dashboardApi';
import { useAuth } from '../auth/AuthContext';
import { DepartmentBarCard, HeroTrendChart, RevenueDonutCard } from '../components/Charts';
import { AnimatedPrice, AnimatedProgressBar } from '../components/MotionPrimitives';
import { OnboardingGuide } from '../components/OnboardingGuide';
import { StatusBadge } from '../components/StatusBadge';
import { DeltaBadge, GoalRing, Sparkline } from '../components/Widgets';
import { Button, Card, Select } from '../components/ui/Primitives';
import type { DashboardSummary } from '../types';
import { formatPercent, formatShortVnd, formatVnd } from '../utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const outletCtx = useOutletContext<{ guideOpen?: boolean; dismissGuide?: () => void } | null>();
  const [periodMonth, setPeriodMonth] = useState<string>('2026-12');
  const [data, setData] = useState<DashboardSummary | null>(() =>
    dashboardApi.getCachedSummary(user?.userId, '2026-12')
  );
  const [loading, setLoading] = useState<boolean>(() => !dashboardApi.getCachedSummary(user?.userId, '2026-12'));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const cached = dashboardApi.getCachedSummary(user?.userId, periodMonth);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else if (!data) {
      setLoading(true);
    }
    setError(null);
    dashboardApi
      .getSummary(periodMonth, user?.userId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active && !cached) setError('Không tải được dữ liệu tổng quan');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [periodMonth, user?.userId]);

  const revSeries = data?.monthlyTrend.map((m) => m.revenue) ?? [];
  const paySeries = data?.monthlyTrend.map((m) => m.payrollCost) ?? [];
  const revDelta = (() => {
    if (!data || data.monthlyTrend.length < 2) return 0;
    const prev = data.monthlyTrend[data.monthlyTrend.length - 2].revenue;
    const curr = data.monthlyTrend[data.monthlyTrend.length - 1].revenue;
    return prev > 0 ? ((curr - prev) / prev) * 100 : 0;
  })();

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Tổng quan Điều hành — Doanh số &amp; Nhân sự
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Phạm vi dữ liệu đang hiển thị theo vai trò{' '}
            <span className="font-semibold text-slate-800">{user?.role}</span> • Dữ liệu 6 tháng gần nhất
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="h-9 text-xs font-semibold">
            <option value="2027-01">Tháng 01/2027</option>
            <option value="2026-12">Tháng 12/2026</option>
            <option value="2026-11">Tháng 11/2026</option>
            <option value="2026-10">Tháng 10/2026</option>
            <option value="2026-09">Tháng 09/2026</option>
            <option value="2026-08">Tháng 08/2026</option>
            <option value="2026-07">Tháng 07/2026</option>
            <option value="ALL">Tất cả 6 tháng</option>
          </Select>
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate(user?.role === 'HR' ? '/app/employees' : '/app/orders')}
          >
            {user?.role === 'HR' ? 'Nhân sự & Sa thải' : 'Đơn hàng'}
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <OnboardingGuide
        userId={user?.userId}
        role={user?.role}
        open={Boolean(outletCtx?.guideOpen)}
        onDismiss={() => outletCtx?.dismissGuide?.()}
      />

      {loading && !data && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl border border-stone-200 bg-white" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="h-[360px] animate-pulse rounded-2xl border border-stone-200 bg-white lg:col-span-8" />
            <div className="h-[360px] animate-pulse rounded-2xl border border-stone-200 bg-white lg:col-span-4" />
          </div>
        </div>
      )}

      {data && (
        <>
          {/* Row 1: 4 Bento KPI Tiles */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <Card className="flex h-full flex-col justify-between p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <DollarSign className="h-4 w-4" />
                    </span>
                    Doanh thu PAID
                  </span>
                  <DeltaBadge value={revDelta} />
                </div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-2 sm:flex-nowrap">
                  <div className="min-w-0">
                    <div className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl num-tabular">
                      <AnimatedPrice value={data.totalPaidRevenue} formatter={formatVnd} />
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Chờ thu:{' '}
                      <span className="font-medium text-slate-700 num-tabular">
                        {formatShortVnd(data.pipelineConfirmedAmount)}
                      </span>{' '}
                      • {data.paidOrdersCount}/{data.totalOrdersCount} đơn
                    </div>
                  </div>
                  <Sparkline data={revSeries} type="area" color="#4f46e5" idSuffix="rev" />
                </div>
              </Card>
            </div>

            <div>
              <Card className="flex h-full flex-col justify-between p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Tiến độ Chỉ tiêu KPI</span>
                  <StatusBadge value={data.periodMonth} />
                </div>
                <div className="mt-3 flex items-center gap-4">
                  <GoalRing percent={data.targetAchievementPercent} />
                  <div className="min-w-0">
                    <div className="text-lg font-bold tracking-tight text-slate-900 num-tabular">
                      {formatShortVnd(data.totalPaidRevenue)}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        / {formatShortVnd(data.totalTargetAmount)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Mục tiêu: {formatVnd(data.totalTargetAmount)}</div>
                  </div>
                </div>
              </Card>
            </div>

            <div>
              <Card className="flex h-full flex-col justify-between p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Wallet className="h-4 w-4" />
                    </span>
                    Quỹ lương kỳ
                  </span>
                  <span className="rounded-full border border-stone-200 bg-[#faf9f6] px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 num-tabular">
                    {formatPercent(data.payrollToRevenuePercent)} DT
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-2 sm:flex-nowrap">
                  <div className="min-w-0">
                    <div className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl num-tabular">
                      <AnimatedPrice value={data.totalPayrollCost} formatter={formatVnd} />
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Tỷ lệ quỹ lương / doanh thu</div>
                  </div>
                  <Sparkline data={paySeries} type="bar" color="#10b981" idSuffix="pay" />
                </div>
              </Card>
            </div>

            <div>
              <Card className="flex h-full flex-col justify-between p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                      <Users className="h-4 w-4" />
                    </span>
                    Nhân sự hoạt động
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    RLS Active
                  </span>
                </div>
                <div className="mt-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold tracking-tight text-slate-900 num-tabular">
                      {data.activeEmployeeCount}
                    </span>
                    <span className="text-xs text-slate-500">nhân sự đang làm việc</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-stone-200 bg-[#faf9f6] px-2 py-0.5 text-[11px] font-medium text-slate-700 num-tabular">
                      NS/người: {formatShortVnd(data.revenuePerEmployee)}
                    </span>
                    {data.departmentPerformance.map((d) => (
                      <span
                        key={d.departmentCode}
                        className="rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 num-tabular"
                      >
                        {d.departmentCode}: {d.employeeCount}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Row 2: 8 + 4 Asymmetric Bento Charts */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <HeroTrendChart data={data.monthlyTrend} />
            </div>
            <div className="lg:col-span-4">
              <RevenueDonutCard
                departments={data.departmentPerformance}
                totalRevenue={data.totalPaidRevenue}
              />
            </div>
          </div>

          {/* Row 3: Leaderboard + Department Bar + Order Status */}
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900">
                    <Award className="h-4 w-4 text-amber-500" />
                    Bảng xếp hạng Kinh doanh
                  </h3>
                  <p className="text-xs text-slate-500">Doanh thu PAID và tỷ lệ hoàn thành KPI cá nhân</p>
                </div>
              </div>

              <div className="space-y-3">
                {data.topPerformers.map((p, idx) => {
                  const pct = Math.min(Math.round(p.achievementPercent), 100);
                  const initials = p.employeeName
                    .replace(/\s*\([^)]*\)/g, '')
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(-2)
                    .map((s) => s[0])
                    .join('')
                    .toUpperCase();

                  const rankColors = [
                    'border-amber-200 bg-amber-50 text-amber-700',
                    'border-stone-200 bg-stone-100 text-slate-700',
                    'border-orange-200 bg-orange-50 text-orange-700',
                  ];

                  return (
                    <div
                      key={p.employeeCode}
                      className="rounded-xl border border-stone-200/80 bg-[#faf9f6] p-3 transition-[transform,border-color,background-color] duration-150 ease-out hover:translate-x-0.5 hover:border-indigo-300 hover:bg-white"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold mono-num ${
                              rankColors[idx] ?? 'border-stone-200 bg-white text-slate-500'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-900">{p.employeeName}</div>
                            <div className="text-[11px] text-slate-500">
                              <span className="mono-num">{p.employeeCode}</span> • {p.departmentName}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right num-tabular">
                          <div className="text-sm font-bold text-slate-900">{formatVnd(p.revenue)}</div>
                          <div className="text-[11px] text-slate-400">/ {formatShortVnd(p.targetAmount)}</div>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                          <AnimatedProgressBar
                            percent={pct}
                            className={p.achievementPercent >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'}
                          />
                        </div>
                        <span className="w-10 text-right text-[11px] font-semibold text-slate-600 num-tabular">
                          {p.achievementPercent.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
                {data.topPerformers.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400">Chưa có dữ liệu doanh số trong kỳ</div>
                )}
              </div>
            </Card>

            <div className="lg:col-span-4">
              <DepartmentBarCard data={data.departmentPerformance} />
            </div>

            <Card className="flex flex-col justify-between p-5 lg:col-span-3">
              <div>
                <h3 className="text-sm font-bold tracking-tight text-slate-900">Trạng thái Đơn hàng</h3>
                <p className="text-xs text-slate-500">Phân bổ theo luồng xử lý</p>
              </div>

              <div className="my-4 space-y-2.5">
                {data.orderStatusBreakdown.map((item) => {
                  const totalOrders = Math.max(data.totalOrdersCount, 1);
                  const share = Math.round((item.count / totalOrders) * 100);
                  return (
                    <div
                      key={item.status}
                      className="rounded-xl border border-stone-200/80 bg-[#faf9f6] p-2.5 transition-colors hover:border-indigo-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge value={item.status} />
                        <span className="text-xs font-bold text-slate-900 num-tabular">
                          {formatShortVnd(item.amount)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-stone-200">
                          <AnimatedProgressBar percent={share} className="bg-indigo-600" />
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 num-tabular">{item.count} đơn</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-3 text-xs text-slate-600">
                Tổng giá trị đơn hàng hợp lệ đều được đối soát tự động khi chốt bảng lương.
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
