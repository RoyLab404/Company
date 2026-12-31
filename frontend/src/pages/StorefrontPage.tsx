import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { publicApi, type PublicInquiryResult } from '../api/publicApi';
import { AnimatedPrice, Reveal, ScrollProgressBar, SpotlightCard } from '../components/MotionPrimitives';
import type { PublicProduct } from '../types';
import { formatVnd } from '../utils/format';

type PlatformModuleId = 'erp' | 'pos' | 'bi' | 'security';

interface CartEntry {
  product: PublicProduct;
  quantity: number;
}

const PLATFORM_MODULES: Array<{
  id: PlatformModuleId;
  code: string;
  label: string;
  shortDesc: string;
  title: string;
  summary: string;
  metrics: Array<{ label: string; value: string }>;
  highlights: string[];
}> = [
  {
    id: 'erp',
    code: 'ERP-CORE',
    label: 'ERP Core',
    shortDesc: 'Đơn hàng & Công nợ',
    title: 'Điều phối đơn hàng, khách hàng và công nợ theo từng phòng ban',
    summary:
      'Áp dụng đơn giá chuẩn từ bảng giá gốc, khóa tồn kho an toàn khi xác nhận đơn và ghi nhận doanh thu theo thời gian thực.',
    metrics: [
      { label: 'Định giá', value: 'Chuẩn bảng giá gốc' },
      { label: 'Chứng từ', value: 'Xuất Excel (.xlsx)' },
      { label: 'Đối soát', value: 'Theo phòng ban' },
    ],
    highlights: [
      'Tự động áp đơn giá gốc theo danh mục niêm yết',
      'Xuất báo cáo đơn hàng theo trạng thái thanh toán',
      'Liên kết trực tiếp hồ sơ khách hàng và nhân sự phụ trách',
    ],
  },
  {
    id: 'pos',
    code: 'POS-INV',
    label: 'POS & Kho',
    shortDesc: 'Đồng bộ Tồn kho',
    title: 'Đồng bộ danh mục sản phẩm & số lượng khả dụng tức thì',
    summary:
      'Mọi điều chỉnh số lượng hoặc trạng thái mở bán từ bộ phận Kho được phản ánh trực tiếp lên trang báo giá khách hàng.',
    metrics: [
      { label: 'Tồn kho', value: 'Đồng bộ tức thì' },
      { label: 'Cảnh báo', value: 'Ngưỡng tồn thấp' },
      { label: 'Kênh bán', value: 'Tại quầy & Online' },
    ],
    highlights: [
      'Trừ và hoàn tồn kho tự động theo chứng từ xác nhận',
      'Cảnh báo hàng sắp hết ngay trên giao diện điều hành',
      'Tương thích bộ thiết bị bán hàng POS tại điểm bán',
    ],
  },
  {
    id: 'bi',
    code: 'BI-PAY',
    label: 'BI & Lương',
    shortDesc: 'KPI & Lương Net',
    title: 'Phân tích doanh số 6 tháng và tự động hóa bảng lương hàng tháng',
    summary:
      'Kết nối doanh thu đơn hàng đã thanh toán với dữ liệu chấm công để tính thu nhập thực nhận sau bảo hiểm và thuế TNCN.',
    metrics: [
      { label: 'Chu kỳ BI', value: 'Xu hướng 6 tháng' },
      { label: 'Hoa hồng', value: 'Từ đơn đã thu' },
      { label: 'Phiếu lương', value: 'Xuất PDF chuẩn' },
    ],
    highlights: [
      'Theo dõi doanh thu — chi phí lương theo từng tháng',
      'Xếp hạng tỷ lệ hoàn thành chỉ tiêu kinh doanh cá nhân',
      'Quy trình rà soát nháp đến chốt kỳ lương rõ ràng',
    ],
  },
  {
    id: 'security',
    code: 'ACCESS-CTRL',
    label: 'Phân quyền',
    shortDesc: 'Cô lập Đa tầng',
    title: 'Kiểm soát truy cập đa tầng theo Vai trò & Phòng ban',
    summary:
      'Cô lập dữ liệu kinh doanh, hợp đồng và bảng lương nhạy cảm, đảm bảo mỗi nhân sự chỉ truy cập đúng phạm vi công tác.',
    metrics: [
      { label: 'Phiên làm việc', value: 'Bảo vệ đa lớp' },
      { label: 'Kiểm toán', value: 'Nhật ký truy xuất' },
      { label: 'Vai trò', value: '4 cấp phân quyền' },
    ],
    highlights: [
      'Phân tách quyền Quản trị viên, Trưởng phòng và Chuyên viên',
      'Ghi nhật ký kiểm toán cho mọi thao tác nhạy cảm',
      'Đảm bảo dữ liệu giữa các phòng ban hoàn toàn độc lập',
    ],
  },
];

const HERO_SUMMARY_BAR = [
  { label: 'Giải pháp', value: 'Phần mềm · Hạ tầng · POS' },
  { label: 'Dành cho', value: 'Doanh nghiệp SME & Chuỗi chi nhánh' },
  { label: 'Chi phí', value: 'Niêm yết rõ · Dự toán trực tuyến' },
  { label: 'Bắt đầu', value: 'Chọn gói hoặc gửi yêu cầu tư vấn' },
];

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Chọn sản phẩm & mô tả quy mô',
    desc: 'Lựa chọn các gói phần mềm, hạ tầng hoặc thiết bị từ danh mục niêm yết và ước tính nhanh theo số nhân sự, chi nhánh.',
  },
  {
    num: '02',
    title: 'Khảo sát & cấu hình bản chạy thử',
    desc: 'Đội ngũ phụ trách tiếp nhận mã yêu cầu từ CRM nội bộ, làm rõ quy trình thực tế và thiết lập môi trường đánh giá.',
  },
  {
    num: '03',
    title: 'Chốt phạm vi & báo giá chính thức',
    desc: 'Xác nhận rõ các phân hệ, số lượng tài khoản, hạng mục phần cứng và lộ trình triển khai trước khi ký hợp đồng.',
  },
  {
    num: '04',
    title: 'Triển khai, đào tạo & đồng hành',
    desc: 'Bàn giao hệ thống vận hành đồng bộ từ trang khách hàng tới cổng quản trị nội bộ, kèm hỗ trợ kỹ thuật theo SLA.',
  },
];

