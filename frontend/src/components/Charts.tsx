import { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardSummary } from '../types';
import { formatShortVnd, formatVnd } from '../utils/format';
import { Card, SegmentedTabs } from './ui/Primitives';

const tooltipStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e7e5e4',
  borderRadius: 12,
  color: '#0f172a',
  fontSize: 12,
  boxShadow: '0 16px 36px -10px rgba(15,23,42,0.16)',
};

const DONUT_COLORS = ['#4f46e5', '#10b981', '#8b5cf6', '#f59e0b'];

export function HeroTrendChart({ data }: { data: DashboardSummary['monthlyTrend'] }) {
  const [mode, setMode] = useState<'ALL' | 'REV_PAY' | 'REV_TGT'>('ALL');

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-slate-900">
            Biến động Doanh thu, Chỉ tiêu &amp; Quỹ lương
          </h3>
          <p className="text-xs text-slate-500">Chuỗi số liệu tổng hợp theo tháng trong phạm vi quyền</p>
        </div>
        <SegmentedTabs
          value={mode}
          onChange={setMode}
          options={[
            { value: 'ALL', label: 'Tổng hợp' },
            { value: 'REV_PAY', label: 'Thu & Lương' },
            { value: 'REV_TGT', label: 'Thu & KPI' },
          ]}
        />
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer debounce={50}>
          <ComposedChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="heroRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="heroPayGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.24} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(15,23,42,0.06)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="periodMonth"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={(v) => formatShortVnd(Number(v))}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatVnd(Number(value ?? 0))} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#475569', paddingTop: 8 }} />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Doanh thu PAID"
              stroke="#4f46e5"
              strokeWidth={2.4}
              fill="url(#heroRevGrad)"
              isAnimationActive={false}
            />
            {mode !== 'REV_TGT' && (
              <Area
                type="monotone"
                dataKey="payrollCost"
                name="Quỹ lương"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#heroPayGrad)"
                isAnimationActive={false}
              />
            )}
            {mode !== 'REV_PAY' && (
              <Line
                type="monotone"
                dataKey="targetAmount"
                name="Chỉ tiêu KPI"
                stroke="#f59e0b"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 3.5, fill: '#f59e0b', strokeWidth: 0 }}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function RevenueDonutCard({
  departments,
  totalRevenue,
}: {
  departments: DashboardSummary['departmentPerformance'];
  totalRevenue: number;
}) {
  const nonZero = departments.filter((d) => d.revenue > 0);
  const chartData =
    nonZero.length > 0
      ? nonZero
      : [{ departmentName: 'Chưa phát sinh', revenue: 1, departmentCode: 'NONE', targetAmount: 0, employeeCount: 0 }];

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div>
        <h3 className="text-sm font-bold tracking-tight text-slate-900">Tỷ trọng Doanh thu Phòng ban</h3>
        <p className="text-xs text-slate-500">Đóng góp vào tổng doanh thu thực thu</p>
      </div>

      <div className="relative mx-auto my-2 h-[195px] w-full max-w-[220px]">
        <ResponsiveContainer debounce={50}>
          <PieChart>
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => (nonZero.length > 0 ? formatVnd(Number(value ?? 0)) : '0₫')}
            />
            <Pie
              data={chartData}
              dataKey="revenue"
              nameKey="departmentName"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={nonZero.length > 1 ? 4 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {chartData.map((entry, idx) => (
                <Cell
                  key={entry.departmentCode}
                  fill={nonZero.length > 0 ? DONUT_COLORS[idx % DONUT_COLORS.length] : 'rgba(15,23,42,0.08)'}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-slate-400">Tổng PAID</span>
          <span className="text-base font-bold text-slate-900 num-tabular">{formatShortVnd(totalRevenue)}</span>
        </div>
      </div>

      <div className="space-y-2 border-t border-stone-100 pt-3">
        {departments.map((dept, idx) => {
          const share = totalRevenue > 0 ? (dept.revenue / totalRevenue) * 100 : 0;
          return (
            <div key={dept.departmentCode} className="flex items-center justify-between text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      dept.revenue > 0 ? DONUT_COLORS[idx % DONUT_COLORS.length] : 'rgba(15,23,42,0.16)',
                  }}
                />
                <span className="truncate text-slate-600">{dept.departmentName}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2.5 num-tabular">
                <span className="text-slate-400">{share.toFixed(0)}%</span>
                <span className="font-semibold text-slate-900">{formatShortVnd(dept.revenue)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function DepartmentBarCard({ data }: { data: DashboardSummary['departmentPerformance'] }) {
  return (
    <Card className="h-full p-5">
      <div className="mb-4">
        <h3 className="text-sm font-bold tracking-tight text-slate-900">Doanh thu vs Chỉ tiêu Phòng ban</h3>
        <p className="text-xs text-slate-500">So sánh trực tiếp thực thu và mục tiêu được giao</p>
      </div>
      <div className="h-[220px] w-full">
        <ResponsiveContainer debounce={50}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={6}>
            <CartesianGrid stroke="rgba(15,23,42,0.06)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="departmentCode"
              interval={0}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={(v) => formatShortVnd(Number(v))}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: 'rgba(79,70,229,0.05)' }}
              formatter={(value) => formatVnd(Number(value ?? 0))}
            />
            <Bar dataKey="revenue" name="Doanh thu" fill="#4f46e5" radius={[5, 5, 0, 0]} barSize={20} isAnimationActive={false} />
            <Bar dataKey="targetAmount" name="Chỉ tiêu" fill="#e7e5e4" radius={[5, 5, 0, 0]} barSize={20} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
