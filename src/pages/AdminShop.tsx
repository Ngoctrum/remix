import { invokeApi } from '@/lib/api';
import { confirmDialog } from '@/components/AppDialogs';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  ShoppingBag, Plus, Trash2, Edit, Package, Tag, BarChart3,
  Loader2, RefreshCw, Upload, Zap, Gift, ShoppingCart, ArrowUpDown, Copy
} from 'lucide-react';

export default function AdminShop() {
  const [tab, setTab] = useState('products');

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-r from-purple-500 to-sakura flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl text-gradient-sakura">QUẢN LÝ SHOP</h1>
            <p className="text-xs text-muted-foreground font-anime">Sản phẩm, kho hàng, đơn hàng, mã giảm giá</p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="glass w-full grid grid-cols-2 sm:grid-cols-4 h-auto">
            <TabsTrigger value="products" className="text-xs font-anime">Sản phẩm</TabsTrigger>
            <TabsTrigger value="orders" className="text-xs font-anime">Đơn hàng</TabsTrigger>
            <TabsTrigger value="coupons" className="text-xs font-anime">Coupon</TabsTrigger>
            <TabsTrigger value="stats" className="text-xs font-anime">Thống kê</TabsTrigger>
          </TabsList>

          <TabsContent value="products"><ProductsTab /></TabsContent>
          <TabsContent value="orders"><OrdersTab /></TabsContent>
          <TabsContent value="coupons"><CouponsTab /></TabsContent>
          <TabsContent value="stats"><StatsTab /></TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

// =================== PRODUCTS TAB ===================
function ProductsTab() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showStock, setShowStock] = useState<any | null>(null);
  const [showCatForm, setShowCatForm] = useState(false);
  const [editProduct, setEditProduct] = useState<any | null>(null);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [bulkCreds, setBulkCreds] = useState('');
  const [bulkNote, setBulkNote] = useState('');
  const [stockFilter, setStockFilter] = useState('all');

  // Form state
  const [form, setForm] = useState({
    name: '', description: '', image_url: '', type: 'account' as string,
    price_coins: 0, price_money: 0, discount_percent: 0, warranty_days: 0,
    category_id: '', is_featured: false, is_active: true,
    flash_sale_until: '', flash_sale_price_coins: 0,
  });
  const [catForm, setCatForm] = useState({ name: '', icon: '📦', description: '' });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    const [{ data: p }, { data: c }] = await Promise.all([
      supabase.from('shop_products').select('*, shop_categories(name, icon)').order('created_at', { ascending: false }),
      supabase.from('shop_categories').select('*').order('sort_order'),
    ]);
    setProducts(p ?? []);
    setCategories(c ?? []);
    setLoading(false);
  };

  const openEdit = (p: any) => {
    setEditProduct(p);
    setForm({
      name: p.name, description: p.description || '', image_url: p.image_url || '',
      type: p.type, price_coins: p.price_coins, price_money: p.price_money,
      discount_percent: p.discount_percent, warranty_days: p.warranty_days,
      category_id: p.category_id || '', is_featured: p.is_featured, is_active: p.is_active,
      flash_sale_until: p.flash_sale_until ? p.flash_sale_until.slice(0, 16) : '',
      flash_sale_price_coins: p.flash_sale_price_coins || 0,
    });
    setShowForm(true);
  };

  const openNew = () => {
    setEditProduct(null);
    setForm({
      name: '', description: '', image_url: '', type: 'account',
      price_coins: 0, price_money: 0, discount_percent: 0, warranty_days: 0,
      category_id: '', is_featured: false, is_active: true,
      flash_sale_until: '', flash_sale_price_coins: 0,
    });
    setShowForm(true);
  };

  const saveProduct = async () => {
    if (!form.name.trim()) { toast.error('Tên không được trống'); return; }
    const payload: any = {
      ...form,
      category_id: form.category_id || null,
      flash_sale_until: form.flash_sale_until || null,
      flash_sale_price_coins: form.flash_sale_price_coins || null,
    };
    try {
      if (editProduct) {
        const { error } = await supabase.from('shop_products').update(payload).eq('id', editProduct.id);
        if (error) throw error;
        toast.success('Đã cập nhật!');
      } else {
        const { error } = await supabase.from('shop_products').insert(payload);
        if (error) throw error;
        toast.success('Đã tạo sản phẩm!');
      }
      setShowForm(false);
      fetchAll();
    } catch (e: any) { toast.error(e.message); }
  };

  const deleteProduct = async (id: string) => {
    if (!(await confirmDialog({ title: 'Xóa sản phẩm này?', description: 'Sản phẩm sẽ bị gỡ khỏi cửa hàng.', confirmText: 'Xóa', destructive: true }))) return;
    await supabase.from('shop_products').delete().eq('id', id);
    toast.success('Đã xóa');
    fetchAll();
  };

  const openStock = async (product: any) => {
    setShowStock(product);
    setBulkCreds('');
    const { data } = await supabase.from('shop_stock_items').select('*').eq('product_id', product.id).order('created_at', { ascending: false });
    setStockItems(data ?? []);
  };

  const addBulkStock = async () => {
    if (!showStock || !bulkCreds.trim()) return;
    const lines = bulkCreds.split('\n').filter(l => l.trim());
    const batchId = `B${Date.now().toString(36).toUpperCase()}`;
    const items = lines.map(l => ({
      product_id: showStock.id,
      credentials: l.trim(),
      note: bulkNote.trim() || null,
      batch_id: batchId,
    }));
    const { error } = await supabase.from('shop_stock_items').insert(items as any);
    if (error) { toast.error(error.message); return; }
    toast.success(`Đã thêm ${items.length} mục vào kho! (Batch: ${batchId})`);
    setBulkCreds('');
    setBulkNote('');
    openStock(showStock);
  };

  const deleteStockItem = async (id: string) => {
    await supabase.from('shop_stock_items').delete().eq('id', id);
    toast.success('Đã xóa');
    if (showStock) openStock(showStock);
  };

  const saveCategory = async () => {
    if (!catForm.name.trim()) return;
    const { error } = await supabase.from('shop_categories').insert(catForm as any);
    if (error) { toast.error(error.message); return; }
    toast.success('Đã tạo danh mục!');
    setShowCatForm(false);
    setCatForm({ name: '', icon: '📦', description: '' });
    fetchAll();
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" onClick={openNew} className="bg-gradient-sakura font-anime gap-1 text-xs">
          <Plus className="w-3 h-3" /> Thêm sản phẩm
        </Button>
        <Button size="sm" variant="outline" onClick={() => setShowCatForm(true)} className="font-anime gap-1 text-xs">
          <Plus className="w-3 h-3" /> Thêm danh mục
        </Button>
        <Button size="sm" variant="outline" onClick={fetchAll} className="font-anime gap-1 text-xs">
          <RefreshCw className="w-3 h-3" /> Refresh
        </Button>
      </div>

      {/* Categories summary */}
      {categories.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {categories.map(c => (
            <span key={c.id} className="px-3 py-1 rounded-lg glass text-xs font-anime">
              {c.icon} {c.name}
            </span>
          ))}
        </div>
      )}

      {/* Products list */}
      <div className="space-y-2">
        {products.map(p => (
          <div key={p.id} className="p-3 rounded-xl glass border border-border/50 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-sm truncate">{p.name}</h3>
                {!p.is_active && <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Ẩn</span>}
                {p.is_featured && <span className="text-[9px] px-1.5 py-0.5 rounded bg-accent/20 text-accent">⭐</span>}
              </div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span>{p.shop_categories?.icon} {p.shop_categories?.name || 'Chưa phân loại'}</span>
                <span>{p.price_coins} coin</span>
                <span>{p.type}</span>
                <span>Bán: {p.total_sold}</span>
              </div>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => openStock(p)}>
                <Package className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => openEdit(p)}>
                <Edit className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive" onClick={() => deleteProduct(p.id)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ))}
        {products.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Chưa có sản phẩm nào</p>}
      </div>

      {/* Product Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="glass border-border/50 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">{editProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</DialogTitle>
            <DialogDescription>Điền thông tin sản phẩm</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Tên sản phẩm *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="glass" />
            <Textarea placeholder="Mô tả" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="glass" rows={2} />
            <Input placeholder="URL hình ảnh" value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))} className="glass" />
            
            <div className="grid grid-cols-2 gap-2">
              <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                <SelectTrigger className="glass"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="account">👤 Tài khoản</SelectItem>
                  <SelectItem value="code">🔑 Mã code</SelectItem>
                  <SelectItem value="service">⚙️ Dịch vụ</SelectItem>
                </SelectContent>
              </Select>
              <Select value={form.category_id || '_none'} onValueChange={v => setForm(f => ({ ...f, category_id: v === '_none' ? '' : v }))}>
                <SelectTrigger className="glass"><SelectValue placeholder="Danh mục" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">Chưa phân loại</SelectItem>
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground">Giá (coin)</label>
                <Input type="number" value={form.price_coins} onChange={e => setForm(f => ({ ...f, price_coins: +e.target.value }))} className="glass" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Giá (VNĐ)</label>
                <Input type="number" value={form.price_money} onChange={e => setForm(f => ({ ...f, price_money: +e.target.value }))} className="glass" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground">Giảm giá (%)</label>
                <Input type="number" value={form.discount_percent} onChange={e => setForm(f => ({ ...f, discount_percent: +e.target.value }))} className="glass" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Bảo hành (ngày)</label>
                <Input type="number" value={form.warranty_days} onChange={e => setForm(f => ({ ...f, warranty_days: +e.target.value }))} className="glass" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground">Flash Sale đến</label>
                <Input type="datetime-local" value={form.flash_sale_until} onChange={e => setForm(f => ({ ...f, flash_sale_until: e.target.value }))} className="glass" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Giá Flash (coin)</label>
                <Input type="number" value={form.flash_sale_price_coins} onChange={e => setForm(f => ({ ...f, flash_sale_price_coins: +e.target.value }))} className="glass" />
              </div>
            </div>

            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={form.is_featured} onChange={e => setForm(f => ({ ...f, is_featured: e.target.checked }))} />
                Nổi bật
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                Hiển thị
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Hủy</Button>
            <Button onClick={saveProduct} className="bg-gradient-sakura font-anime">Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stock Dialog */}
      <Dialog open={!!showStock} onOpenChange={() => setShowStock(null)}>
        <DialogContent className="glass border-border/50 max-h-[85vh] overflow-y-auto max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">Kho: {showStock?.name}</DialogTitle>
            <DialogDescription>Quản lý tài khoản/code trong kho</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-lg glass text-center">
                <p className="font-heading text-lg text-primary">{stockItems.filter(s => s.status === 'available').length}</p>
                <p className="text-[10px] text-muted-foreground">Còn hàng</p>
              </div>
              <div className="p-2 rounded-lg glass text-center">
                <p className="font-heading text-lg text-destructive">{stockItems.filter(s => s.status === 'sold').length}</p>
                <p className="text-[10px] text-muted-foreground">Đã bán</p>
              </div>
              <div className="p-2 rounded-lg glass text-center">
                <p className="font-heading text-lg text-accent">{stockItems.filter(s => s.status === 'reserved').length}</p>
                <p className="text-[10px] text-muted-foreground">Đã giữ</p>
              </div>
            </div>

            {/* Bulk import */}
            <div className="space-y-2 p-3 rounded-xl border border-border/50">
              <label className="text-xs text-muted-foreground font-anime flex items-center gap-1">
                <Upload className="w-3 h-3" /> Thêm hàng loạt (mỗi dòng 1 tài khoản/code)
              </label>
              <Textarea
                placeholder="user1:pass1&#10;user2:pass2&#10;CODE-ABC-123"
                value={bulkCreds}
                onChange={e => setBulkCreds(e.target.value)}
                className="glass font-mono text-xs"
                rows={4}
              />
              <div className="flex gap-2">
                <Input
                  placeholder="Ghi chú đợt nhập (tùy chọn)"
                  value={bulkNote}
                  onChange={e => setBulkNote(e.target.value)}
                  className="glass text-xs flex-1"
                />
              </div>
              <Button size="sm" onClick={addBulkStock} className="bg-gradient-sakura font-anime gap-1 text-xs w-full">
                <Upload className="w-3 h-3" /> Import ({bulkCreds.split('\n').filter(l => l.trim()).length} mục)
              </Button>
            </div>

            {/* Stock filter */}
            <div className="flex gap-1">
              {['all', 'available', 'sold', 'reserved'].map(f => (
                <button
                  key={f}
                  onClick={() => setStockFilter(f)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-anime transition-all ${
                    stockFilter === f ? 'glass-sakura text-sakura' : 'glass text-muted-foreground'
                  }`}
                >
                  {f === 'all' ? 'Tất cả' : f === 'available' ? 'Còn hàng' : f === 'sold' ? 'Đã bán' : 'Đã giữ'}
                </button>
              ))}
            </div>

            {/* Stock list */}
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {stockItems
                .filter(s => stockFilter === 'all' || s.status === stockFilter)
                .map(item => (
                <div key={item.id} className="flex items-center gap-2 p-2 rounded-lg glass text-xs group">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${item.status === 'available' ? 'bg-primary' : item.status === 'sold' ? 'bg-destructive' : 'bg-accent'}`} />
                  <div className="flex-1 min-w-0">
                    <span className="font-mono truncate block">{item.credentials}</span>
                    {item.note && <span className="text-muted-foreground text-[10px]">{item.note}</span>}
                    {item.batch_id && <span className="text-muted-foreground/50 text-[10px] ml-1">#{item.batch_id}</span>}
                  </div>
                  <span className="text-muted-foreground shrink-0">{item.status}</span>
                  {item.status === 'available' && (
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => deleteStockItem(item.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              ))}
              {stockItems.filter(s => stockFilter === 'all' || s.status === stockFilter).length === 0 && (
                <p className="text-center text-muted-foreground text-xs py-4">Không có mục nào</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Category Form Dialog */}
      <Dialog open={showCatForm} onOpenChange={setShowCatForm}>
        <DialogContent className="glass border-border/50">
          <DialogHeader>
            <DialogTitle className="font-heading">Thêm danh mục</DialogTitle>
            <DialogDescription>Tạo danh mục sản phẩm mới</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Tên danh mục" value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} className="glass" />
            <Input placeholder="Icon (emoji)" value={catForm.icon} onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))} className="glass" />
            <Input placeholder="Mô tả" value={catForm.description} onChange={e => setCatForm(f => ({ ...f, description: e.target.value }))} className="glass" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCatForm(false)}>Hủy</Button>
            <Button onClick={saveCategory} className="bg-gradient-sakura font-anime">Tạo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// =================== ORDERS TAB ===================
function OrdersTab() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestIds, setRequestIds] = useState<Record<string, string | null>>({});
  const [requestError, setRequestError] = useState('');

  useEffect(() => { fetchOrders(); }, []);

  const fetchOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('shop_orders')
      .select('*, shop_products(name)')
      .order('created_at', { ascending: false })
      .limit(100);
    setOrders(data ?? []);
    setRequestIds({});
    setRequestError('');
    if (error) toast.error('Không tải được đơn hàng');
    if (data?.length) {
      const { data: requests, error: readError } = await invokeApi('ugphone', { body: { action: 'admin_order_requests', order_ids: data.map(order => order.id) } });
      if (readError || requests?.error) setRequestError('Không tải được Request ID. Vui lòng thử làm mới.');
      else setRequestIds(Object.fromEntries((requests?.orders ?? []).map((order: { order_id: string; request_id: string | null }) => [order.order_id, order.request_id])));
    }
    setLoading(false);
  };

  const copyRequest = async (requestId: string) => {
    try { await navigator.clipboard.writeText(requestId); toast.success('Đã copy Request ID'); }
    catch { toast.error('Không thể copy Request ID'); }
  };

  const refundOrder = async (orderId: string) => {
    if (!(await confirmDialog({ title: 'Hoàn tiền đơn hàng này?', description: 'Coin sẽ được trả lại cho khách.', confirmText: 'Hoàn tiền', destructive: true }))) return;
    const { data, error } = await supabase.rpc('shop_refund', { _order_id: orderId });
    if (error || !data) { toast.error(error?.message || 'Lỗi'); return; }
    toast.success('Đã hoàn tiền!');
    fetchOrders();
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  const statusColors: Record<string, string> = {
    completed: 'text-primary', pending: 'text-accent', refunded: 'text-destructive', cancelled: 'text-muted-foreground'
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Tổng: {orders.length} đơn</p>
        <Button size="sm" variant="outline" onClick={fetchOrders} className="text-xs gap-1"><RefreshCw className="w-3 h-3" /> Refresh</Button>
      </div>
      {orders.map(o => (
        <div key={o.id} className="p-3 rounded-xl glass border border-border/50 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-sm">{o.shop_products?.name}</h3>
            <span className={`text-xs font-anime ${statusColors[o.status]}`}>{o.status}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>👤 {o.user_id?.slice(0, 8)}...</span>
            <span>{o.coins_paid} coin</span>
            <span>{new Date(o.created_at).toLocaleDateString('vi-VN')}</span>
          </div>
          {/ug\s*phone/i.test(o.shop_products?.name ?? '') && <div className="flex items-center gap-2 pt-2 min-w-0">
            <span className="text-xs text-muted-foreground shrink-0">Request ID:</span>
            <span className="font-mono text-xs break-all min-w-0">{requestIds[o.id] || (requestError ? 'Không tải được' : 'Chưa có Request ID')}</span>
            {requestIds[o.id] && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Copy Request ID đơn ${o.id.slice(0, 8)}`} title="Copy Request ID" onClick={() => { const id = requestIds[o.id]; if (id) void copyRequest(id); }}><Copy className="h-4 w-4" /></Button>}
          </div>}
          {o.status === 'completed' && (
            <Button size="sm" variant="outline" className="text-[10px] h-7 text-destructive" onClick={() => refundOrder(o.id)}>
              Hoàn tiền
            </Button>
          )}
        </div>
      ))}
      {requestError && <p role="alert" className="text-sm text-destructive">{requestError}</p>}
      {orders.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Chưa có đơn hàng</p>}
    </div>
  );
}

// =================== COUPONS TAB ===================
function CouponsTab() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    code: '', discount_percent: 0, discount_coins: 0,
    max_uses: 1, min_order_coins: 0, expires_at: '',
  });

  useEffect(() => { fetchCoupons(); }, []);

  const fetchCoupons = async () => {
    setLoading(true);
    const { data } = await supabase.from('shop_coupons').select('*').order('created_at', { ascending: false });
    setCoupons(data ?? []);
    setLoading(false);
  };

  const saveCoupon = async () => {
    if (!form.code.trim()) { toast.error('Mã không được trống'); return; }
    const payload: any = {
      ...form,
      code: form.code.toUpperCase(),
      expires_at: form.expires_at || null,
    };
    const { error } = await supabase.from('shop_coupons').insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success('Đã tạo coupon!');
    setShowForm(false);
    setForm({ code: '', discount_percent: 0, discount_coins: 0, max_uses: 1, min_order_coins: 0, expires_at: '' });
    fetchCoupons();
  };

  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from('shop_coupons').update({ is_active: !active } as any).eq('id', id);
    fetchCoupons();
  };

  const deleteCoupon = async (id: string) => {
    if (!(await confirmDialog({ title: 'Xóa coupon này?', confirmText: 'Xóa', destructive: true }))) return;
    await supabase.from('shop_coupons').delete().eq('id', id);
    toast.success('Đã xóa');
    fetchCoupons();
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <Button size="sm" onClick={() => setShowForm(true)} className="bg-gradient-sakura font-anime gap-1 text-xs">
        <Plus className="w-3 h-3" /> Tạo coupon
      </Button>

      {coupons.map(c => (
        <div key={c.id} className="p-3 rounded-xl glass border border-border/50 flex items-center gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm">{c.code}</span>
              {!c.is_active && <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Tắt</span>}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {c.discount_percent > 0 && <span>-{c.discount_percent}% </span>}
              {c.discount_coins > 0 && <span>-{c.discount_coins} coin </span>}
              <span>| {c.used_count}/{c.max_uses} lần</span>
              {c.expires_at && <span> | HSD: {new Date(c.expires_at).toLocaleDateString('vi-VN')}</span>}
            </div>
          </div>
          <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => toggleActive(c.id, c.is_active)}>
            {c.is_active ? 'Tắt' : 'Bật'}
          </Button>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive" onClick={() => deleteCoupon(c.id)}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      ))}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="glass border-border/50">
          <DialogHeader>
            <DialogTitle className="font-heading">Tạo mã giảm giá</DialogTitle>
            <DialogDescription>Tạo coupon mới cho shop</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Mã coupon (VD: SALE50)" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} className="glass font-mono" />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground">Giảm %</label>
                <Input type="number" value={form.discount_percent} onChange={e => setForm(f => ({ ...f, discount_percent: +e.target.value }))} className="glass" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Giảm coin</label>
                <Input type="number" value={form.discount_coins} onChange={e => setForm(f => ({ ...f, discount_coins: +e.target.value }))} className="glass" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground">Số lần dùng tối đa</label>
                <Input type="number" value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: +e.target.value }))} className="glass" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Đơn tối thiểu (coin)</label>
                <Input type="number" value={form.min_order_coins} onChange={e => setForm(f => ({ ...f, min_order_coins: +e.target.value }))} className="glass" />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground">Hạn sử dụng</label>
              <Input type="datetime-local" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} className="glass" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Hủy</Button>
            <Button onClick={saveCoupon} className="bg-gradient-sakura font-anime">Tạo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// =================== STATS TAB ===================
function StatsTab() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    setLoading(true);
    const [{ data: orders }, { data: products }] = await Promise.all([
      supabase.from('shop_orders').select('coins_paid, status, created_at'),
      supabase.from('shop_products').select('total_sold, price_coins'),
    ]);

    const completed = (orders ?? []).filter((o: any) => o.status === 'completed');
    const totalRevenue = completed.reduce((s: number, o: any) => s + o.coins_paid, 0);
    const totalOrders = completed.length;
    const totalProducts = (products ?? []).length;
    const totalSold = (products ?? []).reduce((s: number, p: any) => s + p.total_sold, 0);

    setStats({ totalRevenue, totalOrders, totalProducts, totalSold });
    setLoading(false);
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  const cards = [
    { label: 'Doanh thu (coin)', value: stats?.totalRevenue ?? 0, icon: BarChart3, color: 'from-accent to-orange-400' },
    { label: 'Đơn hàng', value: stats?.totalOrders ?? 0, icon: ShoppingCart, color: 'from-primary to-cyan-400' },
    { label: 'Sản phẩm', value: stats?.totalProducts ?? 0, icon: Package, color: 'from-purple-500 to-sakura' },
    { label: 'Đã bán', value: stats?.totalSold ?? 0, icon: Gift, color: 'from-pink-400 to-rose-400' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map(c => (
        <div key={c.label} className="p-4 rounded-2xl glass border border-border/50 space-y-2">
          <div className={`w-8 h-8 rounded-xl bg-linear-to-r ${c.color} flex items-center justify-center`}>
            <c.icon className="w-4 h-4 text-white" />
          </div>
          <p className="font-heading text-2xl">{c.value.toLocaleString()}</p>
          <p className="text-[10px] text-muted-foreground font-anime">{c.label}</p>
        </div>
      ))}
    </div>
  );
}
