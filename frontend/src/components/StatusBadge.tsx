import { cn } from '../lib/utils';

type Tone = 'emerald' | 'blue' | 'amber' | 'rose' | 'neutral';

const TONE_CLASSES: Record<Tone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  blue: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  neutral: 'bg-stone-100 text-slate-700 border-stone-200',
};

const DOT_CLASSES: Record<Tone, string> = {
  emerald: 'bg-emerald-500',
  blue: 'bg-indigo-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  neutral: 'bg-slate-400',
};

const STATUS_TONE: Record<string, Tone> = {
  PAID: 'emerald',
  ACTIVE: 'emerald',
  PRESENT: 'emerald',
  LEAVE_APPROVED: 'emerald',
  ALLOWED: 'emerald',
  FINALIZED: 'blue',
  CONFIRMED: 'blue',
  NEW: 'blue',
  ADMIN: 'blue',
  HR: 'emerald',
  MANAGER: 'amber',
  CONTACTED: 'amber',
  LEAVE_REQUESTED: 'amber',
  PENDING_APPROVAL: 'amber',
  APPROVED: 'blue',
  CONVERTED: 'emerald',
  DRAFT: 'neutral',
  CLOSED: 'neutral',
  STAFF: 'neutral',
  CANCELLED: 'rose',
  INACTIVE: 'rose',
  ABSENT: 'rose',
  LEAVE_REJECTED: 'rose',
  REJECTED: 'rose',
  EXECUTED: 'rose',
  DENIED: 'rose',
};

const LIVE_PULSE_STATUSES = new Set(['NEW', 'LEAVE_REQUESTED', 'CONFIRMED', 'PENDING_APPROVAL', 'APPROVED']);

export function StatusBadge({ value, className }: { value: string; className?: string }) {
  const tone = STATUS_TONE[value] ?? 'neutral';
  const pulse = LIVE_PULSE_STATUSES.has(value);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide mono-num transition-colors duration-150',
        TONE_CLASSES[tone],
        className
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {pulse && (
          <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-75', DOT_CLASSES[tone])} />
        )}
        <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', DOT_CLASSES[tone])} />
      </span>
      {value}
    </span>
  );
}