const PRINCIPLES = [
  {
    num: '01',
    title: 'Bảng giá niêm yết & dự toán minh bạch ngay từ đầu',
    desc: 'Đơn giá từng gói sản phẩm, thiết bị và dịch vụ đều công khai rõ ràng theo đúng danh mục hệ thống đang vận hành.',
  },
  {
    num: '02',
    title: 'Liên thông dữ liệu trực tiếp tới bộ phận kinh doanh',
    desc: 'Mọi yêu cầu báo giá gửi tại đây được gắn mã theo dõi riêng và chuyển thẳng sang hàng đợi xử lý của quản lý.',
  },
  {
    num: '03',
    title: 'Doanh nghiệp làm chủ dữ liệu & phân quyền nội bộ',
    desc: 'Cơ cấu phòng ban, danh sách khách hàng, bảng lương và chỉ tiêu được bảo vệ độc lập theo từng vai trò công tác.',
  },
  {
    num: '04',
    title: 'Mở rộng linh hoạt theo từng giai đoạn tăng trưởng',
    desc: 'Bắt đầu từ phân hệ cốt lõi ERP hoặc POS, bổ sung mô-đun BI hay hạ tầng mở rộng bất kỳ lúc nào không gián đoạn.',
  },
];

const SKU_TAGLINES: Record<string, string> = {
  'PRD-ERP-01': 'Quản trị toàn diện đơn hàng, công nợ, chỉ tiêu doanh số và bảng lương theo phòng ban.',
  'PRD-BI-04': 'Bảng điều khiển trực quan theo dõi biến động doanh thu, quỹ lương và tiến độ KPI 6 tháng.',
  'PRD-CLD-03': 'Cụm hạ tầng máy chủ mở rộng hiệu năng cao, sao lưu tự động và cô lập dữ liệu an toàn.',
  'PRD-POS-02': 'Bộ thiết bị bán hàng tích hợp đồng bộ tồn kho tức thì và xuất hóa đơn tại quầy.',
  'PRD-SEC-05': 'Kiểm toán bảo mật API, rà soát phân quyền đa tầng và khóa lỗ hổng truy cập chéo.',
  'PRD-SUP-06': 'Đội ngũ kỹ sư đồng hành triển khai, đào tạo vận hành và hỗ trợ kỹ thuật SLA 24/7.',
};

const CATEGORY_COPY: Record<string, { tagline: string; badgeTone: string; specs: string[] }> = {
  'Phần mềm': {
    tagline: 'Phân hệ quản trị vận hành sẵn sàng cho doanh nghiệp đa chi nhánh.',
    badgeTone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    specs: [
      'Triển khai trên Cloud doanh nghiệp hoặc máy chủ riêng',
      'Phân quyền đa tầng theo phòng ban & nhật ký kiểm toán',
      'Cập nhật tính năng và bảo trì định kỳ hàng tháng',
    ],
  },
  'Hạ tầng': {
    tagline: 'Cụm hạ tầng máy chủ hiệu năng cao với cơ chế sao lưu tự động.',
    badgeTone: 'bg-sky-50 text-sky-700 border-sky-200',
    specs: [
      'Cô lập dữ liệu độc lập theo chính sách doanh nghiệp',
      'Sao lưu tự động hàng ngày & giám sát vận hành 24/7',
      'Mở rộng tài nguyên linh hoạt theo lượng người dùng',
    ],
  },
  'Phần cứng': {
    tagline: 'Thiết bị bán hàng đồng bộ sẵn với phân hệ quản lý kho và đơn hàng.',
    badgeTone: 'bg-amber-50 text-amber-800 border-amber-200',
    specs: [
      'Cài đặt sẵn kết nối đồng bộ với hệ thống điều hành',
      'Bảo hành chính hãng theo tiêu chuẩn doanh nghiệp',
      'Lắp đặt nhanh tại quầy thu ngân và điểm giao dịch',
    ],
  },
  'Dịch vụ': {
    tagline: 'Đội ngũ kỹ sư đồng hành triển khai, rà soát bảo mật & vận hành SLA.',
    badgeTone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    specs: [
      'Kỹ sư triển khai chuyên trách đồng hành xuyên suốt',
      'Chuẩn hóa dữ liệu đầu vào & kiểm tra an toàn hệ thống',
      'Cam kết SLA phản hồi và xử lý sự cố kịp thời',
    ],
  },
};

const FAQ_ITEMS = [
  {
    q: 'Giá niêm yết và số lượng tồn kho trên trang này có đồng bộ với hệ thống nội bộ không?',
    a: 'Có. Danh mục sản phẩm và trạng thái khả dụng được đồng bộ trực tiếp từ cùng hệ thống quản trị mà bộ phận Kinh doanh và Kho vận sử dụng hằng ngày.',
  },
  {
    q: 'Sau khi gửi form tư vấn hoặc Giỏ báo giá, yêu cầu sẽ được xử lý ra sao?',
    a: 'Hệ thống cấp mã định danh riêng (INQ-YYYYMM-xxx) và đưa ngay vào hàng đợi chăm sóc khách hàng trên cổng quản trị để bộ phận Kinh doanh phản hồi.',
  },
  {
    q: 'Doanh nghiệp có thể yêu cầu phân quyền dữ liệu riêng theo từng phòng ban không?',
    a: 'Được. Toàn bộ đơn hàng, hồ sơ khách hàng, chỉ tiêu doanh số và bảng lương đều phân tách chặt chẽ theo từng vai trò và phòng ban phụ trách.',
  },
  {
    q: 'Có hỗ trợ triển khai trên hạ tầng máy chủ riêng của doanh nghiệp (On-Premise) không?',
    a: 'Có. Giải pháp được đóng gói tiêu chuẩn để cài đặt nhanh trên Private Cloud hoặc hạ tầng máy chủ nội bộ của doanh nghiệp.',
  },
  {
    q: 'Doanh nghiệp có thể bắt đầu với 1 phân hệ rồi nâng cấp thêm sau này không?',
    a: 'Có. Bạn có thể chọn gói ERP Core hoặc POS trước, sau đó bổ sung thêm Module BI Analytics hay hạ tầng mở rộng khi quy mô nhân sự tăng lên.',
  },
];

