import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'relative rounded-2xl border border-stone-200/90 bg-white shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)] transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-indigo-200/90 hover:shadow-[0_14px_30px_-16px_rgba(79,70,229,0.14)]',
        className
      )}
    >
      {children}
    </div>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';
  size?: 'sm' | 'md';
  children?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 border border-transparent font-semibold shadow-sm',
    secondary: 'bg-white text-slate-700 hover:bg-stone-50 hover:text-slate-900 border border-stone-200/90 font-medium',
    ghost: 'bg-transparent text-slate-600 hover:bg-stone-100 hover:text-slate-900 border border-transparent font-medium',
    success: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-medium',
    danger: 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 font-medium',
  };
  const sizes = {
    sm: 'h-7 px-3 text-xs rounded-full',
    md: 'h-9 px-4 text-xs rounded-full',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out hover:-translate-y-px active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'h-9 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:border-indigo-500 focus:bg-white focus:shadow-[0_4px_16px_-6px_rgba(79,70,229,0.22)] focus:ring-2 focus:ring-indigo-500/15',
        className
      )}
    />
  );
}

interface ParsedOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

function parseOptionChildren(children: ReactNode): ParsedOption[] {
  const result: ParsedOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === 'option') {
      const el = child as ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>;
      const rawVal = el.props.value ?? (typeof el.props.children === 'string' ? el.props.children : '');
      result.push({
        value: String(rawVal),
        label: el.props.children,
        disabled: el.props.disabled,
      });
    } else if (child.props && typeof child.props === 'object' && 'children' in child.props) {
      result.push(...parseOptionChildren((child.props as { children?: ReactNode }).children));
    }
  });
  return result;
}

