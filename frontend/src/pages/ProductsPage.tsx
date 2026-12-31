import { Eye, EyeOff, Package, Pencil, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { salesApi } from '../api/salesApi';
import { getSwrCache, setSwrCache } from '../api/swrCache';
import { useAuth } from '../auth/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Button, Card, FieldLabel, Input, MiniMetricTile } from '../components/ui/Primitives';
import { useToast } from '../components/ui/Toast';
import type { Product } from '../types';
import { formatVnd } from '../utils/format';

export function ProductsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>(() => getSwrCache<Product[]>('products') ?? []);
  const [loading, setLoading] = useState(() => !getSwrCache('products'));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Phần mềm');
  const [unitPrice, setUnitPrice] = useState('25000000');
  const [stockQuantity, setStockQuantity] = useState('30');

  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editUnitPrice, setEditUnitPrice] = useState('');
  const [editStockQuantity, setEditStockQuantity] = useState('');

  const loadProducts = async () => {
    if (!getSwrCache('products')) setLoading(true);
    try {
      const list = await salesApi.listProducts();
      setSwrCache('products', list);
      setProducts(list);
    } catch {
      toast.error('Không tải được danh mục sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await salesApi.createProduct({
        sku,
        name,
        category,
        unitPrice: Number(unitPrice),
        stockQuantity: Number(stockQuantity),
      });
      toast.success('Đã thêm sản phẩm mới');
      setModalOpen(false);
      setSku('');
      setName('');
      loadProducts();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể thêm sản phẩm');
    }
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditCategory(p.category);
    setEditUnitPrice(String(p.unitPrice));
    setEditStockQuantity(String(p.stockQuantity));
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await salesApi.updateProduct(editingProduct.id, {
        name: editName.trim(),
        category: editCategory.trim(),
        unitPrice: Number(editUnitPrice),
        stockQuantity: Number(editStockQuantity),
      });
      toast.success(`Đã cập nhật sản phẩm ${editingProduct.sku}`);
      setEditingProduct(null);
      loadProducts();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Không thể cập nhật sản phẩm');
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      await salesApi.updateProduct(p.id, { active: !p.active });
      toast.success(
        p.active
          ? `Đã ngừng mở bán ${p.sku} (ẩn khỏi trang khách hàng)`
          : `Đã mở bán lại ${p.sku} (hiển thị trên trang khách hàng)`
      );
      loadProducts();
    } catch {
      toast.error('Không thể đổi trạng thái sản phẩm');
    }
  };

  const adjustStock = async (p: Product, delta: number) => {
    const next = Math.max(0, p.stockQuantity + delta);
    try {
      await salesApi.updateProduct(p.id, { stockQuantity: next });
      toast.success(`Đã cập nhật tồn kho ${p.sku}: ${next}`);
      loadProducts();
    } catch {
      toast.error('Không thể cập nhật tồn kho');
    }
  };

  const totalStock = products.reduce((s, p) => s + p.stockQuantity, 0);
  const activeCount = products.filter((p) => p.active).length;
  const inventoryValue = products.reduce((s, p) => s + p.unitPrice * p.stockQuantity, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sản phẩm &amp; Tồn kho</h1>
          <p className="mt-1 text-xs text-slate-600">
            Quản lý danh mục giá niêm yết, tồn kho và trạng thái mở bán đồng bộ trực tiếp ra trang khách hàng
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Thêm sản phẩm
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <MiniMetricTile label="Sản phẩm đang bán" value={`${activeCount}/${products.length}`} hint="Danh mục SKU chuẩn" />
        <MiniMetricTile label="Tổng tồn kho" value={`${totalStock} đơn vị`} hint="Tự động trừ khi tạo đơn" />
        <MiniMetricTile label="Giá trị tồn ước tính" value={formatVnd(inventoryValue)} hint="Theo đơn giá niêm yết" />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-medium uppercase tracking-wider text-slate-600">
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Tên sản phẩm / Dịch vụ</th>
                <th className="px-4 py-3">Nhóm</th>
                <th className="px-4 py-3 text-right">Đơn giá</th>
                <th className="px-4 py-3 text-right">Tồn kho</th>
                <th className="px-4 py-3">Trạng thái</th>
                {user?.role === 'ADMIN' && <th className="px-4 py-3 text-right">Quản lý</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/80">
              {products.map((p) => (
                <tr
                  key={p.id}
                  className="animate-row-enter transition-colors hover:bg-[#faf9f6]"
                >
                  <td className="whitespace-nowrap px-4 py-3 mono-num text-xs font-medium text-slate-900">
                    {p.sku}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                    <span className="inline-flex items-center gap-2">
                      <Package className="h-3.5 w-3.5 text-indigo-600" />
                      {p.name}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{p.category}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right num-tabular font-semibold text-slate-900">
                    {formatVnd(p.unitPrice)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right num-tabular text-slate-700">
                    {p.stockQuantity}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge value={p.active ? 'ACTIVE' : 'INACTIVE'} />
                  </td>
                  {user?.role === 'ADMIN' && (
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" onClick={() => adjustStock(p, 10)}>
                          +10
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => adjustStock(p, -5)}>
                          -5
                        </Button>
                        <Button size="sm" variant="ghost" title="Sửa giá & thông tin" onClick={() => openEditModal(p)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant={p.active ? 'danger' : 'success'}
                          onClick={() => toggleActive(p)}
                        >
                          {p.active ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Ngừng bán
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Mở bán
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {!loading && products.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                    Chưa có sản phẩm nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} title="Thêm sản phẩm mới" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Mã SKU</FieldLabel>
              <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="PRD-NEW-07" required />
            </div>
            <div>
              <FieldLabel>Danh mục</FieldLabel>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} required />
            </div>
          </div>
          <div>
            <FieldLabel>Tên sản phẩm / Dịch vụ</FieldLabel>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Đơn giá (VND)</FieldLabel>
              <Input type="number" min={1000} step={500000} value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required />
            </div>
            <div>
              <FieldLabel>Số lượng tồn ban đầu</FieldLabel>
              <Input type="number" min={0} value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary">
              Lưu sản phẩm
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingProduct)}
        title={`Chỉnh sửa sản phẩm — ${editingProduct?.sku ?? ''}`}
        onClose={() => setEditingProduct(null)}
      >
        <form onSubmit={handleUpdate} className="space-y-3.5">
          <div>
            <FieldLabel>Tên sản phẩm / Dịch vụ</FieldLabel>
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Danh mục</FieldLabel>
            <Input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Đơn giá (VND)</FieldLabel>
              <Input type="number" min={1000} step={500000} value={editUnitPrice} onChange={(e) => setEditUnitPrice(e.target.value)} required />
            </div>
            <div>
              <FieldLabel>Tồn kho</FieldLabel>
              <Input type="number" min={0} value={editStockQuantity} onChange={(e) => setEditStockQuantity(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditingProduct(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Lưu cập nhật
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
