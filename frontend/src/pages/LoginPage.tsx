import { ArrowRight, Database, Lock, ShieldCheck, User, Workflow } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button, Card, FieldLabel, Input } from '../components/ui/Primitives';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate('/app');
    } catch {
      setError('Sai tên đăng nhập hoặc mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#fbfaf8] text-slate-900">
      {/* Left Deep Obsidian Contrast Panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-[#111319] p-10 text-white lg:flex">
        <motion.div
          animate={{ y: [0, -18, 0], opacity: [0.3, 0.45, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.55), transparent 70%)' }}
        />
        <motion.div
          animate={{ y: [0, 16, 0], opacity: [0.18, 0.3, 0.18] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.4), transparent 70%)' }}
        />

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10"
        >
          <Link to="/" className="group flex w-fit items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-md transition-transform group-hover:scale-105">
              CS
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">
                Company<span className="text-indigo-400">.</span>
              </div>
              <div className="text-[11px] text-slate-400">Enterprise Operations Portal</div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-lg space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
            Cổng Điều hành Nội bộ • Bảo mật Đa tầng
          </div>
          <h2 className="text-3xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-4xl">
            Điều hành Doanh số &amp; Nhân sự trên một nền tảng kiểm soát chặt quyền truy cập.
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Liên kết trực tiếp đơn hàng đã thanh toán sang hoa hồng và bảng lương nhân viên, đồng thời khóa chặt truy
            cập chéo giữa các phòng ban ở cả tầng ứng dụng lẫn cơ sở dữ liệu.
          </p>

          <div className="grid gap-3 pt-2">
            <motion.div
              whileHover={{ x: 4 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-[#181b24]/90 p-4 transition-colors hover:border-indigo-400/40"
            >
              <Workflow className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
              <div>
                <div className="text-xs font-semibold text-white">Sales-to-Payroll Automation</div>
                <div className="mt-0.5 text-xs text-slate-400">
                  Đơn hàng PAID tự động cộng dồn vào doanh thu và tính hoa hồng kỳ lương.
                </div>
              </div>
            </motion.div>
            <motion.div
              whileHover={{ x: 4 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-[#181b24]/90 p-4 transition-colors hover:border-emerald-400/40"
            >
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <div className="text-xs font-semibold text-white">Kiểm soát Truy cập Đa tầng</div>
                <div className="mt-0.5 text-xs text-slate-400">
                  Phân tách chặt dữ liệu theo vai trò, phòng ban và danh sách phụ trách.
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
          <span>Company Suite • Enterprise Operations &amp; Security Architecture</span>
        </div>
      </div>

      {/* Right Light Login Column */}
      <div className="relative flex flex-1 items-center justify-center bg-[#fbfaf8] p-6">
        <div className="hero-light-grid pointer-events-none absolute inset-0" />
        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-[430px]"
        >
          <Card className="rounded-3xl p-8 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.1)]">
            <div className="mb-6">
              <div className="mb-3 flex items-center gap-2 lg:hidden">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-[11px] font-bold text-white">
                  CS
                </span>
                <span className="text-sm font-bold text-slate-900">
                  Company<span className="text-indigo-600">.</span>
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Đăng nhập hệ thống</h1>
              <p className="mt-1 text-xs text-slate-500">Sử dụng tài khoản nhân sự được cấp quyền truy cập nội bộ</p>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <FieldLabel>Tên đăng nhập</FieldLabel>
                <div className="group relative">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nhập tên đăng nhập nội bộ"
                    className="h-10 pl-9"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Mật khẩu</FieldLabel>
                <div className="group relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-600" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 pl-9"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button type="submit" variant="primary" className="group h-10 w-full text-sm" disabled={loading}>
                <span>{loading ? 'Đang xác thực...' : 'Đăng nhập'}</span>
                {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
              </Button>
            </form>

            <div className="mt-6 border-t border-stone-200 pt-5">
              <div className="rounded-2xl border border-stone-200 bg-[#faf9f6] px-4 py-3 text-[11px] leading-relaxed text-slate-600">
                Phiên làm việc được bảo vệ bằng JWT HttpOnly Cookie, chống CSRF và kiểm soát phạm vi dữ liệu đa tầng.
                Liên hệ quản trị viên hệ thống nếu cần cấp mới hoặc khôi phục tài khoản.
              </div>
              <div className="mt-4 text-center">
                <Link to="/" className="text-xs font-medium text-slate-600 transition hover:text-indigo-600">
                  ← Quay lại trang sản phẩm dành cho khách hàng
                </Link>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
