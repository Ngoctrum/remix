import { useQuery, useQueryClient } from '@tanstack/react-query';
import { confirmDialog } from '@/components/AppDialogs';
import { useState } from 'react';
import { Link } from '@/lib/router-compat';
import UserLayout from '@/components/UserLayout';
import { SandboxNotice, useSandboxMode } from '@/components/SandboxMode';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Cloud, Copy, ExternalLink, Loader2, RefreshCw, Coins, Clock } from 'lucide-react';
import { invokeFn, RENTAL_STATUS, timeLeft } from '@/lib/xcloud';

export default function XCloudRent() {
  const { user, profile, refreshProfile } = useAuth();
  // Test mode spends no coins, so the balance never blocks a simulated rental.
  const sandbox = useSandboxMode();
  const wallet = sandbox ? Number.MAX_SAFE_INTEGER : (profile?.coins ?? 0);
  const qc = useQueryClient();
  const [renting, setRenting] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [hours, setHours] = useState(1);
  const [extendHours, setExtendHours] = useState<Record<string, number>>({});
  const [extending, setExtending] = useState<string | null>(null);

  const config = useQuery({
    queryKey: ['xcloud-config'],
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_config').select('*').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const availability = useQuery({
    queryKey: ['xcloud-availability'],
    enabled: !!user,
    queryFn: () => invokeFn<{ hours_left: number | null }>('xcloud', { action: 'availability' }),
  });
  const perHour = config.data?.coins_per_hour ?? 0;
  const maxHours = Math.max(1, Math.min(config.data?.max_hours ?? 1, availability.data?.hours_left ?? Infinity));
  const hoursLeft = availability.data?.hours_left;

  const after = () => {
    qc.invalidateQueries({ queryKey: ['xcloud-rentals'] });
    qc.invalidateQueries({ queryKey: ['xcloud-availability'] });
    refreshProfile();
  };

  const rentHours = async () => {
    const cost = hours * perHour;
    if (!(await confirmDialog({ title: `Thuê XCloud Phone ${hours} giờ?`, description: `Sẽ trừ ${cost} coin từ ví của bạn.`, confirmText: 'Thuê ngay' }))) return;
    setRenting('hours');
    try {
      const r = await invokeFn('xcloud', { action: 'rent_hours', hours });
      if (r?.sandbox) toast.info('Chế độ thử nghiệm', { description: r.message });
      else toast.success(r?.rental?.status === 'ready' ? 'Thuê máy thành công! Link điều khiển đã sẵn sàng.' : 'Đã thuê máy, link điều khiển sẽ có trong ít phút.');
    } catch (e) { toast.error((e as Error).message); }
    finally { setRenting(null); after(); }
  };

  const extend = async (r: any) => {
    const h = extendHours[r.id] ?? 1;
    if (!(await confirmDialog({ title: `Gia hạn thêm ${h} giờ?`, description: `Sẽ trừ ${h * perHour} coin từ ví của bạn.`, confirmText: 'Gia hạn' }))) return;
    setExtending(r.id);
    try {
      const res = await invokeFn('xcloud', { action: 'extend', rental_id: r.id, hours: h });
      if (res?.sandbox) toast.info('Chế độ thử nghiệm', { description: res.message });
      else toast.success(`Đã gia hạn thêm ${h} giờ`);
    } catch (e) { toast.error((e as Error).message); }
    finally { setExtending(null); after(); }
  };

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
      const { data, error } = await supabase.from('xcloud_rentals').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: (q) => (q.state.data ?? []).some((r: any) => r.status === 'pending' || r.status === 'awaiting_link') ? 10000 : false,
  });

  const rent = async (plan: any) => {
    if (!(await confirmDialog({ title: `Thuê "${plan.name}" (${plan.rental_hours} giờ)?`, description: `Sẽ trừ ${plan.price_coins} coin từ ví của bạn.`, confirmText: 'Thuê ngay' }))) return;
    setRenting(plan.id);
    try {
      const r = await invokeFn('xcloud', { action: 'rent', plan_id: plan.id });
      if (r?.sandbox) toast.info('Chế độ thử nghiệm', { description: r.message });
      else toast.success(r?.rental?.status === 'ready' ? 'Thuê máy thành công! Link điều khiển đã sẵn sàng.' : 'Đã thuê máy, link điều khiển sẽ có trong ít phút.');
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
        <SandboxNotice />
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-r from-sky-500 to-sakura flex items-center justify-center">
            <Cloud className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl text-gradient-sakura">THUÊ XCLOUD PHONE</h1>
            <p className="text-xs text-muted-foreground font-anime">Trả bằng coin · nhận link điều khiển máy ngay trên trình duyệt</p>
          </div>
        </div>

        <section className="glass rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-3">
            <img src="/xcloudphone-logo.svg" alt="XCloudPhone" className="h-8 w-auto bg-white rounded-md px-2 py-1" />
            <span className="text-xs text-muted-foreground">{perHour} coin / 1 giờ{hoursLeft != null && ` · Hệ thống còn ${hoursLeft} giờ`}</span>
          </div>
          {config.data && !config.data.is_active ? (
            <p className="text-sm text-muted-foreground">Dịch vụ thuê XCloud Phone đang tạm dừng.</p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <label className="text-xs space-y-1 sm:w-40">Số giờ muốn thuê
                  <Input type="number" min={1} max={maxHours} value={hours} onChange={(e) => setHours(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
                </label>
                <div className="text-sm flex items-center gap-1 text-yellow-400"><Coins className="w-4 h-4" />Tổng: {hours * perHour} coin</div>
                <Button className="sm:ml-auto" disabled={!!renting || hours > maxHours || (!!profile && wallet < hours * perHour)} onClick={rentHours}>
                  {renting === 'hours' ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Đang thuê máy…</> : hours > maxHours ? `Tối đa ${maxHours} giờ` : profile && wallet < hours * perHour ? 'Không đủ coin' : 'Thuê ngay'}
                </Button>
              </div>
            </>
          )}
          <div className="text-xs text-muted-foreground space-y-1 border-t border-border/50 pt-3">
            <p className="font-heading text-foreground">HƯỚNG DẪN</p>
            <p>1. Nhập số giờ muốn thuê, coin bị trừ = số giờ × {perHour} coin.</p>
            <p>2. Bấm <b>Thuê ngay</b>, đợi vài giây website tự thuê máy và tạo link điều khiển.</p>
            <p>3. Bấm <b>Mở điều khiển máy</b> để dùng máy ngay trên trình duyệt, không cần tài khoản XCloudPhone.</p>
            <p>4. Muốn dùng thêm: ở mục <b>Máy của tôi</b>, nhập số giờ và bấm <b>Gia hạn</b>. Máy không tự gia hạn.</p>
            <p>Nếu thuê hoặc gia hạn lỗi, coin được hoàn lại tự động.</p>
          </div>
        </section>

        {!!plans.data?.length && <section className="space-y-3">
          <h2 className="font-heading text-sm tracking-wider text-muted-foreground">GÓI THUÊ</h2>
          {(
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
                  <Button className="w-full" disabled={!!renting || (!!profile && wallet < p.price_coins)} onClick={() => rent(p)}>
                    {renting === p.id ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Đang thuê máy…</> : profile && wallet < p.price_coins ? 'Không đủ coin' : 'Thuê ngay'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>}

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
                  <span>{r.rental_hours + (r.extended_hours ?? 0)} giờ · {r.coins_paid} coin</span>
                  {r.device_model && <span>Máy: {r.device_model}</span>}
                  {r.end_time && r.status !== 'refunded' && <span>Còn lại: {timeLeft(r.end_time)}</span>}
                  <span>{new Date(r.created_at).toLocaleString('vi-VN')}</span>
                </div>
                {r.status === 'ready' && r.share_url && !expired && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button asChild className="flex-1"><Link to={`/xcloud/control/${r.id}`}><ExternalLink className="w-4 h-4 mr-2" />Mở điều khiển máy</Link></Button>
                    <Button variant="outline" onClick={() => copy(r.share_url)}><Copy className="w-4 h-4 mr-2" />Sao chép link</Button>
                  </div>
                )}
                {['ready', 'awaiting_link'].includes(r.status) && r.session_id && !expired && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input aria-label="Số giờ gia hạn" type="number" min={1} max={maxHours} className="w-24 h-9" value={extendHours[r.id] ?? 1}
                      onChange={(e) => setExtendHours({ ...extendHours, [r.id]: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} />
                    <span className="text-xs text-yellow-400">{(extendHours[r.id] ?? 1) * perHour} coin</span>
                    <Button size="sm" variant="outline" disabled={extending === r.id || (extendHours[r.id] ?? 1) > maxHours || (!!profile && wallet < (extendHours[r.id] ?? 1) * perHour)} onClick={() => extend(r)}>
                      {extending === r.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Clock className="w-3 h-3 mr-1" />Gia hạn</>}
                    </Button>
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
