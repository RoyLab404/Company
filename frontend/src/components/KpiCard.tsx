import type { ReactNode } from 'react';
import { Card } from './ui/Primitives';

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  icon: ReactNode;
  badge?: ReactNode;
}

export function KpiCard({ label, value, sublabel, icon, badge }: KpiCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-[#faf9f6] text-slate-600">
          {icon}
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <div className="mono-num text-2xl font-bold tracking-tight text-slate-900">{value}</div>
        {badge}
      </div>

      {sublabel && <div className="mt-2 text-xs text-slate-500">{sublabel}</div>}
    </Card>
  );
}