export function StorefrontPage() {
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeModule, setActiveModule] = useState<PlatformModuleId>('erp');
  const [autoRotate, setAutoRotate] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const [inStockOnly, setInStockOnly] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [estSeats, setEstSeats] = useState(25);
  const [estBranches, setEstBranches] = useState(2);
  const [estSelectedIds, setEstSelectedIds] = useState<string[]>([]);

  // Quote drawer form state
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<PublicInquiryResult | null>(null);

  // Inline bottom consultation form state
  const [inlineName, setInlineName] = useState('');
  const [inlineEmail, setInlineEmail] = useState('');
  const [inlinePhone, setInlinePhone] = useState('');
  const [inlineCompany, setInlineCompany] = useState('');
  const [inlineNote, setInlineNote] = useState('');
  const [inlineProductIds, setInlineProductIds] = useState<string[]>([]);
  const [inlineSubmitting, setInlineSubmitting] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineResult, setInlineResult] = useState<PublicInquiryResult | null>(null);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    publicApi
      .listProducts()
      .then((list) => {
        setProducts(list);
        const initialIds = list.filter((p) => p.inStock).slice(0, 2).map((p) => p.id);
        setEstSelectedIds(initialIds);
        if (list[0]) {
          setInlineProductIds([list[0].id]);
        }
      })
      .catch(() => setLoadError('Không thể tải danh mục sản phẩm từ máy chủ.'))
      .finally(() => setLoading(false));
  }, []);

  // Smooth auto-cycle for Hero interactive preview
  useEffect(() => {
    if (!autoRotate) return;
    const timer = window.setInterval(() => {
      setActiveModule((cur) => {
        const idx = PLATFORM_MODULES.findIndex((m) => m.id === cur);
        return PLATFORM_MODULES[(idx + 1) % PLATFORM_MODULES.length].id;
      });
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoRotate]);

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== 'ALL' && p.category !== category) return false;
      if (inStockOnly && !p.inStock) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.unitPrice - b.unitPrice);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.unitPrice - a.unitPrice);
    return list;
  }, [products, search, category, sortBy, inStockOnly]);

  const cartCount = useMemo(() => cart.reduce((sum, entry) => sum + entry.quantity, 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.product.unitPrice * entry.quantity, 0),
    [cart]
  );

  const estimatorTotal = useMemo(() => {
    const selectedProducts = products.filter((p) => estSelectedIds.includes(p.id));
    return selectedProducts.reduce((sum, p) => {
      const qty =
        p.category === 'Phần cứng' ? estBranches : p.category === 'Phần mềm' ? Math.max(1, Math.ceil(estSeats / 25)) : 1;
      return sum + p.unitPrice * qty;
    }, 0);
  }, [products, estSelectedIds, estSeats, estBranches]);

  const addToCart = (product: PublicProduct, qty = 1, openDrawer = false) => {
    if (!product.inStock) return;
    setSubmittedResult(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: Math.min(product.stockQuantity, item.quantity + qty) }
            : item
        );
      }
      return [...prev, { product, quantity: Math.min(product.stockQuantity, qty) }];
    });
    setAddedFeedbackId(product.id);
    window.setTimeout(() => setAddedFeedbackId((cur) => (cur === product.id ? null : cur)), 1400);
    if (openDrawer) setDrawerOpen(true);
  };

  const applyEstimatorToCart = () => {
    const chosen = products.filter((p) => estSelectedIds.includes(p.id) && p.inStock);
    if (chosen.length === 0) return;
    setSubmittedResult(null);
    setCart(
      chosen.map((p) => ({
        product: p,
        quantity: Math.min(
          p.stockQuantity,
          p.category === 'Phần cứng' ? estBranches : p.category === 'Phần mềm' ? Math.max(1, Math.ceil(estSeats / 25)) : 1
        ),
      }))
    );
    setNote(`Quy mô dự kiến: ${estSeats} nhân sự, ${estBranches} chi nhánh.`);
    setDrawerOpen(true);
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) => {
          if (entry.product.id !== productId) return entry;
          const next = entry.quantity + delta;
          if (next <= 0) return null;
          return { ...entry, quantity: Math.min(entry.product.stockQuantity, next) };
        })
        .filter((x): x is CartEntry => x !== null)
    );
  };

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setSubmitError('Vui lòng thêm ít nhất 1 sản phẩm vào giỏ báo giá.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await publicApi.submitInquiry({
        customerName: customerName.trim(),
        companyName: companyName.trim() || undefined,
        email: email.trim(),
        phone: phone.trim(),
        note: note.trim() || undefined,
        items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
      });
      setSubmittedResult(res);
      setCart([]);
      setCustomerName('');
      setCompanyName('');
      setEmail('');
      setPhone('');
      setNote('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setSubmitError(msg || 'Không thể gửi yêu cầu báo giá. Vui lòng kiểm tra thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlineSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const chosenIds = inlineProductIds.length > 0 ? inlineProductIds : products[0] ? [products[0].id] : [];
    if (chosenIds.length === 0) {
      setInlineError('Vui lòng chọn ít nhất 1 sản phẩm hoặc giải pháp quan tâm.');
      return;
    }
    setInlineSubmitting(true);
    setInlineError(null);
    try {
      const res = await publicApi.submitInquiry({
        customerName: inlineName.trim(),
        companyName: inlineCompany.trim() || undefined,
        email: inlineEmail.trim(),
        phone: inlinePhone.trim(),
        note: inlineNote.trim() || undefined,
        items: chosenIds.map((id) => ({ productId: id, quantity: 1 })),
      });
      setInlineResult(res);
      setInlineName('');
      setInlineEmail('');
      setInlinePhone('');
      setInlineCompany('');
      setInlineNote('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setInlineError(msg || 'Không thể gửi yêu cầu. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setInlineSubmitting(false);
    }
  };

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const currentModule = PLATFORM_MODULES.find((t) => t.id === activeModule) ?? PLATFORM_MODULES[0];
  const sortLabel =
    sortBy === 'price-asc' ? 'Giá: Thấp đến cao' : sortBy === 'price-desc' ? 'Giá: Cao đến thấp' : 'Mặc định';

  return (
    <div className="min-h-screen bg-[#fbfaf8] text-[#111827] selection:bg-indigo-600 selection:text-white">
      <ScrollProgressBar />
      {/* Floating Rounded-Pill Sticky Header */}
      <motion.div
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-40 px-4 pt-3.5 sm:px-6"
      >
        <header className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-full border border-stone-200/90 bg-white/85 px-4 shadow-[0_10px_35px_-12px_rgba(15,23,42,0.08)] backdrop-blur-xl sm:px-5">
          <a href="#top" className="group flex items-center gap-2 text-base font-bold tracking-tight text-slate-900">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-[11px] font-bold text-white shadow-sm transition-transform group-hover:scale-105">
              CS
            </span>
            <span>
              Company<span className="text-indigo-600">.</span>
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-[13px] font-medium text-slate-600 md:flex">
            <a href="#catalog" className="transition hover:text-indigo-600">
              Giải pháp &amp; Sản phẩm
            </a>
            <a href="#estimator" className="transition hover:text-indigo-600">
              Dự toán
            </a>
            <a href="#process" className="transition hover:text-indigo-600">
              Quy trình
            </a>
            <a href="#faq" className="transition hover:text-indigo-600">
              Hỏi đáp
            </a>
            <a href="#contact" className="transition hover:text-indigo-600">
              Tư vấn
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-indigo-600" />
              <span>Giỏ báo giá</span>
              <AnimatePresence mode="popLayout">
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold text-white mono-num"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <Link
              to="/login"
              className="hidden h-9 items-center gap-1 rounded-full bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-indigo-600 active:scale-[0.97] sm:inline-flex"
            >
              <span>Cổng nhân viên</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-slate-700 md:hidden cursor-pointer"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="mx-auto mt-2 max-w-6xl rounded-2xl border border-stone-200 bg-white p-4 shadow-lg md:hidden"
            >
              <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
                <a href="#catalog" onClick={() => setMobileMenuOpen(false)}>
                  Giải pháp &amp; Sản phẩm
                </a>
                <a href="#estimator" onClick={() => setMobileMenuOpen(false)}>
                  Dự toán chi phí
                </a>
                <a href="#process" onClick={() => setMobileMenuOpen(false)}>
                  Quy trình làm việc
                </a>
                <a href="#contact" onClick={() => setMobileMenuOpen(false)}>
                  Nhận tư vấn
                </a>
                <Link
                  to="/login"
                  className="mt-1 inline-flex items-center justify-center rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white"
                >
                  Đăng nhập cổng nhân viên
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Band 1: Hero & Interactive Live Solution Preview (Warm Off-White) */}
      <section id="top" className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="hero-light-grid pointer-events-none absolute inset-0" />
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.65, 0.95, 0.65] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-20 left-1/2 h-[380px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(79,70,229,0.1)_0%,rgba(99,102,241,0.03)_50%,transparent_75%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700 mono-num"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-600" />
              </span>
              <span>Từ nhu cầu thực tế đến vận hành đồng bộ</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-5xl lg:text-6xl lg:leading-[1.06]"
            >
              Phần mềm cho doanh nghiệp Việt.
              <span className="block text-indigo-600">Xem trước. Chốt giá rõ ràng.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg"
            >
              Khám phá bộ giải pháp quản trị đơn hàng, tồn kho, nhân sự và thiết bị POS với bảng giá niêm yết minh
              bạch, đồng bộ trực tiếp tới quy trình chăm sóc khách hàng nội bộ.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <a
                href="#contact"
                className="group inline-flex h-11 items-center gap-2 rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-[0_12px_28px_-8px_rgba(79,70,229,0.55)] transition hover:bg-indigo-700 active:scale-[0.97]"
              >
                <span>Nhận tư vấn &amp; báo giá</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              <a
                href="#catalog"
                className="group inline-flex h-11 items-center gap-2 rounded-full border border-stone-300 bg-white px-6 text-sm font-medium text-slate-800 transition hover:border-slate-400 hover:bg-stone-50 active:scale-[0.97]"
              >
                <span>Khám phá {loading ? '6' : products.length} giải pháp</span>
                <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              </a>
            </motion.div>
          </div>

          {/* Interactive Tabbed Viewer Window with Sliding layoutId Pill & Framer Spotlight */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-12"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="no-scrollbar max-w-full overflow-x-auto">
                <div className="inline-flex min-w-max items-center gap-1 rounded-full border border-stone-200 bg-white p-1 shadow-xs">
                {PLATFORM_MODULES.map((m) => {
                  const active = activeModule === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(m.id);
                        setAutoRotate(false);
                      }}
                      className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="heroModulePill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-indigo-600 shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{m.label}</span>
                    </button>
                  );
                })}
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setAutoRotate((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-stone-300 hover:text-slate-900 cursor-pointer"
              >
                {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{autoRotate ? 'Dừng tự chuyển' : 'Tự động chuyển'}</span>
              </motion.button>
            </div>

            <SpotlightCard className="rounded-3xl border border-stone-200/90 bg-white shadow-[0_24px_60px_-18px_rgba(15,23,42,0.1)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 bg-stone-50/80 px-5 py-3 text-xs">
                <div className="flex items-center gap-2 text-slate-500 mono-num">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>01 / PHÂN HỆ · suite.company.vn · {currentModule.code}</span>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  {currentModule.shortDesc}
                </span>
              </div>

              {autoRotate && (
                <div className="h-0.5 w-full bg-stone-100">
                  <motion.div
                    key={activeModule}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 5.5, ease: 'linear' }}
                    className="h-full w-full origin-left bg-indigo-600"
                  />
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModule}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-600 mono-num">
                      Phân hệ vận hành thực tế
                    </div>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{currentModule.title}</h2>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{currentModule.summary}</p>

                    <div className="mt-6 space-y-2.5">
                      {currentModule.highlights.map((h, i) => (
                        <motion.div
                          key={h}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: i * 0.06 }}
                          className="flex items-center gap-2.5 text-sm text-slate-700"
                        >
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                            <Check className="h-3 w-3" />
                          </span>
                          <span>{h}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#faf9f6] p-5 lg:col-span-5">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400 mono-num">
                      Thông số triển khai
                    </div>
                    <div className="mt-3 divide-y divide-stone-200">
                      {currentModule.metrics.map((row) => (
                        <div key={row.label} className="flex items-center justify-between py-2.5 text-xs">
                          <span className="text-slate-500">{row.label}</span>
                          <span className="font-semibold text-slate-900">{row.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {products[0] && (
                    <div className="mt-5 flex items-center justify-between rounded-xl border border-indigo-200/80 bg-white px-4 py-3 text-xs shadow-2xs">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">Gói tiêu biểu</div>
                        <div className="font-semibold text-slate-900">{products[0].name}</div>
                      </div>
                      <span className="text-sm font-bold text-indigo-600 mono-num">
                        {formatVnd(products[0].unitPrice)}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
              </AnimatePresence>

              {/* 4-column summary footer bar */}
              <div className="grid divide-y divide-stone-200 border-t border-stone-200 bg-[#faf9f6] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                {HERO_SUMMARY_BAR.map((item) => (
                  <div key={item.label} className="px-5 py-4">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mono-num">
                      {item.label}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-800">{item.value}</div>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </motion.div>
        </div>
      </section>

      {/* Band 2: Product Catalog (Pentagram Index + Airbnb Unified Search & Chips + Duolingo 3-Step Cue) */}
      <section id="catalog" className="border-y border-stone-200/80 bg-[#f3f1eb] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="relative z-30">
            {/* Duolingo-inspired concise 3-step guide for first-time visitors */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white/90 px-4 py-3 text-xs shadow-2xs">
              <span className="font-semibold text-slate-800">Lộ trình chọn giải pháp nhanh:</span>
              <div className="flex flex-wrap items-center gap-3 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white mono-num">
                    1
                  </span>
                  <span>Lọc &amp; chọn gói phù hợp</span>
                </span>
                <span className="text-stone-300">→</span>
                <a href="#estimator" className="inline-flex items-center gap-1.5 hover:text-indigo-600">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700 mono-num">
                    2
                  </span>
                  <span>Ước tính theo quy mô</span>
                </a>
                <span className="text-stone-300">→</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 cursor-pointer"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700 mono-num">
                    3
                  </span>
                  <span>Gửi giỏ báo giá</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 mono-num">
                  02 / Danh mục giải pháp &amp; sản phẩm
                </div>
                <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl">
                  Xem chi tiết. Chọn đúng nhu cầu.
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Mọi mức giá và số lượng khả dụng được đồng bộ trực tiếp từ hệ thống vận hành nội bộ.
                </p>
              </div>

              {/* Airbnb-style unified floating search & filter pill */}
              <div className="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-stone-200/90 bg-white p-2 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.14)] sm:w-auto sm:rounded-full sm:p-1.5 sm:pl-4">
                <div className="group relative flex min-w-0 flex-1 items-center sm:flex-initial">
                  <Search className="pointer-events-none h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-600" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm tên gói, mã SKU..."
                    className="h-8 min-w-0 flex-1 bg-transparent pl-2 pr-6 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 sm:w-44 sm:flex-initial sm:focus:w-56"
                  />
                  <AnimatePresence>
                    {search && (
                      <motion.button
                        type="button"
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => setSearch('')}
                        aria-label="Xóa tìm kiếm"
                        className="absolute right-1 rounded-full p-1 text-slate-400 transition hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                <div className="hidden h-5 w-px bg-stone-200 sm:block" />

                <motion.button
                  type="button"
                  role="switch"
                  aria-checked={inStockOnly}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setInStockOnly((v) => !v)}
                  className={`inline-flex h-8 items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                    inStockOnly
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-stone-100'
                  }`}
                >
                  <span
                    className={`flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 ${
                      inStockOnly ? 'justify-end bg-indigo-600' : 'justify-start bg-stone-300'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 520, damping: 30 }}
                      className="inline-block h-3 w-3 rounded-full bg-white shadow-xs"
                    />
                  </span>
                  <span>Còn hàng</span>
                </motion.button>

                <div className="hidden h-5 w-px bg-stone-200 sm:block" />

                <div ref={sortRef} className="relative">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSortOpen((v) => !v)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                      sortOpen ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-stone-100'
                    }`}
                  >
                    <span>{sortLabel}</span>
                    <motion.span
                      animate={{ rotate: sortOpen ? 180 : 0 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                      className="inline-flex"
                    >
                      <ChevronDown className={`h-3.5 w-3.5 ${sortOpen ? 'text-indigo-600' : 'text-slate-500'}`} />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence>
                    {sortOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className="absolute left-0 z-30 mt-2 w-48 origin-top overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.16)] sm:left-auto sm:right-0 sm:origin-top-right"
                      >
                        {[
                          { value: 'default' as const, label: 'Mặc định' },
                          { value: 'price-asc' as const, label: 'Giá: Thấp đến cao' },
                          { value: 'price-desc' as const, label: 'Giá: Cao đến thấp' },
                        ].map((opt) => {
                          const selected = sortBy === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setSortBy(opt.value);
                                setSortOpen(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                                selected
                                  ? 'bg-indigo-50 font-semibold text-indigo-700'
                                  : 'text-slate-700 hover:bg-stone-100'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {selected && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = category === cat;
                  const count =
                    cat === 'ALL' ? products.length : products.filter((item) => item.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'text-white'
                          : 'border border-stone-300/90 bg-white text-slate-600 hover:border-stone-400 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="catalogCategoryPill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-slate-900 shadow-sm"
                        />
                      )}
                      <span className="relative z-10">
                        {cat === 'ALL' ? 'Tất cả giải pháp' : cat}{' '}
                        <span className={`ml-0.5 mono-num ${active ? 'text-indigo-200' : 'text-slate-400'}`}>
                          ({count})
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {(search.trim() || inStockOnly || category !== 'ALL' || sortBy !== 'default') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setInStockOnly(false);
                    setCategory('ALL');
                    setSortBy('default');
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-slate-400 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  <span>Xóa lọc ({filteredProducts.length} kết quả)</span>
                </button>
              )}
            </div>
          </Reveal>

          {loadError && (
            <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {loadError}
            </div>
          )}

          {loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-stone-200 bg-white py-14 text-center text-sm text-slate-500">
              Không tìm thấy sản phẩm phù hợp bộ lọc hiện tại.
            </div>
          ) : (
            <motion.div layout className="relative z-10 mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((p, index) => {
                  const meta = CATEGORY_COPY[p.category] ?? CATEGORY_COPY['Phần mềm'];
                  const isAdded = addedFeedbackId === p.id;
                  const tagline = SKU_TAGLINES[p.sku] ?? meta.tagline;
                  return (
                    <motion.article
                      layout
                      key={p.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      whileHover={{ y: -4 }}
                      transition={{
                        layout: { type: 'spring', stiffness: 360, damping: 30 },
                        duration: 0.28,
                        delay: Math.min(index * 0.03, 0.16),
                      }}
                      className="h-full"
                    >
                      <SpotlightCard className="group flex h-full flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-6 transition-colors duration-200 hover:border-indigo-400 hover:shadow-[0_20px_45px_-15px_rgba(79,70,229,0.16)]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeTone}`}>
                            {p.category}
                          </span>
                          <span className="text-[11px] text-slate-400 mono-num">{p.sku}</span>
                        </div>

                        <h3 className="mt-4 text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-indigo-600">
                          {p.name}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">{tagline}</p>
                      </div>

                      <div className="mt-6 border-t border-stone-100 pt-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xl font-bold text-slate-900 mono-num">
                            {formatVnd(p.unitPrice)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium mono-num ${
                              p.inStock ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                p.inStock ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {p.inStock ? `Sẵn sàng (${p.stockQuantity})` : 'Tạm hết hàng'}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setSelectedProduct(p)}
                            className="h-9 flex-1 rounded-full border border-stone-200 bg-white text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-stone-50 cursor-pointer"
                          >
                            Chi tiết
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            disabled={!p.inStock}
                            onClick={() => addToCart(p, 1, false)}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                          >
                            {isAdded ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Đã thêm</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                <span>Thêm báo giá</span>
                              </>
                            )}
                          </motion.button>
                        </div>
                      </div>
                      </SpotlightCard>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </section>

      {/* Band 3: Interactive Budget Estimator (Warm Off-White) */}
      <section id="estimator" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="grid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.08)] lg:grid-cols-12">
              <div className="border-b border-stone-200 p-6 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 mono-num">
                  03 / Ước tính ngân sách triển khai
                </div>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Tính nhanh chi phí theo quy mô doanh nghiệp
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Điều chỉnh số lượng nhân sự, chi nhánh và tích chọn các gói cần triển khai để xem dự toán tức thì.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-stone-200 bg-[#faf9f6] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Nhân sự sử dụng</span>
                      <span className="font-bold text-indigo-600 mono-num">{estSeats} người</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={250}
                      step={5}
                      value={estSeats}
                      onChange={(e) => setEstSeats(Number(e.target.value))}
                      style={{
                        background: `linear-gradient(to right, #4f46e5 ${((estSeats - 10) / 240) * 100}%, #e7e5e4 ${((estSeats - 10) / 240) * 100}%)`,
                      }}
                      className="range-slider mt-3.5 w-full cursor-pointer"
                    />
                  </div>

                  <div className="rounded-2xl border border-stone-200 bg-[#faf9f6] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Điểm bán / chi nhánh</span>
                      <span className="font-bold text-indigo-600 mono-num">{estBranches} điểm</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      step={1}
                      value={estBranches}
                      onChange={(e) => setEstBranches(Number(e.target.value))}
                      style={{
                        background: `linear-gradient(to right, #4f46e5 ${((estBranches - 1) / 19) * 100}%, #e7e5e4 ${((estBranches - 1) / 19) * 100}%)`,
                      }}
                      className="range-slider mt-3.5 w-full cursor-pointer"
                    />
                  </div>
                </div>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {products.map((p) => {
                    const checked = estSelectedIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={!p.inStock}
                        onClick={() =>
                          setEstSelectedIds((prev) =>
                            prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                          )
                        }
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer disabled:opacity-40 ${
                          checked
                            ? 'border-indigo-500 bg-indigo-50/70 font-semibold text-indigo-950'
                            : 'border-stone-200 bg-white text-slate-600 hover:border-stone-300'
                        }`}
                      >
                        <span className="truncate pr-2">{p.name}</span>
                        <span className="shrink-0 mono-num text-slate-700">{formatVnd(p.unitPrice)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-between bg-[#faf9f6] p-6 sm:p-10 lg:col-span-5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mono-num">
                    Tổng dự toán tham khảo
                  </div>
                  <div className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl mono-num">
                    <AnimatedPrice value={estimatorTotal} formatter={formatVnd} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Báo giá tham chiếu cho {estSelectedIds.length} hạng mục, quy mô {estSeats} người dùng và{' '}
                    {estBranches} chi nhánh.
                  </p>

                  <div className="mt-6 divide-y divide-stone-200 border-y border-stone-200 text-xs">
                    <div className="flex justify-between py-2.5">
                      <span className="text-slate-500">Hạng mục đã chọn</span>
                      <span className="font-semibold text-slate-900 mono-num">{estSelectedIds.length} gói</span>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <span className="text-slate-500">Định mức gói phần mềm</span>
                      <span className="font-semibold text-slate-900 mono-num">
                        {Math.max(1, Math.ceil(estSeats / 25))} gói
                      </span>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <span className="text-slate-500">Bộ thiết bị chi nhánh</span>
                      <span className="font-semibold text-slate-900 mono-num">{estBranches} bộ</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={estSelectedIds.length === 0}
                  onClick={applyEstimatorToCart}
                  className="group mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-indigo-600 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                >
                  <span>Đưa cấu hình vào Giỏ báo giá</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 4: Dark Contrast Work Process Section (Idflow "Cách làm việc" Dark Band) */}
      <section id="process" className="bg-[#111319] py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
              <div className="max-w-2xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-400 mono-num">
                  04 / Cách làm việc
                </div>
                <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                  Từ yêu cầu đầu tiên đến hệ thống vận hành trơn tru.
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-slate-400">
                Bốn giai đoạn chuẩn hóa giúp đội ngũ nắm rõ phạm vi, cấu hình thử nghiệm và bàn giao đúng tiến độ.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {PROCESS_STEPS.map((step, idx) => (
              <Reveal key={step.num} delayMs={idx * 60}>
                <SpotlightCard
                  dark
                  className="group h-full rounded-2xl border border-white/[0.08] bg-[#181b24] p-7 transition-all duration-200 hover:-translate-y-1 hover:border-indigo-400/50 hover:bg-[#1d212d]"
                >
                  <div className="relative z-10 text-xs font-bold text-indigo-400 mono-num">{step.num}</div>
                  <h3 className="relative z-10 mt-3 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="relative z-10 mt-2 text-sm leading-relaxed text-slate-400">{step.desc}</p>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Band 5: Working Principles (Warm Off-White) */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 mono-num">
                  05 / Nguyên tắc vận hành
                </div>
                <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl">
                  Rõ ràng ngay từ đầu.
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-slate-500">
                Bảng giá, quy trình tiếp nhận và phân quyền dữ liệu đều được thống nhất minh bạch trước khi triển khai.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 divide-y divide-stone-200 border-y border-stone-200">
            {PRINCIPLES.map((item, idx) => (
              <Reveal key={item.num} delayMs={idx * 50}>
                <div className="group grid gap-4 py-6 transition-all duration-200 hover:pl-2 md:grid-cols-12 md:items-center">
                  <div className="text-xs font-bold text-indigo-600 mono-num md:col-span-1">{item.num}</div>
                  <h3 className="text-base font-semibold text-slate-900 md:col-span-5">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600 md:col-span-6">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Band 6: Smooth Accordion FAQ (Beige-Gray Band) */}
      <section id="faq" className="border-y border-stone-200/80 bg-[#f3f1eb] py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Reveal>
            <div className="text-center">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 mono-num">
                06 / Trước khi bắt đầu
              </div>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-slate-900">
                Những điều thường được hỏi.
              </h2>
            </div>
          </Reveal>

          <div className="mt-10 divide-y divide-stone-300/80 border-y border-stone-300/80">
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold text-slate-900 transition hover:text-indigo-600 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <motion.span
                      animate={{ rotate: open ? 45 : 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-white transition-colors ${
                        open ? 'border-indigo-300 text-indigo-600' : 'border-stone-300 text-slate-600'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-sm leading-relaxed text-slate-600">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 7: Inline Consultation & Quote Form (Idflow "Trao đổi về dự án") */}
      <section id="contact" className="py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-start">
          <Reveal className="lg:col-span-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 mono-num">
              07 / Trao đổi về giải pháp
            </div>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              Bắt đầu bằng nhu cầu đang cần giải quyết.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Mô tả ngắn gọn quy mô doanh nghiệp hoặc tích chọn gói giải pháp bên cạnh. Yêu cầu được gửi thẳng về hệ
              thống tiếp nhận báo giá của bộ phận Kinh doanh.
            </p>

            <div className="mt-7 space-y-3 border-t border-stone-200 pt-6 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Tạo mã yêu cầu trực tuyến &amp; lưu trữ đồng bộ trên CRM</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Báo giá theo đúng bảng giá niêm yết của công ty</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Hỗ trợ triển khai thử nghiệm &amp; đào tạo nhân sự sử dụng</span>
              </div>
            </div>
          </Reveal>

          <Reveal className="lg:col-span-7" delayMs={80}>
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.08)] sm:p-8">
              <h3 className="text-xl font-bold text-slate-900">Nhận tư vấn &amp; báo giá miễn phí</h3>
              <p className="mt-1 text-xs text-slate-500">
                Điền thông tin liên hệ bên dưới để nhận phản hồi và phương án triển khai phù hợp.
              </p>

              {inlineResult ? (
                <div className="animate-panel-enter mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                    <Check className="h-4 w-4" />
                    <span>Đã gửi yêu cầu tư vấn thành công</span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-emerald-900">
                    <div>
                      Mã yêu cầu: <strong className="mono-num">{inlineResult.inquiryCode}</strong>
                    </div>
                    <div>
                      Tổng tạm tính: <strong className="mono-num">{formatVnd(inlineResult.totalEstimate)}</strong>
                    </div>
                    <div>Giải pháp quan tâm: {inlineResult.itemsSummary}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInlineResult(null)}
                    className="mt-4 rounded-full border border-emerald-300 bg-white px-4 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 cursor-pointer"
                  >
                    Gửi yêu cầu khác
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInlineSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Sản phẩm / Gói giải pháp quan tâm *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {products.map((p) => {
                        const selected = inlineProductIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              setInlineProductIds((prev) =>
                                prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                              )
                            }
                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                              selected
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-stone-200 bg-stone-50 text-slate-700 hover:border-stone-300'
                            }`}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">Họ và tên *</label>
                      <input
                        value={inlineName}
                        onChange={(e) => setInlineName(e.target.value)}
                        placeholder="Nguyễn Văn An"
                        required
                        className="h-10 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email *</label>
                      <input
                        type="email"
                        value={inlineEmail}
                        onChange={(e) => setInlineEmail(e.target.value)}
                        placeholder="an@company.vn"
                        required
                        className="h-10 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">Số điện thoại *</label>
                      <input
                        value={inlinePhone}
                        onChange={(e) => setInlinePhone(e.target.value)}
                        placeholder="0901234567"
                        required
                        className="h-10 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">Công ty</label>
                      <input
                        value={inlineCompany}
                        onChange={(e) => setInlineCompany(e.target.value)}
                        placeholder="Công ty TNHH ABC"
                        className="h-10 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Mô tả nhu cầu hoặc quy mô nhân sự
                    </label>
                    <textarea
                      rows={3}
                      value={inlineNote}
                      onChange={(e) => setInlineNote(e.target.value)}
                      placeholder="Số lượng nhân sự, chi nhánh, thời gian dự kiến triển khai..."
                      className="w-full rounded-xl border border-stone-200 bg-[#faf9f6] p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
                    />
                  </div>

                  {inlineError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                      {inlineError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={inlineSubmitting}
                    className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-indigo-600 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                  >
                    <span>{inlineSubmitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu'}</span>
                    {!inlineSubmitting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 8: Dark Obsidian Footer */}
      <footer className="bg-[#111319] py-12 text-slate-400">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="text-base font-bold text-white">
              Company<span className="text-indigo-400">.</span>
            </div>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
              Nền tảng Quản trị Kinh doanh, Kho vận &amp; Nhân sự dành cho doanh nghiệp B2B, đồng bộ xuyên suốt từ cổng
              giới thiệu sản phẩm tới hệ thống điều hành nội bộ.
            </p>
          </div>

          <div className="space-y-2 text-xs md:col-span-3">
            <div className="font-semibold uppercase tracking-wider text-slate-300">Danh mục</div>
            <div>
              <a href="#catalog" className="hover:text-white">
                Sản phẩm &amp; Giá niêm yết
              </a>
            </div>
            <div>
              <a href="#estimator" className="hover:text-white">
                Dự toán ngân sách
              </a>
            </div>
            <div>
              <a href="#process" className="hover:text-white">
                Quy trình triển khai
              </a>
            </div>
          </div>

          <div className="space-y-2 text-xs md:col-span-4">
            <div className="font-semibold uppercase tracking-wider text-slate-300">Hệ thống vận hành</div>
            <div>
              <a href="#contact" className="hover:text-white">
                Nhận tư vấn báo giá
              </a>
            </div>
            <div>
              <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300">
                Đăng nhập cổng nhân viên →
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal (Motion AnimatePresence) */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
            onClick={() => setSelectedProduct(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 mono-num">
                    {selectedProduct.sku} · {selectedProduct.category}
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">{selectedProduct.name}</h3>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90 }}
                  onClick={() => setSelectedProduct(null)}
                  className="rounded-full p-1.5 text-slate-400 transition hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>

              <div className="mt-4 flex items-baseline justify-between rounded-2xl border border-stone-200 bg-[#faf9f6] p-4">
                <div>
                  <div className="text-[11px] text-slate-500">Đơn giá niêm yết</div>
                  <div className="mt-0.5 text-2xl font-bold text-slate-900 mono-num">
                    {formatVnd(selectedProduct.unitPrice)}
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-700 mono-num">
                  {selectedProduct.inStock ? `Sẵn sàng (${selectedProduct.stockQuantity})` : 'Tạm hết hàng'}
                </span>
              </div>

              <div className="mt-4 space-y-2">
                <div className="text-xs font-semibold text-slate-700">Phạm vi bàn giao tiêu chuẩn</div>
                {(CATEGORY_COPY[selectedProduct.category] ?? CATEGORY_COPY['Phần mềm']).specs.map((spec) => (
                  <div key={spec} className="flex items-center gap-2.5 text-xs text-slate-600">
                    <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <span>{spec}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="h-9 rounded-full border border-stone-200 px-4 text-xs font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
                >
                  Đóng
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={!selectedProduct.inStock}
                  onClick={() => {
                    const target = selectedProduct;
                    setSelectedProduct(null);
                    addToCart(target, 1, true);
                  }}
                  className="h-9 rounded-full bg-indigo-600 px-5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                >
                  Thêm vào giỏ báo giá
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-over Quote Cart Drawer (Motion AnimatePresence) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex justify-end"
          >
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white shadow-2xl"
            >
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Giỏ yêu cầu báo giá</h2>
                <p className="text-xs text-slate-500">Gửi trực tiếp tới bộ phận Kinh doanh</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {submittedResult ? (
                <div className="animate-panel-enter rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                    <Check className="h-4 w-4" />
                    <span>Đã tiếp nhận yêu cầu báo giá</span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs text-emerald-950">
                    <div>
                      Mã yêu cầu: <strong className="mono-num">{submittedResult.inquiryCode}</strong>
                    </div>
                    <div>
                      Tổng tạm tính: <strong className="mono-num">{formatVnd(submittedResult.totalEstimate)}</strong>
                    </div>
                    <div>Sản phẩm: {submittedResult.itemsSummary}</div>
                  </div>
                </div>
              ) : (
                <>
                  {cart.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-[#faf9f6] p-8 text-center text-xs text-slate-500">
                      Giỏ báo giá đang trống. Hãy chọn ít nhất 1 sản phẩm từ danh mục.
                    </div>
                  ) : (
                    <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-[#faf9f6]">
                      {cart.map((entry) => (
                        <div key={entry.product.id} className="flex items-center justify-between gap-3 p-3.5">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-slate-900">{entry.product.name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500 mono-num">
                              {formatVnd(entry.product.unitPrice)} / đơn vị
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(entry.product.id, -1)}
                              className="rounded-md border border-stone-300 bg-white p-1 text-slate-700 hover:bg-stone-100 cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold text-slate-900 mono-num">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(entry.product.id, 1)}
                              className="rounded-md border border-stone-300 bg-white p-1 text-slate-700 hover:bg-stone-100 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCart((prev) => prev.filter((x) => x.product.id !== entry.product.id))}
                              className="ml-1 rounded p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      <div className="flex items-center justify-between bg-indigo-50/70 px-4 py-3 text-xs font-semibold">
                        <span className="text-indigo-900">Tổng tạm tính</span>
                        <span className="text-sm font-bold text-indigo-700 mono-num">
                          <AnimatedPrice value={cartTotal} formatter={formatVnd} />
                        </span>
                      </div>
                    </div>
                  )}

                  <form
                    id="quote-inquiry-form"
                    onSubmit={handleInquirySubmit}
                    className="space-y-3 border-t border-stone-200 pt-4"
                  >
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Họ và tên người liên hệ *
                      </label>
                      <input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Nguyễn Văn An"
                        required
                        className="h-9 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Tên doanh nghiệp</label>
                      <input
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Công ty TNHH ABC"
                        className="h-9 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="an@company.vn"
                          required
                          className="h-9 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Số điện thoại *</label>
                        <input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0901234567"
                          required
                          className="h-9 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Ghi chú triển khai</label>
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Nhu cầu phân quyền, thời gian dự kiến..."
                        className="h-9 w-full rounded-xl border border-stone-200 bg-[#faf9f6] px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>

                    {submitError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        {submitError}
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

            {!submittedResult && (
              <div className="border-t border-stone-200 p-5">
                <button
                  type="submit"
                  form="quote-inquiry-form"
                  disabled={submitting || cart.length === 0}
                  className="inline-flex h-10 w-full items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                >
                  {submitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu báo giá'}
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Back-to-Top Button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            type="button"
            aria-label="Quay lại đầu trang"
            initial={{ opacity: 0, y: 20, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.85 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group fixed bottom-6 right-6 z-40 inline-flex h-11 items-center gap-1.5 rounded-full border border-stone-200/90 bg-white/95 px-4 text-xs font-semibold text-slate-700 shadow-[0_12px_30px_-8px_rgba(15,23,42,0.18)] backdrop-blur-md transition-colors hover:border-indigo-500 hover:bg-indigo-600 hover:text-white cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" />
            <span>Đầu trang</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
