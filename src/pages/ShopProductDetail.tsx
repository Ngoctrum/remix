import { invokeApi } from '@/lib/api';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { SandboxNotice, useSandboxMode } from '@/components/SandboxMode';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { fireConfetti } from '@/lib/confetti';
import {
  ArrowLeft, Star, Zap, Tag, Shield, Package, ShoppingCart,
  Loader2, Clock, CheckCircle, Users, TrendingUp, Sparkles,
  ChevronLeft, ChevronRight, Timer
} from 'lucide-react';

interface Product {
  id: string; name: string; description: string | null; image_url: string | null;
  type: string; price_coins: number; price_money: number;
  discount_percent: number; warranty_days: number;
  is_featured: boolean; flash_sale_until: string | null;
  flash_sale_price_coins: number | null; total_sold: number;
  avg_rating: number; category_id: string | null;
  stock_count?: number;
  shop_categories?: { name: string; icon: string } | null;
}

interface Review {
  id: string; rating: number; comment: string | null; created_at: string;
  profiles?: { username: string; avatar_url: string | null } | null;
}

// Countdown component for flash sales
function FlashSaleCountdown({ until }: { until: string }) {
  const [timeLeft, setTimeLeft] = useState('');
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const calc = () => {
      const diff = new Date(until).getTime() - Date.now();
      if (diff <= 0) { setExpired(true); setTimeLeft('Đã kết thúc'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };
    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [until]);

  if (expired) return null;

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-destructive/10 border border-destructive/20">
      <Timer className="w-4 h-4 text-destructive animate-pulse" />
      <div className="flex-1">
        <p className="text-xs font-anime text-destructive">⚡ Flash Sale kết thúc sau</p>
      </div>
      <div className="flex gap-1">
        {timeLeft.split(':').map((unit, i) => (
          <span key={i} className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-destructive text-destructive-foreground font-heading text-sm">
            {unit}
          </span>
        ))}
      </div>
    </div>
  );
}