export function Select({ className, children, value, defaultValue, onChange, disabled }: SelectHTMLAttributes<HTMLSelectElement>) {
  const options = useMemo(() => parseOptionChildren(children), [children]);
  const [open, setOpen] = useState(false);
  const [internalVal, setInternalVal] = useState<string>(
    defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ''
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    width: 160,
    flipUp: false,
  });

  const currentVal = value !== undefined ? String(value) : internalVal;
  const selectedOpt = options.find((o) => o.value === currentVal) ?? options[0];

  const updateCoords = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < 220 && rect.top > 220;
    setCoords({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 160),
      flipUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updateCoords();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => updateCoords();
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  const handleSelect = (optValue: string) => {
    if (value === undefined) {
      setInternalVal(optValue);
    }
    onChange?.({
      target: { value: optValue },
      currentTarget: { value: optValue },
    } as ChangeEvent<HTMLSelectElement>);
    setOpen(false);
  };

  return (
    <>
      <motion.button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        whileTap={{ scale: 0.985 }}
        onClick={() => {
          if (!open) updateCoords();
          setOpen((v) => !v);
        }}
        className={cn(
          'inline-flex h-9 items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm transition-all duration-200 outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
          open
            ? 'border-indigo-500 bg-white text-slate-900 shadow-[0_4px_16px_-6px_rgba(79,70,229,0.22)] ring-2 ring-indigo-500/15'
            : 'border-stone-200 bg-[#faf9f6] text-slate-800 hover:border-stone-300 hover:bg-white',
          className
        )}
      >
        <span className="truncate">{selectedOpt?.label ?? ''}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          className="inline-flex shrink-0"
        >
          <ChevronDown className={cn('h-3.5 w-3.5', open ? 'text-indigo-600' : 'text-slate-500')} />
        </motion.span>
      </motion.button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                style={{
                  position: 'fixed',
                  left: coords.left,
                  width: coords.width,
                  ...(coords.flipUp ? { bottom: window.innerHeight - coords.top } : { top: coords.top }),
                }}
                className="z-[9999] max-h-60 overflow-y-auto rounded-2xl border border-stone-200 bg-white p-1.5 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.18)]"
              >
                {options.map((opt) => {
                  const active = opt.value === currentVal;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => handleSelect(opt.value)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer disabled:opacity-45',
                        active ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-700 hover:bg-stone-100'
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="mb-1.5 block text-xs font-semibold text-slate-700">{children}</label>;
}

const WEEKDAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function parseIsoDate(iso?: string): { year: number; month: number; day: number } | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder = 'Chọn ngày...',
  className,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  const parsed = parseIsoDate(value);
  const now = new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState<number>(parsed?.year ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(parsed?.month ?? now.getMonth());
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    flipUp: false,
  });

  useEffect(() => {
    if (open && parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  }, [open, value]);

  const updateCoords = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < 330 && rect.top > 330;
    const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - 300));
    setCoords({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left: clampedLeft,
      flipUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updateCoords();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => updateCoords();
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const leadingEmpty = (firstDayOfMonth + 6) % 7; // Monday-first offset
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells: Array<{ year: number; month: number; day: number; outside: boolean }> = [];
  for (let i = leadingEmpty - 1; i >= 0; i--) {
    const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
    const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
    cells.push({ year: prevY, month: prevM, day: daysInPrevMonth - i, outside: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ year: viewYear, month: viewMonth, day: d, outside: false });
  }
  const trailingCount = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= trailingCount; d++) {
    const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
    const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
    cells.push({ year: nextY, month: nextM, day: d, outside: true });
  }

  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  const displayLabel = parsed
    ? `${String(parsed.day).padStart(2, '0')}/${String(parsed.month + 1).padStart(2, '0')}/${parsed.year}`
    : placeholder;

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const isDisabledDay = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!open) updateCoords();
          setOpen((v) => !v);
        }}
        className={cn(
          'inline-flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm transition-all duration-150 outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
          open
            ? 'border-indigo-500 bg-white text-slate-900 shadow-[0_4px_16px_-6px_rgba(79,70,229,0.22)] ring-2 ring-indigo-500/15'
            : 'border-stone-200 bg-[#faf9f6] text-slate-900 hover:border-stone-300 hover:bg-white',
          !parsed && 'text-slate-400',
          className
        )}
      >
        <span className="truncate mono-num text-[13px]">{displayLabel}</span>
        <Calendar className={cn('h-3.5 w-3.5 shrink-0', open ? 'text-indigo-600' : 'text-slate-500')} />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={popRef}
                initial={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipUp ? 6 : -6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                style={{
                  position: 'fixed',
                  left: coords.left,
                  ...(coords.flipUp ? { bottom: window.innerHeight - coords.top } : { top: coords.top }),
                }}
                className="z-[9999] w-72 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.22)]"
              >
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Tháng trước"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-stone-200 text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <div className="text-xs font-bold text-slate-900">
                    Tháng {viewMonth + 1}, <span className="mono-num">{viewYear}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Tháng sau"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-stone-200 text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {WEEKDAYS_VI.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1 text-center">
                  {cells.map((c) => {
                    const iso = toIsoDate(c.year, c.month, c.day);
                    const isSelected = iso === value;
                    const isToday = iso === todayIso;
                    const off = isDisabledDay(iso);
                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={off}
                        onClick={() => {
                          onChange(iso);
                          setOpen(false);
                        }}
                        className={cn(
                          'mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs mono-num transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30',
                          isSelected
                            ? 'bg-indigo-600 font-bold text-white shadow-xs'
                            : isToday
                              ? 'border border-indigo-300 bg-indigo-50/70 font-semibold text-indigo-700 hover:bg-indigo-100'
                              : c.outside
                                ? 'text-slate-300 hover:bg-stone-100 hover:text-slate-600'
                                : 'text-slate-700 hover:bg-stone-100 hover:text-slate-900'
                        )}
                      >
                        {c.day}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-[11px]">
                  <button
                    type="button"
                    disabled={isDisabledDay(todayIso)}
                    onClick={() => {
                      onChange(todayIso);
                      setViewYear(now.getFullYear());
                      setViewMonth(now.getMonth());
                      setOpen(false);
                    }}
                    className="rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-40 cursor-pointer"
                  >
                    Hôm nay
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-full px-2.5 py-1 font-medium text-slate-500 transition hover:bg-stone-100 hover:text-slate-800 cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (val: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  const layoutGroupId = useId();
  return (
    <div className="no-scrollbar max-w-full overflow-x-auto">
      <div className="inline-flex min-w-max rounded-full border border-stone-200/90 bg-[#f3f1eb] p-1">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={cn(
                'relative rounded-full px-3.5 py-1 text-xs font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap',
                active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {active && (
                <motion.span
                  layoutId={`seg-pill-${layoutGroupId}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-white shadow-xs"
                />
              )}
              <span className="relative z-10">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MiniMetricTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="px-4 py-3.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 num-tabular">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </Card>
  );
}
