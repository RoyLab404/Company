import {
  Command,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Target,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type FormEvent } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Button, FieldLabel, Input } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import { cn } from '../lib/utils';

import type { Role } from '../types';

interface NavItem {
  to: string;
  label: string;
  desc: string;
  icon: ComponentType<{ className?: string }>;
  roles?: Role[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const ROUTE_TITLES: Record<string, string> = {
  '/app': 'Tổng quan Kinh doanh & Nhân sự',
  '/app/orders': 'Đơn hàng & Khách hàng',
  '/app/products': 'Sản phẩm & Tồn kho',
  '/app/targets': 'Chỉ tiêu Doanh số',
  '/app/employees': 'Nhân sự & Chấm công',
  '/app/payrolls': 'Bảng lương & Hoa hồng',
  '/app/audit-logs': 'Nhật ký Kiểm toán & BOLA',
};

export function MainLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const guideKey = `onboarding_dismissed_${user?.userId ?? 'anon'}`;
  const [guideOpen, setGuideOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(guideKey) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      setGuideOpen(localStorage.getItem(guideKey) !== '1');
    } catch {
      setGuideOpen(true);
    }
  }, [guideKey]);

  const toggleGuide = (next: boolean) => {
    setGuideOpen(next);
    try {
      if (next) {
        localStorage.removeItem(guideKey);
      } else {
        localStorage.setItem(guideKey, '1');
      }
    } catch {
      // Ignore storage errors
    }
  };

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const rawGroups: NavGroup[] = [
    {
      title: 'Phân tích',
      items: [{ to: '/app', label: 'Tổng quan KPI', desc: 'Biểu đồ doanh số, chỉ tiêu và nhân sự', icon: LayoutDashboard }],
    },
    {
      title: 'Kinh doanh',
      items: [
        {
          to: '/app/orders',
          label: 'Đơn hàng & Khách hàng',
          desc: 'Quản lý hợp đồng và khách hàng',
          icon: ShoppingBag,
          roles: ['ADMIN', 'MANAGER', 'STAFF'],
        },
        {
          to: '/app/products',
          label: 'Sản phẩm & Kho',
          desc: 'Bảng giá niêm yết và tồn kho',
          icon: Package,
          roles: ['ADMIN', 'MANAGER', 'STAFF'],
        },
        { to: '/app/targets', label: 'Chỉ tiêu doanh số', desc: 'KPI cá nhân và tiến độ hoàn thành', icon: Target },
      ],
    },
    {
      title: 'Nhân sự',
      items: [
        { to: '/app/employees', label: 'Nhân sự & Chấm công', desc: 'Hồ sơ nhân viên, sa thải và nghỉ phép', icon: Users },
        { to: '/app/payrolls', label: 'Bảng lương & Hoa hồng', desc: 'Lương, hoa hồng PAID, BHXH, thuế TNCN', icon: Wallet },
      ],
    },
    {
      title: 'Bảo mật',
      items: [
        {
          to: '/app/audit-logs',
          label: 'Nhật ký bảo mật',
          desc: 'Theo dõi sự kiện BOLA/IDOR bị chặn',
          icon: ShieldAlert,
          roles: ['ADMIN'],
        },
      ],
    },
  ];

  const navGroups: NavGroup[] = rawGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || (user ? item.roles.includes(user.role) : false)),
    }))
    .filter((group) => group.items.length > 0);

  const flatItems = navGroups.flatMap((g) => g.items);
  const filteredCmd = [
    ...flatItems,
    {
      to: '__OPEN_GUIDE__',
      label: 'Mở hướng dẫn người dùng mới',
      desc: 'Xem lộ trình từng bước theo vai trò hiện tại',
      icon: Sparkles,
    },
  ].filter(
    (i) =>
      !cmdQuery.trim() ||
      i.label.toLowerCase().includes(cmdQuery.toLowerCase()) ||
      i.desc.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  const executeCmdItem = (item: (typeof filteredCmd)[number]) => {
    if (item.to === '__OPEN_GUIDE__') {
      toggleGuide(true);
      navigate('/app');
    } else {
      navigate(item.to);
    }
    setCmdOpen(false);
  };

  useLayoutEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdLoading(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      toast.success('Đã đổi mật khẩu và làm mới phiên');
      setPwdOpen(false);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể đổi mật khẩu');
    } finally {
      setPwdLoading(false);
    }
  };

  const initials = user?.username.slice(0, 2).toUpperCase() ?? 'US';
  const scopeLabel =
    user?.role === 'ADMIN'
      ? 'Toàn công ty'
      : user?.role === 'HR'
        ? 'Nhân sự & Lương toàn công ty'
        : user?.role === 'MANAGER'
          ? 'Cấp phòng ban'
          : 'Phạm vi cá nhân';

  const renderSidebar = (scope: 'desktop' | 'mobile') => (
    <div className="flex h-full flex-col justify-between bg-[#111319] text-slate-200">
      <div>
        <div className="flex h-14 items-center gap-3 border-b border-white/[0.08] px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white shadow-sm">
            CS
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white">
              Company<span className="text-indigo-400">.</span>
            </div>
            <div className="text-[11px] text-slate-400">Operations Suite</div>
          </div>
        </div>

        <LayoutGroup id={`nav-${scope}`}>
          <nav className="space-y-5 px-3 py-4">
            {navGroups.map((group) => (
              <div key={group.title}>
                <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.title}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/app'}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap',
                            isActive ? 'text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                layoutId={`sidebarActiveNav-${scope}`}
                                transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.7 }}
                                className="absolute inset-0 rounded-xl bg-indigo-600 shadow-[0_6px_18px_-6px_rgba(79,70,229,0.55)]"
                              />
                            )}
                            <Icon className="relative z-10 h-4 w-4 shrink-0" />
                            <span className="relative z-10">{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </LayoutGroup>
      </div>

      <div className="border-t border-white/[0.08] p-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#181b24] p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white mono-num">{user?.username}</div>
              <div className="text-[11px] text-slate-400">{scopeLabel}</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Đổi mật khẩu"
              onClick={() => setPwdOpen(true)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Đăng xuất"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#fbfaf8] text-slate-900">
      <aside className="hidden h-full w-64 shrink-0 overflow-y-auto border-r border-slate-900/10 bg-[#111319] lg:block">
        {renderSidebar('desktop')}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 h-full w-[min(18rem,84vw)] overflow-y-auto bg-[#111319] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-3.5 rounded-md p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebar('mobile')}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        ref={scrollContainerRef}
        className="flex min-w-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable]"
      >
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-stone-200/90 bg-white/95 px-3 sm:gap-4 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-lg p-1.5 text-slate-600 hover:bg-stone-100 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
              <span className="hidden sm:inline">Workspace</span>
              <span className="hidden sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900">
                {ROUTE_TITLES[location.pathname] ?? 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => {
                toggleGuide(!guideOpen);
                if (!guideOpen && location.pathname !== '/app') {
                  navigate('/app');
                }
              }}
              aria-label="Hướng dẫn"
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition sm:px-3 cursor-pointer',
                guideOpen
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600'
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hidden h-8 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 md:inline-flex cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Trang khách hàng</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCmdQuery('');
                setCmdOpen(true);
              }}
              className="hidden h-8 items-center gap-2 rounded-full border border-stone-200 bg-[#faf9f6] px-3 text-xs font-medium text-slate-600 transition hover:border-stone-300 hover:text-slate-900 sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Đi tới trang...</span>
              <kbd className="ml-1.5 inline-flex items-center gap-0.5 rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-500 mono-num">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 md:inline-block">
              BOLA Guard + RLS
            </span>
            {user && <StatusBadge value={user.role} />}
          </div>
        </header>

        <main
          key={location.pathname}
          className="animate-page-enter mx-auto w-full max-w-[1400px] flex-1 p-4 lg:p-6"
        >
          <Outlet context={{ guideOpen, dismissGuide: () => toggleGuide(false) }} />
        </main>
      </div>

      <Modal
        open={cmdOpen}
        title="Điều hướng nhanh"
        description="Tìm và chuyển nhanh tới màn hình nghiệp vụ"
        onClose={() => setCmdOpen(false)}
      >
        <div className="space-y-3">
          <Input
            autoFocus
            value={cmdQuery}
            onChange={(e) => {
              setCmdQuery(e.target.value);
              setCmdIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCmdIndex((i) => Math.min(i + 1, Math.max(filteredCmd.length - 1, 0)));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCmdIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && filteredCmd[cmdIndex]) {
                e.preventDefault();
                executeCmdItem(filteredCmd[cmdIndex]);
              }
            }}
            placeholder="Nhập tên trang hoặc lệnh nhanh (↑↓ chọn, Enter mở)..."
          />
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {filteredCmd.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === cmdIndex;
              return (
                <button
                  key={item.to}
                  type="button"
                  onMouseEnter={() => setCmdIndex(idx)}
                  onClick={() => executeCmdItem(item)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition cursor-pointer',
                    selected
                      ? 'border-indigo-200 bg-indigo-50/75'
                      : 'border-transparent hover:border-indigo-200 hover:bg-indigo-50/60'
                  )}
                >
                  <Icon className="h-4 w-4 text-indigo-600" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{item.label}</div>
                    <div className="text-xs text-slate-500">{item.desc}</div>
                  </div>
                </button>
              );
            })}
            {filteredCmd.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">Không tìm thấy trang phù hợp</div>
            )}
          </div>
        </div>
      </Modal>

      <Modal open={pwdOpen} title="Đổi mật khẩu tài khoản" onClose={() => setPwdOpen(false)}>
        <form onSubmit={handleChangePassword} className="space-y-3.5">
          <div>
            <FieldLabel>Mật khẩu hiện tại</FieldLabel>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel>Mật khẩu mới (tối thiểu 6 ký tự)</FieldLabel>
            <Input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPwdOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary" disabled={pwdLoading}>
              {pwdLoading ? 'Đang cập nhật...' : 'Xác nhận'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
