import { TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '../lib/utils';

export function DeltaBadge({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold num-tabular',
        up
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-rose-200 bg-rose-50 text-rose-700'
      )}
    >
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? '+' : ''}
      {value.toFixed(1)}%
    </span>
  );
}

export function Sparkline({
  data,
  type = 'area',
  color = '#4f46e5',
  idSuffix = '1',
}: {
  data: number[];
  type?: 'area' | 'bar';
  color?: string;
  idSuffix?: string;
}) {
  const safe = data.length > 0 ? data : [0, 0];
  const points = safe.map((v, i) => ({
    i,
    v,
    past: i < safe.length - 1 ? v : 0,
    now: i === safe.length - 1 ? v : 0,
  }));

  return (
    <div className="h-11 w-28 shrink-0">
      <ResponsiveContainer debounce={50}>
        {type === 'bar' ? (
          <BarChart data={points} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <Bar dataKey="past" stackId="s" fill={color} fillOpacity={0.3} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="now" stackId="s" fill={color} radius={[2, 2, 0, 0]} isAnimationActive={false} />
          </BarChart>
        ) : (
          <AreaChart data={points} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
            <defs>
              <linearGradient id={`spark-${idSuffix}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="v"
              stroke={color}
              strokeWidth={2}
              fill={`url(#spark-${idSuffix})`}
              isAnimationActive={false}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function GoalRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const ringData = [
    { name: 'achieved', value: clamped },
    { name: 'remaining', value: Math.max(0, 100 - clamped) },
  ];

  return (
    <div className="relative h-20 w-20 shrink-0">
      <ResponsiveContainer debounce={50}>
        <PieChart>
          <Pie
            data={ringData}
            dataKey="value"
            innerRadius={27}
            outerRadius={36}
            startAngle={90}
            endAngle={-270}
            stroke="none"
            isAnimationActive={false}
          >
            <Cell fill={clamped >= 80 ? '#059669' : '#4f46e5'} />
            <Cell fill="rgba(15,23,42,0.08)" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-900 num-tabular">
        {percent.toFixed(0)}%
      </div>
    </div>
  );
}