// Image carousel component
function ImageCarousel({ images, alt }: { images: string[]; alt: string }) {
  const [current, setCurrent] = useState(0);

  if (images.length === 0) return null;

  return (
    <div className="relative rounded-2xl overflow-hidden group">
      <img
        src={images[current]}
        alt={`${alt} ${current + 1}`}
        className="w-full h-56 sm:h-72 object-cover transition-all duration-500"
      />
      <div className="absolute inset-0 bg-linear-to-t from-background/80 via-transparent to-transparent" />

      {images.length > 1 && (
        <>
          <button
            onClick={() => setCurrent(prev => (prev - 1 + images.length) % images.length)}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full glass opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrent(prev => (prev + 1) % images.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full glass opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === current ? 'bg-white w-4' : 'bg-white/40'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function ShopProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const sandbox = useSandboxMode();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [couponCode, setCouponCode] = useState('');
  const [buying, setBuying] = useState(false);
  const [coupon, setCoupon] = useState<{ code: string; discount: number; final: number } | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => { if (id) fetchProduct(); }, [id]);

  const fetchProduct = async () => {
    setLoading(true);
    const [{ data: prod }, { data: stockData }] = await Promise.all([
      supabase.from('shop_products').select('*, shop_categories(name, icon)').eq('id', id!).single(),
      supabase.from('shop_stock_items').select('id').eq('product_id', id!).eq('status', 'available'),
    ]);

    if (!prod) { setLoading(false); return; }
    setProduct({ ...(prod as any), stock_count: (prod as any).external_id ? ((prod as any).external_stock ?? 0) : (stockData?.length ?? 0) });
    // Supplier items: refresh how many the shop can really deliver right now.
    if ((prod as any).external_id) {
      invokeApi('parent-site', { body: { action: 'stock', product_id: id } }).then(({ data }) => {
        const n = Number((data as any)?.stock);
        if (Number.isFinite(n)) setProduct(p => (p ? { ...p, stock_count: n } : p));
      }).catch(() => {});
    }

    const { data: revs } = await supabase
      .from('shop_reviews')
      .select('*, profiles!inner(username, avatar_url)')
      .eq('product_id', id!)
      .order('created_at', { ascending: false })
      .limit(20);
    setReviews((revs as any[]) ?? []);
    setLoading(false);
  };

  const getEffectivePrice = (p: Product) => {
    if (p.flash_sale_until && new Date(p.flash_sale_until) > new Date() && p.flash_sale_price_coins) {
      return p.flash_sale_price_coins;
    }
    let price = p.price_coins;
    if (p.discount_percent > 0) price = Math.round(price * (1 - p.discount_percent / 100));
    return price;
  };

  const handleBuy = async () => {
    if (!user || !product) return;
    setBuying(true);
    const pending = toast.loading(`Đang xử lý đơn ${quantity} sản phẩm...`, { description: 'Vui lòng không đóng trang.' });
    try {
      let result: any;
      if (sandbox && !(product as any).external_id) {
        // Test mode: own-stock products are simulated too, so no coins or stock change.
        result = { success: true, sandbox: true, quantity, message: `[Thử nghiệm] Đã giả lập mua ${quantity} sản phẩm, không trừ coin.` };
      } else if ((product as any).external_id) {
        const { data, error } = await invokeApi('parent-site', { body: { action: 'buy', product_id: product.id, quantity, coupon_code: couponCode || null } });
        if (error) throw error;
        result = data;
      } else {
        let sold = 0;
        for (let i = 0; i < quantity; i++) {
          const { data, error } = await supabase.rpc('shop_purchase', {
            _user_id: user.id,
            _product_id: product.id,
            ...(couponCode && i === 0 ? { _coupon_code: couponCode } : {}),
          });
          if (error) throw error;
          if (!(data as any)?.success) { if (!sold) result = data; break; }
          sold++;
        }
        if (sold) result = { success: true, quantity: sold, message: sold === quantity ? `Mua thành công ${sold} sản phẩm!` : `Đã mua ${sold}/${quantity} sản phẩm, phần còn lại chưa bị trừ coin.` };
      }
      toast.dismiss(pending);
      if (result?.sandbox) {
        toast.info('Chế độ thử nghiệm', { description: result.message });
      } else if (result?.success) {
        fireConfetti();
        toast.success(result.message, {
          description: 'Mã đã nằm trong Đơn hàng của bạn. Đang chuyển tới Đơn hàng...',
          action: { label: 'Xem ngay', onClick: () => navigate('/shop/orders') },
        });
        await refreshProfile();
        setTimeout(() => navigate('/shop/orders'), 1200);
      } else if (result?.code === 'insufficient_stock') {
        const left = Number(result.available) || 0;
        setProduct(p => (p ? { ...p, stock_count: left } : p));
        setQuantity(q => Math.max(1, Math.min(q, left || 1)));
        toast.warning('Kho hàng không đủ', { description: result.message });
      } else {
        toast.error('Chưa mua được', { description: result?.message ?? 'Vui lòng thử lại sau. Coin của bạn chưa bị trừ.' });
      }
    } catch {
      toast.dismiss(pending);
      toast.error('Chưa mua được', { description: 'Kết nối bị gián đoạn. Vui lòng kiểm tra Đơn hàng trước khi thử lại.' });
    }
    setBuying(false);
  };

  const typeLabels: Record<string, string> = { account: 'Tài khoản', code: 'Mã code', service: 'Dịch vụ' };
  const typeIcons: Record<string, string> = { account: '👤', code: '🔑', service: '⚙️' };

  if (loading) return (
    <UserLayout>
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-sakura" />
      </div>
    </UserLayout>
  );

  if (!product) return (
    <UserLayout>
      <div className="text-center py-20 space-y-4">
        <Package className="w-16 h-16 mx-auto text-muted-foreground/30" />
        <p className="text-muted-foreground font-anime">Không tìm thấy sản phẩm</p>
        <Button variant="outline" onClick={() => navigate('/shop')} className="font-anime gap-2">
          <ArrowLeft className="w-4 h-4" /> Về shop
        </Button>
      </div>
    </UserLayout>
  );

  const effectivePrice = getEffectivePrice(product);
  const isFlashSale = product.flash_sale_until && new Date(product.flash_sale_until) > new Date();
  const hasDiscount = product.discount_percent > 0 || isFlashSale;
  const unitPrice = coupon && coupon.code === couponCode ? coupon.final : effectivePrice;
  const stockLeft = product.stock_count ?? 0;
  const maxQty = Math.max(1, Math.min(50, stockLeft));
  const finalPrice = unitPrice + effectivePrice * (quantity - 1);
  const canBuy = sandbox || (profile?.coins ?? 0) >= finalPrice;
  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    if (!user) { toast.error('Bạn cần đăng nhập để dùng mã'); return; }
    setCheckingCoupon(true);
    const { data, error } = await supabase.rpc('check_coupon' as any, { _code: couponCode, _price: effectivePrice });
    setCheckingCoupon(false);
    const r = data as any;
    if (error || !r?.valid) { setCoupon(null); toast.error(r?.message ?? 'Không kiểm tra được mã'); return; }
    setCoupon({ code: couponCode, discount: r.discount, final: r.final });
    toast.success(`Đã áp dụng mã, giảm ${r.discount} coin`);
  };
  const ratingDistribution = [5, 4, 3, 2, 1].map(r => ({
    star: r,
    count: reviews.filter(rev => rev.rating === r).length,
  }));

  // Build image array - in future could support multiple images
  const images = product.image_url ? [product.image_url] : [];

  return (
    <UserLayout>
      <div className="space-y-6 pb-6">
        <SandboxNotice />
        {/* Back button */}
        <button onClick={() => navigate('/shop')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors font-anime">
          <ArrowLeft className="w-4 h-4" /> Quay lại shop
        </button>

        {/* Image carousel or placeholder */}
        {images.length > 0 ? (
          <div className="relative">
            <ImageCarousel images={images} alt={product.name} />
            {/* Badges on image */}
            <div className="absolute top-3 right-3 flex gap-2 z-10">
              {isFlashSale && (
                <span className="px-3 py-1 rounded-full bg-destructive text-destructive-foreground text-xs font-anime flex items-center gap-1 shadow-lg">
                  <Zap className="w-3 h-3" /> Flash Sale
                </span>
              )}
              {product.is_featured && (
                <span className="px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-anime flex items-center gap-1 shadow-lg">
                  <Sparkles className="w-3 h-3" /> Nổi bật
                </span>
              )}
            </div>
            {product.discount_percent > 0 && (
              <div className="absolute top-3 left-3 z-10">
                <span className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-anime shadow-lg">
                  -{product.discount_percent}%
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-40 rounded-2xl glass flex items-center justify-center relative">
            <span className="text-6xl">{typeIcons[product.type]}</span>
            <div className="absolute top-3 right-3 flex gap-2">
              {isFlashSale && (
                <span className="px-3 py-1 rounded-full bg-destructive text-destructive-foreground text-xs font-anime flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Flash Sale
                </span>
              )}
            </div>
          </div>
        )}

        {/* Flash Sale Countdown */}
        {isFlashSale && product.flash_sale_until && (
          <FlashSaleCountdown until={product.flash_sale_until} />
        )}

        {/* Product info */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              {product.shop_categories && (
                <span className="text-xs text-muted-foreground font-anime">
                  {product.shop_categories.icon} {product.shop_categories.name}
                </span>
              )}
              <h1 className="font-heading text-2xl">{product.name}</h1>
            </div>
            <span className="shrink-0 px-3 py-1 rounded-lg glass text-xs font-anime">
              {typeLabels[product.type]}
            </span>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>{product.total_sold} đã bán</span>
            </div>
            {product.avg_rating > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-accent">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{Number(product.avg_rating).toFixed(1)} ({reviews.length} đánh giá)</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Package className="w-3.5 h-3.5" />
              <span className={product.stock_count === 0 ? 'text-destructive' : ''}>
                {product.stock_count === 0 ? 'Hết hàng' : `Kho: ${product.stock_count}`}
              </span>
            </div>
            {product.warranty_days > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-primary">
                <Shield className="w-3.5 h-3.5" />
                <span>BH {product.warranty_days} ngày</span>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div className="space-y-2">
            <h2 className="font-heading text-sm">MÔ TẢ SẢN PHẨM</h2>
            <div className="p-4 rounded-xl glass border border-border/50">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{product.description}</p>
            </div>
          </div>
        )}

        {/* Price card */}
        <div className="p-5 rounded-2xl glass-sakura border border-sakura/20 space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs text-muted-foreground font-anime">Giá bán</span>
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-3xl text-gradient-gold">{effectivePrice}</span>
                <span className="text-sm text-muted-foreground">coin</span>
              </div>
              {Number(product.price_money) > 0 && (
                <span className="text-xs text-muted-foreground">≈ {Number(product.price_money).toLocaleString('vi-VN')}đ</span>
              )}
            </div>
            {hasDiscount && (
              <div className="text-right">
                <span className="text-sm text-muted-foreground line-through">{product.price_coins} coin</span>
                {isFlashSale && (
                  <div className="flex items-center gap-1 text-xs text-destructive font-anime mt-0.5">
                    <Zap className="w-3 h-3" /> Tiết kiệm {product.price_coins - effectivePrice} coin!
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Coupon input */}
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground font-anime">Mã giảm giá</label>
            <div className="flex gap-2">
              <Input
                placeholder="Nhập mã coupon..."
                value={couponCode}
                onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCoupon(null); }}
                onKeyDown={e => { if (e.key === 'Enter') applyCoupon(); }}
                className="glass border-border/50 text-sm text-foreground font-mono"
              />
              <Button type="button" variant="outline" onClick={applyCoupon} disabled={checkingCoupon || !couponCode.trim()} className="shrink-0 gap-1">
                {checkingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />} Áp dụng
              </Button>
            </div>
            {coupon && coupon.code === couponCode && (
              <div className="text-xs text-primary font-anime">
                Giảm {coupon.discount} coin → còn <b>{coupon.final} coin</b>
              </div>
            )}
          </div>

          {/* Quantity */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <p className="text-sm font-anime">Số lượng</p>
              <p className="text-xs text-muted-foreground font-anime">{stockLeft > 0 ? `Còn ${stockLeft} sản phẩm` : 'Tạm hết hàng'}</p>
            </div>
            <div className="flex shrink-0 items-center rounded-xl border border-border/50 glass">
              <button type="button" aria-label="Giảm" disabled={quantity <= 1 || buying}
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="h-10 w-10 text-lg font-bold disabled:opacity-40">−</button>
              <input
                type="number" inputMode="numeric" min={1} max={maxQty} value={quantity} disabled={buying}
                onChange={e => { const n = Math.floor(Number(e.target.value)); setQuantity(Number.isFinite(n) ? Math.max(1, Math.min(maxQty, n)) : 1); }}
                className="h-10 w-12 bg-transparent text-center font-heading text-base outline-hidden [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button type="button" aria-label="Tăng" disabled={quantity >= maxQty || buying}
                onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                className="h-10 w-10 text-lg font-bold disabled:opacity-40">+</button>
            </div>
          </div>

          {/* Balance */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-anime">Số dư:</span>
            <span className={`font-heading ${canBuy ? 'text-primary' : 'text-destructive'}`}>
              {profile?.coins ?? 0} coin
            </span>
          </div>

          <Button
            onClick={handleBuy}
            disabled={buying || !canBuy || (product.stock_count ?? 0) === 0}
            className="w-full bg-gradient-sakura hover:opacity-90 font-anime gap-2 h-12 text-base"
          >
            {buying ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShoppingCart className="w-5 h-5" />}
            {(product.stock_count ?? 0) === 0 ? 'Hết hàng' : !canBuy ? 'Không đủ coin' : `Mua ${quantity > 1 ? quantity + ' sản phẩm' : 'ngay'} (${finalPrice} coin)`}
          </Button>
        </div>

        {/* Reviews section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg">ĐÁNH GIÁ ({reviews.length})</h2>
            {product.avg_rating > 0 && (
              <div className="flex items-center gap-1.5">
                <Star className="w-5 h-5 text-accent fill-current" />
                <span className="font-heading text-lg">{Number(product.avg_rating).toFixed(1)}</span>
              </div>
            )}
          </div>

          {/* Rating distribution */}
          {reviews.length > 0 && (
            <div className="p-4 rounded-xl glass border border-border/50 space-y-2">
              {ratingDistribution.map(({ star, count }) => (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-4 text-right font-anime">{star}</span>
                  <Star className="w-3 h-3 text-accent fill-current" />
                  <div className="flex-1 h-2 rounded-full bg-muted/50 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: reviews.length > 0 ? `${(count / reviews.length) * 100}%` : '0%' }}
                    />
                  </div>
                  <span className="w-6 text-muted-foreground">{count}</span>
                </div>
              ))}
            </div>
          )}

          {/* Review list */}
          {reviews.length > 0 ? (
            <div className="space-y-3">
              {reviews.map(r => (
                <div key={r.id} className="p-4 rounded-xl glass border border-border/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gradient-sakura flex items-center justify-center text-xs text-white font-bold">
                        {r.profiles?.username?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <span className="text-sm font-medium">{r.profiles?.username}</span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'text-accent fill-current' : 'text-muted-foreground/20'}`} />
                      ))}
                    </div>
                  </div>
                  {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
                  <p className="text-[10px] text-muted-foreground/60">
                    {new Date(r.created_at).toLocaleDateString('vi-VN')}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm font-anime">
              Chưa có đánh giá nào
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
