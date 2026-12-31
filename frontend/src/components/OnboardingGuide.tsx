import { ArrowRight, Check, ChevronDown, ChevronUp, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import type { Role } from '../types';

interface QuestStep {
  id: string;
  title: string;
  desc: string;
  to: string;
  actionLabel: string;
}

const ROLE_QUESTS: Record<Role, { title: string; subtitle: string; steps: QuestStep[] }> = {
  ADMIN: {
    title: 'Lộ trình làm quen Giám Đốc Điều Hành',
    subtitle: '4 bước kiểm soát KPI toàn công ty, phê duyệt nhân sự và giám sát bảo mật BOLA.',
    steps: [
      {
        id: 'admin-kpi',
        title: 'Theo dõi tổng quan doanh thu & quỹ lương 6 tháng',
        desc: 'Kiểm tra biểu đồ xu hướng PAID và tỷ lệ hoàn thành chỉ tiêu các phòng ban.',
        to: '/app',
        actionLabel: 'Xem KPI',
      },
      {
        id: 'admin-term',
        title: 'Duyệt đề xuất sa thải từ Trưởng phòng',
        desc: 'Mở tab Hồ sơ sa thải để phê duyệt hoặc lập hồ sơ chuyển xuống phòng HR.',
        to: '/app/employees',
        actionLabel: 'Hồ sơ sa thải',
      },
      {
        id: 'admin-prod',
        title: 'Quản trị bảng giá & tồn kho sản phẩm',
        desc: 'Cập nhật giá niêm yết và tồn kho đồng bộ trực tiếp ra trang khách hàng.',
        to: '/app/products',
        actionLabel: 'Sản phẩm',
      },
      {
        id: 'admin-audit',
        title: 'Kiểm toán truy cập vượt quyền BOLA/IDOR',
        desc: 'Theo dõi nhật ký DENIED và mọi thay đổi dữ liệu nhạy cảm bất biến.',
        to: '/app/audit-logs',
        actionLabel: 'Audit Logs',
      },
    ],
  },
  HR: {
    title: 'Lộ trình vận hành Phòng Nhân Sự (HR)',
    subtitle: '4 bước quản lý hồ sơ nhân viên, tính lương bảo hiểm và thực thi quyết định sa thải.',
    steps: [
      {
        id: 'hr-emp',
        title: 'Kiểm tra danh sách nhân viên & cơ cấu phòng ban',
        desc: 'Tạo hồ sơ nhân viên mới, điều chỉnh lương cơ bản và cấp tài khoản nội bộ.',
        to: '/app/employees',
        actionLabel: 'Nhân sự',
      },
      {
        id: 'hr-leave',
        title: 'Duyệt chấm công & đơn xin nghỉ phép',
        desc: 'Xử lý các đơn LEAVE_REQUESTED để tự động tổng hợp ngày công chuẩn.',
        to: '/app/employees',
        actionLabel: 'Chấm công',
      },
      {
        id: 'hr-payroll',
        title: 'Tính lương tháng, BHXH 10.5% & xuất PDF',
        desc: 'Chạy tính lương tự động theo hoa hồng PAID, chốt và chuyển trạng thái chi trả.',
        to: '/app/payrolls',
        actionLabel: 'Bảng lương',
      },
      {
        id: 'hr-term',
        title: 'Thực thi hồ sơ sa thải đã được Giám Đốc duyệt',
        desc: 'Chuyển trạng thái nhân sự sang INACTIVE và khóa tài khoản đăng nhập liên kết.',
        to: '/app/employees',
        actionLabel: 'Thực thi sa thải',
      },
    ],
  },
  MANAGER: {
    title: 'Lộ trình Trưởng Phòng Kinh Doanh',
    subtitle: '4 bước điều phối doanh số phòng ban, duyệt đơn hàng và đề xuất nhân sự.',
    steps: [
      {
        id: 'mgr-kpi',
        title: 'Theo dõi tiến độ KPI phòng ban trực thuộc',
        desc: 'Xem thứ hạng nhân viên trong phòng và tỷ lệ hoàn thành mục tiêu tháng.',
        to: '/app',
        actionLabel: 'Tổng quan',
      },
      {
        id: 'mgr-orders',
        title: 'Xử lý báo giá & xác nhận thanh toán đơn hàng',
        desc: 'Chuyển yêu cầu từ trang khách hàng thành đơn và xác nhận PAID để tính hoa hồng.',
        to: '/app/orders',
        actionLabel: 'Đơn hàng',
      },
      {
        id: 'mgr-targets',
        title: 'Phân bổ chỉ tiêu doanh số theo kỳ',
        desc: 'Thiết lập target hàng tháng cho từng chuyên viên trong phòng ban.',
        to: '/app/targets',
        actionLabel: 'Chỉ tiêu',
      },
      {
        id: 'mgr-term',
        title: 'Lập hồ sơ đề xuất sa thải gửi Giám Đốc',
        desc: 'Gửi đề xuất kèm lý do và ngày hiệu lực lên CEO phê duyệt trước khi HR xử lý.',
        to: '/app/employees',
        actionLabel: 'Đề xuất sa thải',
      },
    ],
  },
  STAFF: {
    title: 'Lộ trình Chuyên Viên Kinh Doanh',
    subtitle: '3 bước quản lý khách hàng phụ trách, chấm công và theo dõi thu nhập hàng tháng.',
    steps: [
      {
        id: 'stf-orders',
        title: 'Chăm sóc khách hàng & lập đơn hàng mới',
        desc: 'Tạo đơn DRAFT/CONFIRMED từ danh mục giá chuẩn cho khách hàng phụ trách.',
        to: '/app/orders',
        actionLabel: 'Đơn hàng',
      },
      {
        id: 'stf-att',
        title: 'Chấm công hàng ngày hoặc gửi đơn nghỉ phép',
        desc: 'Ghi nhận ngày công và số giờ làm để tính đúng lương tháng.',
        to: '/app/employees',
        actionLabel: 'Chấm công',
      },
      {
        id: 'stf-pay',
        title: 'Kiểm tra KPI cá nhân & tải phiếu lương PDF',
        desc: 'Xem chi tiết lương cứng, hoa hồng PAID, khấu trừ BHXH và thuế TNCN.',
        to: '/app/payrolls',
        actionLabel: 'Phiếu lương',
      },
    ],
  },
};

export function OnboardingGuide({
  userId,
  role,
  open,
  onDismiss,
}: {
  userId?: string;
  role?: Role;
  open: boolean;
  onDismiss: () => void;
}) {
  const navigate = useNavigate();
  const safeRole: Role = role ?? 'STAFF';
  const config = ROLE_QUESTS[safeRole];
  const storageKey = `onboarding_done_${userId ?? 'anon'}`;

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setCompletedIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setCompletedIds([]);
    }
  }, [storageKey]);

  const persist = (next: string[]) => {
    setCompletedIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const toggleStep = (stepId: string) => {
    persist(
      completedIds.includes(stepId)
        ? completedIds.filter((id) => id !== stepId)
        : [...completedIds, stepId]
    );
  };

  const handleGoStep = (step: QuestStep) => {
    if (!completedIds.includes(step.id)) {
      persist([...completedIds, step.id]);
    }
    navigate(step.to);
  };

  if (!open) return null;

  const doneCount = config.steps.filter((s) => completedIds.includes(s.id)).length;
  const totalCount = config.steps.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const allDone = doneCount === totalCount;

  return (
    <div className="animate-panel-enter overflow-hidden rounded-2xl border border-indigo-200/80 bg-white shadow-[0_10px_28px_-14px_rgba(79,70,229,0.16)]">
      {/* Top Progress Header (Duolingo milestone cue + Notion clean banner) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
              allDone ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
            )}
          >
            {allDone ? <Trophy className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-slate-900">{config.title}</span>
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[11px] font-bold mono-num',
                  allDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                )}
              >
                {doneCount}/{totalCount} bước · {pct}%
              </span>
            </div>
            <p className="text-xs text-slate-500">{config.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {doneCount > 0 && (
            <button
              type="button"
              onClick={() => persist([])}
              title="Đặt lại tiến độ"
              className="inline-flex h-7 items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 text-[11px] font-medium text-slate-600 transition hover:border-stone-300 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Đặt lại
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 text-[11px] font-medium text-slate-600 transition hover:border-stone-300 hover:text-slate-900 cursor-pointer"
          >
            {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            <span>{collapsed ? 'Mở rộng' : 'Thu gọn'}</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng hướng dẫn"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Slim Apple/Duolingo progress bar */}
      <div className="h-1 w-full bg-stone-100">
        <div
          style={{ transform: `scaleX(${pct / 100})` }}
          className={cn(
            'h-full origin-left transition-transform duration-300 ease-out',
            allDone ? 'bg-emerald-500' : 'bg-indigo-600'
          )}
        />
      </div>

      {!collapsed && (
        <div className="grid gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {config.steps.map((step, idx) => {
            const done = completedIds.includes(step.id);
            return (
              <div
                key={step.id}
                className={cn(
                  'group flex flex-col justify-between rounded-xl border p-3.5 transition-[border-color,background-color,transform] duration-150',
                  done
                    ? 'border-emerald-200/90 bg-emerald-50/40'
                    : 'border-stone-200 bg-[#faf9f6] hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-white'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleStep(step.id)}
                      className={cn(
                        'inline-flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold transition-colors cursor-pointer mono-num',
                        done
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-stone-300 bg-white text-slate-500 hover:border-indigo-500 hover:text-indigo-600'
                      )}
                      title={done ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
                    >
                      {done ? <Check className="h-3 w-3" /> : idx + 1}
                    </button>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mono-num">
                      Bước 0{idx + 1}
                    </span>
                  </div>

                  <div
                    className={cn(
                      'mt-2.5 text-xs font-bold leading-snug',
                      done ? 'text-emerald-900 line-through decoration-emerald-400' : 'text-slate-900'
                    )}
                  >
                    {step.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{step.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleGoStep(step)}
                  className={cn(
                    'mt-3 inline-flex w-fit items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer',
                    done ? 'text-emerald-700 hover:text-emerald-800' : 'text-indigo-600 hover:text-indigo-700'
                  )}
                >
                  <span>{done ? 'Xem lại' : step.actionLabel}</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
