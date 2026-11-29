import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import UserLayout from '@/components/UserLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Cloud, Copy, ExternalLink, Loader2, RefreshCw, Coins, Clock } from 'lucide-react';
import { invokeFn, RENTAL_STATUS, timeLeft } from '@/lib/xcloud';

export default function XCloudRent() {
  const { user, profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [renting, setRenting] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);

  const plans = useQuery({
    queryKey: ['xcloud-plans'],
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_plans').select('*').eq('is_active', true).order('sort_order').order('price_coins');
      if (error) throw error;
      return data ?? [];
    },
  });
  const rentals = useQuery({
    queryKey: ['xcloud-rentals', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_rentals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: (q) => (q.state.data ?? []).some((r: any) => r.status === 'pending' || r.status === 'awaiting_link') ? 10000 : false,
  });

  const rent = async (plan: any) => {
    if (!confirm(`Thuê "${plan.name}" (${plan.rental_hours} giờ) với ${plan.price_coins} coin?`)) return;
    setRenting(plan.id);
    try {
      const r = await invokeFn('xcloud', { action: 'rent', plan_id: plan.id });
      toast.success(r?.rental?.status === 'ready' ? 'Thuê máy thành công! Link điều khiển đã sẵn sàng.' : 'Đã thuê máy, link điều khiển sẽ có trong ít phút.');
    } catch (e) { toast.error((e as Error).message); }
    finally {
      setRenting(null);
      qc.invalidateQueries({ queryKey: ['xcloud-rentals'] });
      refreshProfile();
    }
  };

  const retry = async (id: string) => {
    setRetrying(id);
    try {
      const r = await invokeFn('xcloud', { action: 'retry_share', rental_id: id });
      if (r?.error) toast.error(r.error); else toast.success('Đã có link điều khiển!');
    } catch (e) { toast.error((e as Error).message); }
    finally { setRetrying(null); qc.invalidateQueries({ queryKey: ['xcloud-rentals'] }); }
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success('Đã sao chép link'); }
    catch { toast.error('Không thể sao chép'); }
  };

  return (
    <UserLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-sakura flex items-center justify-center">
            <Cloud className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl text-gradient-sakura">THUÊ CLOUD PHONE</h1>
            <p className="text-xs text-muted-foreground font-anime">Trả bằng coin · nhận link điều khiển máy ngay trên trình duyệt</p>
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="font-heading text-sm tracking-wider text-muted-foreground">GÓI THUÊ</h2>
          {plans.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : !plans.data?.length ? (
            <p className="glass rounded-xl p-4 text-sm text-muted-foreground">Chưa có gói thuê nào đang bán.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {plans.data.map((p: any) => (
                <div key={p.id} className="glass rounded-xl p-4 space-y-3">
                  <div>
                    <h3 className="font-heading text-lg">{p.name}</h3>
                    {p.description && <p className="text-xs text-muted-foreground whitespace-pre-line mt-1">{p.description}</p>}
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{p.rental_hours} giờ</span>
                    <span className="flex items-center gap-1 text-yellow-400"><Coins className="w-4 h-4" />{p.price_coins} coin</span>
                  </div>
                  <Button className="w-full" disabled={!!renting || (profile && profile.coins < p.price_coins)} onClick={() => rent(p)}>
                    {renting === p.id ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Đang thuê máy…</> : profile && profile.coins < p.price_coins ? 'Không đủ coin' : 'Thuê ngay'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm tracking-wider text-muted-foreground">MÁY CỦA TÔI</h2>
            <Button variant="ghost" size="sm" onClick={() => rentals.refetch()}><RefreshCw className="w-4 h-4 mr-1" />Tải lại</Button>
          </div>
          {!rentals.data?.length ? (
            <p className="glass rounded-xl p-4 text-sm text-muted-foreground">Bạn chưa thuê máy nào.</p>
          ) : rentals.data.map((r: any) => {
            const st = RENTAL_STATUS[r.status] ?? { label: r.status, tone: '' };
            const expired = r.end_time && new Date(r.end_time).getTime() < Date.now();
            return (
              <div key={r.id} className="glass rounded-xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading">{r.plan_name}</span>
                  <span className={`text-xs font-semibold ${st.tone}`}>{expired && r.status === 'ready' ? 'Đã hết hạn' : st.label}</span>
                </div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                  <span>{r.rental_hours} giờ · {r.coins_paid} coin</span>
                  {r.device_model && <span>Máy: {r.device_model}</span>}
                  {r.end_time && r.status !== 'refunded' && <span>Còn lại: {timeLeft(r.end_time)}</span>}
                  <span>{new Date(r.created_at).toLocaleString('vi-VN')}</span>
                </div>
                {r.status === 'ready' && r.share_url && !expired && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button asChild className="flex-1"><a href={r.share_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 mr-2" />Mở điều khiển máy</a></Button>
                    <Button variant="outline" onClick={() => copy(r.share_url)}><Copy className="w-4 h-4 mr-2" />Sao chép link</Button>
                  </div>
                )}
                {r.status === 'awaiting_link' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>Máy đã thuê xong, đang tạo link điều khiển…</span>
                    <Button size="sm" variant="outline" disabled={retrying === r.id} onClick={() => retry(r.id)}>
                      {retrying === r.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Thử lại'}
                    </Button>
                  </div>
                )}
                {r.status === 'refunded' && <p className="text-xs text-muted-foreground">Thuê không thành công, coin đã được hoàn lại.</p>}
              </div>
            );
          })}
        </section>
      </div>
    </UserLayout>
  );
}
