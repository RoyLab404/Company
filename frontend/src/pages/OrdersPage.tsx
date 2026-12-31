import { ArrowUpRight, ChevronLeft, ChevronRight, Download, Eye, Plus, Search, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { salesApi } from '../api/salesApi';
import { getSwrCache, setSwrCache } from '../api/swrCache';
import { useAuth } from '../auth/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Button, Card, DatePicker, FieldLabel, Input, MiniMetricTile, SegmentedTabs, Select } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import type { Customer, InquiryStatus, OrderStatus, Product, ProductInquiry, SalesOrder } from '../types';
import { formatVnd } from '../utils/format';

export function OrdersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManageInquiries = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const initialOrdersCache = getSwrCache<{
    orders: SalesOrder[];
    totalOrders: number;
    totalPages: number;
    allOrdersSummary: SalesOrder[];
    customers: Customer[];
    products: Product[];
    inquiries: ProductInquiry[];
  }>('orders:0:ALL:ALL:');

  const [tab, setTab] = useState<'orders' | 'customers' | 'inquiries'>('orders');
  const [orders, setOrders] = useState<SalesOrder[]>(() => initialOrdersCache?.orders ?? []);
  const [allOrdersSummary, setAllOrdersSummary] = useState<SalesOrder[]>(() => initialOrdersCache?.allOrdersSummary ?? []);
  const [customers, setCustomers] = useState<Customer[]>(() => initialOrdersCache?.customers ?? []);
  const [products, setProducts] = useState<Product[]>(() => initialOrdersCache?.products ?? []);
  const [inquiries, setInquiries] = useState<ProductInquiry[]>(() => initialOrdersCache?.inquiries ?? []);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalOrders, setTotalOrders] = useState(() => initialOrdersCache?.totalOrders ?? 0);
  const [totalPages, setTotalPages] = useState(() => initialOrdersCache?.totalPages ?? 1);
  const [loading, setLoading] = useState(() => !initialOrdersCache);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<SalesOrder | null>(null);
  const [convertingInquiryId, setConvertingInquiryId] = useState<string | null>(null);

  const [customerId, setCustomerId] = useState(() => initialOrdersCache?.customers[0]?.id ?? '');
  const [orderDate, setOrderDate] = useState('2026-12-30');
  const [note, setNote] = useState('');
  const [orderItems, setOrderItems] = useState<Array<{ productId: string; quantity: number }>>(() =>
    initialOrdersCache?.products[0] ? [{ productId: initialOrdersCache.products[0].id, quantity: 1 }] : []
  );

  const [custName, setCustName] = useState('');
  const [custCompany, setCustCompany] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');

  const loadData = async (targetPage = page) => {
    const cacheKey = `orders:${targetPage}:${statusFilter}:${periodFilter}:${search.trim()}`;
    const cached = getSwrCache<{
      orders: SalesOrder[];
      totalOrders: number;
      totalPages: number;
      allOrdersSummary: SalesOrder[];
      customers: Customer[];
      products: Product[];
      inquiries: ProductInquiry[];
    }>(cacheKey);
    if (cached) {
      setOrders(cached.orders);
      setTotalOrders(cached.totalOrders);
      setTotalPages(cached.totalPages);
      setAllOrdersSummary(cached.allOrdersSummary);
      setCustomers(cached.customers);
      setProducts(cached.products);
      setInquiries(cached.inquiries);
      setLoading(false);
    } else if (orders.length === 0) {
      setLoading(true);
    }
    try {
      const statusParam = statusFilter !== 'ALL' ? (statusFilter as OrderStatus) : undefined;
      const periodParam = periodFilter !== 'ALL' ? periodFilter : undefined;
      const [paged, summaryList, cust, prod, inqList] = await Promise.all([
        salesApi.searchOrders({
          q: search.trim() || undefined,
          status: statusParam,
          periodMonth: periodParam,
          page: targetPage,
          size: 10,
        }),
        salesApi.listOrders({ periodMonth: periodParam }),
        salesApi.listCustomers(),
        salesApi.listProducts(),
        canManageInquiries ? salesApi.listInquiries() : Promise.resolve([]),
      ]);
      const payload = {
        orders: paged.content,
        totalOrders: paged.page.totalElements,
        totalPages: Math.max(paged.page.totalPages, 1),
        allOrdersSummary: summaryList,
        customers: cust,
        products: prod,
        inquiries: inqList,
      };
      setSwrCache(cacheKey, payload);
      setOrders(payload.orders);
      setTotalOrders(payload.totalOrders);
      setTotalPages(payload.totalPages);
      setAllOrdersSummary(payload.allOrdersSummary);
      setCustomers(payload.customers);
      setProducts(payload.products);
      setInquiries(payload.inquiries);

      if (cust.length > 0 && !customerId) {
        setCustomerId(cust[0].id);
      }
      if (prod.length > 0 && orderItems.length === 0) {
        setOrderItems([{ productId: prod[0].id, quantity: 1 }]);
      }
    } catch {
      if (!cached) toast.error('Không tải được danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
  }, [statusFilter, periodFilter, page]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadData(0);
  };

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (orderItems.length === 0) {
      toast.error('Chọn ít nhất 1 sản phẩm');
      return;
    }
    try {
      await salesApi.createOrder({
        customerId,
        orderDate,
        note: note || undefined,
        items: orderItems,
      });
      if (convertingInquiryId) {
        await salesApi.updateInquiryStatus(convertingInquiryId, 'CONVERTED');
        setConvertingInquiryId(null);
      }
      toast.success('Đã tạo đơn hàng mới và cập nhật tồn kho');
      setOrderModalOpen(false);
      setNote('');
      loadData(0);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể tạo đơn hàng');
    }
  };

  const handleCreateCustomer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await salesApi.createCustomer({
        name: custName,
        companyName: custCompany || undefined,
        email: custEmail || undefined,
        phone: custPhone || undefined,
      });
      toast.success('Đã thêm khách hàng');
      setCustomerModalOpen(false);
      setCustName('');
      setCustCompany('');
      setCustEmail('');
      setCustPhone('');
      loadData(page);
    } catch {
      toast.error('Không thể thêm khách hàng');
    }
  };

  const handleStatusChange = async (id: string, status: OrderStatus) => {
    try {
      await salesApi.updateOrderStatus(id, status);
      toast.success(`Đã chuyển trạng thái đơn sang ${status}`);
      loadData(page);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Thao tác bị từ chối');
    }
  };

  const handleInquiryStatusChange = async (id: string, status: InquiryStatus) => {
    try {
      await salesApi.updateInquiryStatus(id, status);
      toast.success(`Đã cập nhật trạng thái báo giá sang ${status}`);
      loadData(page);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể cập nhật yêu cầu báo giá');
    }
  };

  const handleConvertInquiryToOrder = async (inq: ProductInquiry) => {
    try {
      let targetCust = customers.find(
        (c) =>
          (c.email && c.email.toLowerCase() === inq.email.toLowerCase()) ||
          c.name.toLowerCase() === inq.customerName.toLowerCase()
      );
      if (!targetCust) {
        targetCust = await salesApi.createCustomer({
          name: inq.customerName,
          companyName: inq.companyName || undefined,
          email: inq.email,
          phone: inq.phone,
        });
        setCustomers((prev) => [...prev, targetCust!]);
      }

      const parsedItems: Array<{ productId: string; quantity: number }> = [];
      for (const rawPart of inq.itemsSummary.split(',')) {
        const match = rawPart.trim().match(/^(.+?)\s+x(\d+)$/i);
        if (!match) continue;
        const prodName = match[1].trim().toLowerCase();
        const qty = Math.max(1, Number(match[2]));
        const matchedProd = products.find((p) => p.name.toLowerCase() === prodName);
        if (matchedProd) {
          parsedItems.push({ productId: matchedProd.id, quantity: qty });
        }
      }
      if (parsedItems.length === 0 && products[0]) {
        parsedItems.push({ productId: products[0].id, quantity: 1 });
      }

      setCustomerId(targetCust.id);
      setOrderItems(parsedItems);
      setNote(`Từ báo giá ${inq.inquiryCode}${inq.note ? ` — ${inq.note}` : ''}`);
      setConvertingInquiryId(inq.id);
      setOrderModalOpen(true);
    } catch {
      toast.error('Không thể chuẩn bị đơn hàng từ yêu cầu báo giá');
    }
  };

  const handleExport = async () => {
    try {
      await salesApi.exportOrdersExcel({
        status: statusFilter !== 'ALL' ? (statusFilter as OrderStatus) : undefined,
        periodMonth: periodFilter !== 'ALL' ? periodFilter : undefined,
      });
      toast.success('Đã xuất tệp Excel danh sách đơn hàng');
    } catch {
      toast.error('Xuất Excel thất bại');
    }
  };

  const previewTotal = orderItems.reduce((sum, item) => {
    const p = products.find((x) => x.id === item.productId);
    return sum + (p ? p.unitPrice * item.quantity : 0);
  }, 0);

  const paidOrders = allOrdersSummary.filter((o) => o.status === 'PAID');
  const confirmedOrders = allOrdersSummary.filter((o) => o.status === 'CONFIRMED');
  const paidSum = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const confirmedSum = confirmedOrders.reduce((s, o) => s + o.totalAmount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Quản lý Đơn hàng &amp; Khách hàng
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Phân trang phía máy chủ, đơn giá tự động từ danh mục sản phẩm và kiểm soát sở hữu BOLA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Xuất Excel
          </Button>
          <Button variant="secondary" onClick={() => setCustomerModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Thêm khách hàng
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setConvertingInquiryId(null);
              setNote('');
              setOrderModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tạo đơn hàng
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniMetricTile label="Tổng đơn hiển thị" value={`${allOrdersSummary.length} đơn`} hint="Trong phạm vi quyền" />
        <MiniMetricTile label="Tổng giá trị PAID" value={formatVnd(paidSum)} hint={`${paidOrders.length} đơn đã thanh toán`} />
        <MiniMetricTile label="Đơn chờ thu" value={formatVnd(confirmedSum)} hint={`${confirmedOrders.length} đơn CONFIRMED`} />
        <MiniMetricTile label="Khách hàng quản lý" value={`${customers.length} KH`} hint="Gắn quyền sở hữu trực tiếp" />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
          <SegmentedTabs
            value={tab}
            onChange={setTab}
            options={[
              { value: 'orders', label: `Đơn hàng (${totalOrders})` },
              { value: 'customers', label: `Khách hàng (${customers.length})` },
              ...(canManageInquiries
                ? [{ value: 'inquiries' as const, label: `Yêu cầu báo giá (${inquiries.length})` }]
                : []),
            ]}
          />

          {tab === 'orders' && (
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Airbnb-style interactive status chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'DRAFT', 'CONFIRMED', 'PAID', 'CANCELLED'] as const).map((st) => {
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setPage(0);
                        setStatusFilter(st);
                      }}
                      className={`h-8 rounded-full border px-3 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                          : 'border-stone-200 bg-white text-slate-600 hover:border-stone-300 hover:text-slate-900'
                      }`}
                    >
                      {st === 'ALL' ? 'Tất cả' : st}
                    </button>
                  );
                })}
              </div>

              {/* Airbnb unified search + period pill bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="flex w-full flex-wrap items-center gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 pl-3 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.12)] sm:w-auto sm:rounded-full sm:p-1 sm:pl-3"
              >
                <div className="relative flex min-w-0 flex-1 items-center sm:flex-initial">
                  <Search className="pointer-events-none h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm mã đơn, khách hàng..."
                    className="h-7 min-w-0 flex-1 bg-transparent pl-2 pr-5 text-xs text-slate-900 placeholder:text-slate-400 outline-none sm:w-48 sm:flex-initial"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setPage(0);
                        setTimeout(() => loadData(0), 0);
                      }}
                      className="rounded-full p-0.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
                      aria-label="Xóa từ khóa"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div className="h-4 w-px bg-stone-200" />
                <Select
                  value={periodFilter}
                  onChange={(e) => {
                    setPage(0);
                    setPeriodFilter(e.target.value);
                  }}
                  className="h-7 border-0 bg-transparent text-xs shadow-none"
                >
                  <option value="ALL">Tất cả tháng</option>
                  <option value="2027-01">01/2027</option>
                  <option value="2026-12">12/2026</option>
                  <option value="2026-11">11/2026</option>
                  <option value="2026-10">10/2026</option>
                  <option value="2026-09">09/2026</option>
                  <option value="2026-08">08/2026</option>
                  <option value="2026-07">07/2026</option>
                </Select>
                <Button type="submit" size="sm" variant="primary">
                  Lọc
                </Button>
              </form>
            </div>
          )}
        </div>

        {tab === 'orders' && (search.trim() || statusFilter !== 'ALL' || periodFilter !== 'ALL') && (
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 bg-[#faf9f6] px-4 py-2 text-[11px]">
            <span className="font-medium text-slate-500">Bộ lọc đang bật:</span>
            {statusFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ALL');
                  setPage(0);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 cursor-pointer"
              >
                <span>Trạng thái: {statusFilter}</span>
                <X className="h-3 w-3" />
              </button>
            )}
            {periodFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setPeriodFilter('ALL');
                  setPage(0);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 cursor-pointer"
              >
                <span>Tháng: {periodFilter}</span>
                <X className="h-3 w-3" />
              </button>
            )}
            {search.trim() && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(0);
                  setTimeout(() => loadData(0), 0);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 cursor-pointer"
              >
                <span>Từ khóa: &ldquo;{search.trim()}&rdquo;</span>
                <X className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
                setPeriodFilter('ALL');
                setPage(0);
                setTimeout(() => loadData(0), 0);
              }}
              className="ml-auto font-semibold text-slate-500 underline hover:text-slate-900 cursor-pointer"
            >
              Xóa tất cả bộ lọc
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <AnimatePresence mode="wait">
            {tab === 'orders' ? (
              <motion.div
                key={`orders-${page}-${statusFilter}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                    <th className="px-3 py-2.5">Mã đơn</th>
                    <th className="px-3 py-2.5">Khách hàng</th>
                    <th className="px-3 py-2.5">Nhân viên KD</th>
                    <th className="px-3 py-2.5">Phòng ban</th>
                    <th className="px-3 py-2.5">Ngày</th>
                    <th className="px-3 py-2.5 text-right">Giá trị</th>
                    <th className="px-3 py-2.5">Trạng thái</th>
                    <th className="px-3 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80">
                  {orders.map((row) => (
                    <tr
                      key={row.id}
                      className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 mono-num text-xs font-medium text-slate-900">
                        {row.orderCode}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-900">{row.customerName}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">{row.salesEmployeeName}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{row.departmentName}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 mono-num text-xs text-slate-600">
                        {row.orderDate}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right num-tabular font-semibold text-slate-900">
                        {formatVnd(row.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <StatusBadge value={row.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" variant="ghost" title="Chi tiết dòng hàng" onClick={() => setDetailOrder(row)}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {row.status === 'DRAFT' && (
                            <Button size="sm" onClick={() => handleStatusChange(row.id, 'CONFIRMED')}>
                              Xác nhận
                            </Button>
                          )}
                          {row.status === 'CONFIRMED' && user?.role !== 'STAFF' && (
                            <Button size="sm" variant="success" onClick={() => handleStatusChange(row.id, 'PAID')}>
                              PAID
                            </Button>
                          )}
                          {(row.status === 'DRAFT' || row.status === 'CONFIRMED') && (
                            <Button size="sm" variant="danger" onClick={() => handleStatusChange(row.id, 'CANCELLED')}>
                              Hủy
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && orders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-400">
                        Không có đơn hàng phù hợp
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-4 py-3 text-xs text-slate-600">
                <span className="num-tabular">
                  Tổng {totalOrders} đơn — Trang {page + 1}/{totalPages}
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
              </motion.div>
            ) : tab === 'customers' ? (
              <motion.table
                key="customers-tab"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="w-full text-left text-[13px]"
              >
              <thead>
                <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3">Tên khách hàng</th>
                  <th className="px-4 py-3">Công ty</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Điện thoại</th>
                  <th className="px-4 py-3">Phụ trách</th>
                  <th className="px-4 py-3">Phòng ban</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/80">
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">{c.companyName || '-'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{c.email || '-'}</td>
                    <td className="whitespace-nowrap px-4 py-3 mono-num text-xs text-slate-600">{c.phone || '-'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">{c.ownerEmployeeName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{c.departmentName}</td>
                  </tr>
                ))}
              </tbody>
            </motion.table>
          ) : (
            <motion.table
              key="inquiries-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="w-full text-left text-[13px]"
            >
              <thead>
                <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3">Mã yêu cầu</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Liên hệ</th>
                  <th className="px-4 py-3">Sản phẩm quan tâm</th>
                  <th className="px-4 py-3 text-right">Tạm tính</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/80">
                {inquiries.map((inq) => (
                  <tr
                    key={inq.id}
                    className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                  >
                    <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-medium text-slate-900">
                      {inq.inquiryCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{inq.customerName}</div>
                      <div className="text-xs text-slate-400">{inq.companyName || 'Khách lẻ'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{inq.email}</div>
                      <div className="mono-num text-slate-700">{inq.phone}</div>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-slate-700">
                      <div className="truncate" title={inq.itemsSummary}>
                        {inq.itemsSummary}
                      </div>
                      {inq.note && (
                        <div className="mt-0.5 truncate text-[11px] text-slate-400" title={inq.note}>
                          {inq.note}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right mono-num font-medium text-slate-900">
                      {formatVnd(inq.totalEstimate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge value={inq.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {inq.status !== 'CONVERTED' && inq.status !== 'CLOSED' && (
                          <Button
                            size="sm"
                            variant="primary"
                            title="Tạo đơn hàng từ yêu cầu này"
                            onClick={() => handleConvertInquiryToOrder(inq)}
                          >
                            Lên đơn
                            <ArrowUpRight className="h-3 w-3" />
                          </Button>
                        )}
                        <Select
                          value={inq.status}
                          onChange={(e) => handleInquiryStatusChange(inq.id, e.target.value as InquiryStatus)}
                          className="h-8 text-xs"
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="CONVERTED">CONVERTED</option>
                          <option value="CLOSED">CLOSED</option>
                        </Select>
                      </div>
                    </td>
                  </tr>
                ))}
                {inquiries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-400">
                      Chưa có yêu cầu báo giá nào từ trang khách hàng.
                    </td>
                  </tr>
                )}
              </tbody>
            </motion.table>
          )}
          </AnimatePresence>
        </div>
      </Card>

      <Modal
        open={orderModalOpen}
        title="Tạo đơn hàng mới"
        description="Chọn sản phẩm từ danh mục; giá trị được máy chủ tính và trừ tồn kho tự động"
        onClose={() => setOrderModalOpen(false)}
      >
        <form onSubmit={handleCreateOrder} className="space-y-3.5">
          <div>
            <FieldLabel>Khách hàng</FieldLabel>
            <Select className="w-full" value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.companyName || 'Cá nhân'})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <FieldLabel>Danh sách sản phẩm</FieldLabel>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  products[0] && setOrderItems((prev) => [...prev, { productId: products[0].id, quantity: 1 }])
                }
              >
                + Thêm dòng
              </Button>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {orderItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Select
                    className="flex-1 min-w-0"
                    value={item.productId}
                    onChange={(e) =>
                      setOrderItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, productId: e.target.value } : row))
                      )
                    }
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatVnd(p.unitPrice)})
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      setOrderItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, quantity: Math.max(1, Number(e.target.value)) } : row))
                      )
                    }
                    className="w-20"
                  />
                  {orderItems.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setOrderItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-xs">
            <span className="text-slate-600">Tổng giá trị tạm tính</span>
            <span className="font-semibold text-slate-900 num-tabular">{formatVnd(previewTotal)}</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Ngày lập</FieldLabel>
              <DatePicker value={orderDate} onChange={setOrderDate} />
            </div>
            <div>
              <FieldLabel>Ghi chú</FieldLabel>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú đơn..." />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOrderModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Tạo đơn
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={customerModalOpen} title="Thêm khách hàng mới" onClose={() => setCustomerModalOpen(false)}>
        <form onSubmit={handleCreateCustomer} className="space-y-3.5">
          <div>
            <FieldLabel>Tên khách hàng</FieldLabel>
            <Input value={custName} onChange={(e) => setCustName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Công ty</FieldLabel>
            <Input value={custCompany} onChange={(e) => setCustCompany(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Email</FieldLabel>
            <Input type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Số điện thoại</FieldLabel>
            <Input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCustomerModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Lưu khách hàng
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailOrder)}
        title={`Chi tiết đơn ${detailOrder?.orderCode ?? ''}`}
        description={detailOrder ? `${detailOrder.customerName} • ${detailOrder.orderDate}` : undefined}
        onClose={() => setDetailOrder(null)}
      >
        {detailOrder && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Trạng thái</span>
              <StatusBadge value={detailOrder.status} />
            </div>
            <div className="divide-y divide-stone-200/80 rounded-lg border border-stone-200 bg-[#faf9f6]">
              {detailOrder.items.length > 0 ? (
                detailOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between px-3 py-2 text-xs">
                    <div>
                      <div className="font-medium text-slate-900">{item.productName}</div>
                      <div className="text-slate-400 num-tabular">
                        SL: {item.quantity} × {formatVnd(item.unitPrice)}
                      </div>
                    </div>
                    <div className="font-semibold text-slate-900 num-tabular">{formatVnd(item.lineTotal)}</div>
                  </div>
                ))
              ) : (
                <div className="px-3 py-4 text-center text-xs text-slate-400">
                  Đơn hàng tổng hợp ({detailOrder.note || 'Không có chi tiết dòng hàng'})
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-sm font-semibold">
              <span>Tổng thanh toán</span>
              <span className="num-tabular">{formatVnd(detailOrder.totalAmount)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
