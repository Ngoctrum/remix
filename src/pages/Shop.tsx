import { invokeApi } from '@/lib/api';
import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Input } from '@/components/ui/input';
import {
  ShoppingBag, Search, Star, Zap, Shield, Package,
  Sparkles, X, Loader2, ShoppingCart
} from 'lucide-react';

interface Category {
  id: string; name: string; icon: string; description: string | null;
}
interface Product {
  id: string; name: string; description: string | null; image_url: string | null;
  type: string; price_coins: number; price_money: number;
  discount_percent: number; warranty_days: number;
  is_featured: boolean; flash_sale_until: string | null;
  flash_sale_price_coins: number | null; total_sold: number;
  avg_rating: number; category_id: string | null;
  stock_count?: number;
}

export default function Shop() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: cats }, { data: prods }] = await Promise.all([
      supabase.from('shop_categories').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('shop_products').select('*').eq('is_active', true).order('is_featured', { ascending: false }),
    ]);
    setCategories((cats as any[]) ?? []);

    if (prods && prods.length > 0) {
      const { data: stockCounts } = await supabase
        .from('shop_stock_items')
        .select('product_id')
        .eq('status', 'available');

      const countMap: Record<string, number> = {};
      stockCounts?.forEach((s: any) => {
        countMap[s.product_id] = (countMap[s.product_id] || 0) + 1;
      });

      setProducts((prods as any[]).map(p => ({ ...p, stock_count: p.external_id ? (p.external_stock ?? 0) : (countMap[p.id] || 0) })));
      // Supplier items: refresh to what the shop can really deliver right now (never the raw supplier count).
      (prods as any[]).filter(p => p.external_id).forEach(p => {
        invokeApi('parent-site', { body: { action: 'stock', product_id: p.id } }).then(({ data }) => {
          const n = Number((data as any)?.stock);
          if (Number.isFinite(n)) setProducts(list => list.map(x => (x.id === p.id ? { ...x, stock_count: n } : x)));
        }).catch(() => {});
      });
    } else {
      setProducts([]);
    }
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

  const filtered = products.filter(p => {
    if (selectedCat && p.category_id !== selectedCat) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const featured = filtered.filter(p => p.is_featured);
  const regular = filtered.filter(p => !p.is_featured);
  const typeIcons: Record<string, string> = { account: '👤', code: '🔑', service: '⚙️' };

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
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-sakura text-xs font-anime text-sakura">
            <ShoppingBag className="w-3.5 h-3.5" /> MoRa Shop
          </div>
          <h1 className="font-heading text-3xl text-gradient-sakura">CỬA HÀNG</h1>
          <p className="text-muted-foreground text-sm font-anime">Đổi coin lấy tài khoản, mã code và dịch vụ premium</p>
          <div className="text-xs font-anime text-muted-foreground">
            Số dư: <span className="text-foreground font-heading">{profile?.coins ?? 0} coin</span>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm sản phẩm..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10 glass border-border/50"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedCat(null)}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs font-anime transition-all ${
                !selectedCat ? 'glass-sakura text-sakura glow-border-sakura' : 'glass text-muted-foreground hover:text-foreground'
              }`}
            >
              Tất cả
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(selectedCat === cat.id ? null : cat.id)}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs font-anime transition-all flex items-center gap-1.5 ${
                  selectedCat === cat.id ? 'glass-sakura text-sakura glow-border-sakura' : 'glass text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{cat.icon}</span> {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Cloud phone rental */}
        <button onClick={() => navigate('/xcloud')} className="w-full glass rounded-xl p-4 flex items-center gap-4 text-left hover:glow-border-sakura transition-all">
          <div className="shrink-0 w-28 h-14 rounded-lg bg-white flex items-center justify-center p-2">
            <img src="/xcloudphone-logo.svg" alt="XCloudPhone" className="max-h-full max-w-full" />
          </div>
          <div className="min-w-0">
            <h3 className="font-heading">THUÊ XCLOUD PHONE</h3>
            <p className="text-xs text-muted-foreground font-anime">Chọn số giờ, trả coin theo giờ · nhận link điều khiển máy ngay · gia hạn bất cứ lúc nào</p>
          </div>
        </button>

        {/* Featured */}
        {featured.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <h2 className="font-heading text-lg text-gradient-gold">NỔI BẬT</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {featured.map(p => (
                <ProductCard key={p.id} product={p} onView={() => navigate(`/shop/product/${p.id}`)} getPrice={getEffectivePrice} typeIcons={typeIcons} />
              ))}
            </div>
          </div>
        )}

        {/* All products */}
        {regular.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-heading text-lg">TẤT CẢ SẢN PHẨM</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {regular.map(p => (
                <ProductCard key={p.id} product={p} onView={() => navigate(`/shop/product/${p.id}`)} getPrice={getEffectivePrice} typeIcons={typeIcons} />
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="text-center py-16 space-y-3">
            <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground/30" />
            <p className="text-muted-foreground font-anime">Chưa có sản phẩm nào</p>
          </div>
        )}
      </div>
    </UserLayout>
  );
}

function ProductCard({ product, onView, getPrice, typeIcons }: {
  product: Product; onView: () => void; getPrice: (p: Product) => number; typeIcons: Record<string, string>;
}) {
  const isFlashSale = product.flash_sale_until && new Date(product.flash_sale_until) > new Date();
  const effectivePrice = getPrice(product);
  const hasDiscount = product.discount_percent > 0 || isFlashSale;

  return (
    <div
      onClick={onView}
      className={`relative p-4 rounded-2xl glass border transition-all cursor-pointer hover:scale-[1.02] hover:glow-border-sakura ${
        product.is_featured ? 'border-accent/30' : 'border-border/50'
      }`}
    >
      {/* Badges */}
      <div className="absolute top-2 right-2 flex gap-1">
        {isFlashSale && (
          <span className="px-2 py-0.5 rounded-full bg-destructive/20 text-destructive text-[10px] font-anime flex items-center gap-0.5">
            <Zap className="w-2.5 h-2.5" /> Flash
          </span>
        )}
        {product.discount_percent > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-anime">
            -{product.discount_percent}%
          </span>
        )}
      </div>

      {product.image_url && (
        <img src={product.image_url} alt={product.name} className="w-full h-28 object-cover rounded-xl mb-3" />
      )}

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <span className="text-lg">{typeIcons[product.type]}</span>
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-sm truncate">{product.name}</h3>
            {product.description && (
              <p className="text-[11px] text-muted-foreground line-clamp-2">{product.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            {hasDiscount && (
              <span className="text-[10px] text-muted-foreground line-through mr-1">{product.price_coins}</span>
            )}
            <span className="font-heading text-lg text-gradient-gold">{effectivePrice}</span>
            <span className="text-[10px] text-muted-foreground ml-0.5">coin</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            {product.stock_count !== undefined && (
              <span className="flex items-center gap-0.5">
                <Package className="w-3 h-3" /> {product.stock_count}
              </span>
            )}
            {product.avg_rating > 0 && (
              <span className="flex items-center gap-0.5 text-accent">
                <Star className="w-3 h-3 fill-current" /> {Number(product.avg_rating).toFixed(1)}
              </span>
            )}
          </div>
        </div>

        {product.warranty_days > 0 && (
          <div className="flex items-center gap-1 text-[10px] text-primary font-anime">
            <Shield className="w-3 h-3" /> Bảo hành {product.warranty_days} ngày
          </div>
        )}
      </div>
    </div>
  );
}
