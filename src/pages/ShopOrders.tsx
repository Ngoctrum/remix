import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Link } from '@/lib/router-compat';
import { activationLabels, useActivationHistory } from '@/hooks/use-activation-history';
import {
  ShoppingBag, Copy, Star, Shield, Clock, CheckCircle, XCircle, Loader2, Eye, EyeOff, RefreshCw, Smartphone
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';

interface Order {
  id: string; product_id: string; stock_item_id: string | null;
  payment_type: string; coins_paid: number; status: string;
  warranty_expires_at: string | null; created_at: string;
  shop_products: { name: string; type: string; } | null;
  shop_stock_items: { credentials: string; } | null;
  has_review: boolean;
}

export default function ShopOrders() {
  const { user } = useAuth();
  const { records: activations, refreshing, error: trackingError, refresh } = useActivationHistory();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreds, setShowCreds] = useState<Record<string, boolean>>({});
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (user) fetchOrders(); }, [user]);

  const fetchOrders = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('shop_orders')
      .select('*, shop_products(name, type), shop_stock_items(credentials)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    // Check which orders have reviews
    const { data: reviewData } = await supabase
      .from('shop_reviews')
      .select('order_id')
      .eq('user_id', user.id);
    const reviewedIds = new Set(reviewData?.map((r: any) => r.order_id));

    setOrders((data as any[] ?? []).map(o => ({ ...o, has_review: reviewedIds.has(o.id) })));
    setLoading(false);
  };

  const copyCredentials = (creds: string) => {
    navigator.clipboard.writeText(creds);
    toast.success('Đã copy!');
  };

  const submitReview = async () => {
    if (!user || !reviewOrder) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from('shop_reviews').insert({
        user_id: user.id,
        product_id: reviewOrder.product_id,
        order_id: reviewOrder.id,
        rating,
        comment: comment.trim() || null,
      } as any);
      if (error) throw error;

      // Update avg_rating
      const { data: avgData } = await supabase
        .from('shop_reviews')
        .select('rating')
        .eq('product_id', reviewOrder.product_id);
      if (avgData && avgData.length > 0) {
        const avg = avgData.reduce((s: number, r: any) => s + r.rating, 0) / avgData.length;
        await supabase.from('shop_products').update({ avg_rating: Math.round(avg * 10) / 10 } as any).eq('id', reviewOrder.product_id);
      }

      toast.success('Đánh giá thành công!');
      setReviewOrder(null);
      setComment('');
      setRating(5);
      fetchOrders();
    } catch (e: any) {
      toast.error(e.message);
    }
    setSubmitting(false);
  };

  const statusConfig: Record<string, { label: string; icon: any; color: string }> = {
    completed: { label: 'Hoàn thành', icon: CheckCircle, color: 'text-primary' },
    pending: { label: 'Đang xử lý', icon: Clock, color: 'text-accent' },
    refunded: { label: 'Đã hoàn tiền', icon: XCircle, color: 'text-destructive' },
    cancelled: { label: 'Đã hủy', icon: XCircle, color: 'text-muted-foreground' },
  };

  if (loading) return (
    <UserLayout>
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-sakura" />
      </div>
    </UserLayout>
  );

  return (
    <UserLayout>
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-heading text-3xl text-gradient-sakura">ĐƠN HÀNG</h1>
          <p className="text-muted-foreground text-sm font-anime">Lịch sử mua hàng của bạn</p>
          <Button variant="outline" size="sm" disabled={refreshing} onClick={() => { void refresh(); void fetchOrders(); }}><RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />Cập nhật trạng thái</Button>
        </div>
        {trackingError && <p role="alert" className="text-sm text-destructive">{trackingError}</p>}

        {orders.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground/30" />
            <p className="text-muted-foreground font-anime">Chưa có đơn hàng nào</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(order => {
              const status = statusConfig[order.status] ?? statusConfig['pending']!;
              const StatusIcon = status.icon;
              const warrantyActive = order.warranty_expires_at && new Date(order.warranty_expires_at) > new Date();
              const activation = activations.find(item => item.stock_item_id === order.stock_item_id);
              const isUgphone = order.shop_products?.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes('ugphone');
              const publicCode = order.shop_stock_items?.credentials.match(/^MR-\d{3}-\d{3}$/)?.[0];

              return (
                <div key={order.id} className="p-4 rounded-2xl glass border border-border/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm">{order.shop_products?.name ?? 'Sản phẩm'}</h3>
                    <div className={`flex items-center gap-1 text-xs font-anime ${status.color}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {status.label}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{new Date(order.created_at).toLocaleDateString('vi-VN')}</span>
                    <span className="font-heading text-foreground">{order.coins_paid} coin</span>
                  </div>

                  {isUgphone && <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-sm">Kích hoạt: <span className={activation?.status === 'failed' ? 'text-destructive' : 'text-primary'}>{activation ? activationLabels[activation.status] ?? 'Chưa có kết quả' : 'Chưa ghi nhận kích hoạt'}</span>{activation?.queue_position ? ` · Vị trí #${activation.queue_position}` : ''}</p>
                    {activation?.device_status && <p className="text-xs text-muted-foreground">{activation.device_status === 'ready' ? 'Đã lấy máy' : 'Lấy máy chưa thành công'}{activation.server ? ` · ${activation.server}` : ''}</p>}
                    {activation && <p className="text-xs text-muted-foreground">Cập nhật: {new Date(activation.updated_at).toLocaleString('vi-VN')}</p>}
                    {order.status === 'completed' && <Button variant="outline" size="sm" asChild><Link to={`/ugphone${activation ? `?view=history${publicCode ? `&code=${encodeURIComponent(publicCode)}` : ''}` : publicCode ? `?code=${encodeURIComponent(publicCode)}` : ''}`}><Smartphone className="w-4 h-4 mr-2" />{activation ? 'Theo dõi kích hoạt' : 'Kích hoạt'}</Link></Button>}
                  </div>}

                  {/* Credentials */}
                  {order.status === 'completed' && order.shop_stock_items?.credentials && (
                    <div className="p-3 rounded-xl bg-muted/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground font-anime">Thông tin</span>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs"
                            onClick={() => setShowCreds(prev => ({ ...prev, [order.id]: !prev[order.id] }))}
                          >
                            {showCreds[order.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs"
                            onClick={() => { if (order.shop_stock_items?.credentials) copyCredentials(order.shop_stock_items.credentials); }}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs font-mono break-all">
                        {showCreds[order.id] ? order.shop_stock_items.credentials : '••••••••••••'}
                      </p>
                    </div>
                  )}

                  {/* Warranty */}
                  {warrantyActive && (
                    <div className="flex items-center gap-1 text-xs text-primary font-anime">
                      <Shield className="w-3 h-3" />
                      BH đến {order.warranty_expires_at ? new Date(order.warranty_expires_at).toLocaleDateString('vi-VN') : ''}
                    </div>
                  )}

                  {/* Review button */}
                  {order.status === 'completed' && !order.has_review && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full text-xs font-anime gap-1"
                      onClick={() => { setReviewOrder(order); setRating(5); setComment(''); }}
                    >
                      <Star className="w-3 h-3" /> Đánh giá sản phẩm
                    </Button>
                  )}
                  {order.has_review && (
                    <p className="text-[10px] text-muted-foreground font-anime text-center">✅ Đã đánh giá</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Review Dialog */}
      <Dialog open={!!reviewOrder} onOpenChange={() => setReviewOrder(null)}>
        <DialogContent className="glass border-border/50">
          <DialogHeader>
            <DialogTitle className="font-heading">Đánh giá sản phẩm</DialogTitle>
            <DialogDescription>{reviewOrder?.shop_products?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} onClick={() => setRating(s)}>
                  <Star className={`w-8 h-8 transition-all ${s <= rating ? 'text-accent fill-current scale-110' : 'text-muted-foreground/30'}`} />
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Nhận xét (tùy chọn)..."
              value={comment}
              onChange={e => setComment(e.target.value)}
              className="glass border-border/50"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewOrder(null)}>Hủy</Button>
            <Button onClick={submitReview} disabled={submitting} className="bg-gradient-sakura font-anime gap-1">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
              Gửi đánh giá
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}
