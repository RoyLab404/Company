import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { auditApi } from '../api/auditApi';
import { getSwrCache, setSwrCache } from '../api/swrCache';
import { StatusBadge } from '../components/StatusBadge';
import { Button, Card, MiniMetricTile, SegmentedTabs } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import type { AuditLog } from '../types';

export function AuditLogsPage() {
  const toast = useToast();
  const initialAudit = getSwrCache<{
    logs: AuditLog[];
    total: number;
    totalPages: number;
    deniedTotal: number;
    allowedTotal: number;
  }>('audit:ALL:0');
  const [logs, setLogs] = useState<AuditLog[]>(() => initialAudit?.logs ?? []);
  const [total, setTotal] = useState(() => initialAudit?.total ?? 0);
  const [totalPages, setTotalPages] = useState(() => initialAudit?.totalPages ?? 1);
  const [deniedTotal, setDeniedTotal] = useState(() => initialAudit?.deniedTotal ?? 0);
  const [allowedTotal, setAllowedTotal] = useState(() => initialAudit?.allowedTotal ?? 0);
  const [page, setPage] = useState(0);
  const [outcome, setOutcome] = useState<'ALL' | 'DENIED' | 'ALLOWED'>('ALL');
  const [loading, setLoading] = useState(() => !initialAudit);

  const loadLogs = async (targetPage = page) => {
    const key = `audit:${outcome}:${targetPage}`;
    const cached = getSwrCache<{
      logs: AuditLog[];
      total: number;
      totalPages: number;
      deniedTotal: number;
      allowedTotal: number;
    }>(key);
    if (cached) {
      setLogs(cached.logs);
      setTotal(cached.total);
      setTotalPages(cached.totalPages);
      setDeniedTotal(cached.deniedTotal);
      setAllowedTotal(cached.allowedTotal);
      setLoading(false);
    } else if (logs.length === 0) {
      setLoading(true);
    }
    try {
      const [res, deniedRes, allowedRes] = await Promise.all([
        auditApi.list({
          outcome: outcome === 'ALL' ? undefined : outcome,
          page: targetPage,
          size: 10,
        }),
        auditApi.list({ outcome: 'DENIED', page: 0, size: 1 }),
        auditApi.list({ outcome: 'ALLOWED', page: 0, size: 1 }),
      ]);
      const payload = {
        logs: res.content,
        total: res.page.totalElements,
        totalPages: Math.max(res.page.totalPages, 1),
        deniedTotal: deniedRes.page.totalElements,
        allowedTotal: allowedRes.page.totalElements,
      };
      setSwrCache(key, payload);
      setLogs(payload.logs);
      setTotal(payload.total);
      setTotalPages(payload.totalPages);
      setDeniedTotal(payload.deniedTotal);
      setAllowedTotal(payload.allowedTotal);
    } catch {
      if (!cached) toast.error('Không tải được nhật ký bảo mật');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(page);
  }, [outcome, page]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Nhật ký Kiểm toán &amp; Cảnh báo BOLA/IDOR
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Ghi nhận mọi thao tác nghiệp vụ nhạy cảm và các truy vấn vượt quyền bị chặn (DENIED)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <SegmentedTabs
            value={outcome}
            onChange={(val) => {
              setPage(0);
              setOutcome(val);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả' },
              { value: 'DENIED', label: 'Bị chặn (DENIED)' },
              { value: 'ALLOWED', label: 'Hợp lệ (ALLOWED)' },
            ]}
          />
          <Button variant="secondary" onClick={() => loadLogs(page)}>
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <MiniMetricTile label="Tổng sự kiện ghi nhận" value={`${deniedTotal + allowedTotal}`} hint="Lưu vết bất biến (REQUIRES_NEW)" />
        <MiniMetricTile label="Truy vấn BOLA bị chặn" value={`${deniedTotal}`} hint="Trả 403 & ghi nhật ký DENIED" />
        <MiniMetricTile label="Thao tác hợp lệ" value={`${allowedTotal}`} hint="Đăng nhập, duyệt đơn & chốt lương" />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Tài khoản</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Kết quả</th>
                <th className="px-4 py-3">Endpoint / Đối tượng</th>
                <th className="px-4 py-3">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/80">
              {logs.map((row) => (
                <tr
                  key={row.id}
                  className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                >
                  <td className="whitespace-nowrap px-4 py-3 mono-num text-xs text-slate-600">
                    {new Date(row.createdAt).toLocaleString('vi-VN')}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-medium text-slate-900">
                    {row.actorUsername || '-'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {row.actorRole ? <StatusBadge value={row.actorRole} /> : <span className="text-slate-400">-</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 mono-num text-xs text-slate-700">{row.action}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge value={row.outcome} />
                  </td>
                  <td className="px-4 py-3 mono-num text-xs text-slate-600">
                    {row.endpoint ? `${row.httpMethod} ${row.endpoint}` : `${row.resourceType} ${row.resourceId}`}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{row.detail}</td>
                </tr>
              ))}
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    Không có bản ghi nhật ký
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-4 py-3 text-xs text-slate-600">
          <span className="num-tabular">
            Tổng {total} bản ghi — Trang {page + 1}/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" />
              Trước
            </Button>
            <Button size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Sau
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
