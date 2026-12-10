import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from '@/lib/router-compat';
import UserLayout from '@/components/UserLayout';
import { confirmDialog } from '@/components/AppDialogs';
import { SandboxNotice } from '@/components/SandboxMode';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Wallet, Loader2, CheckCircle2, Coins, ExternalLink } from 'lucide-react';
import { invokeFn } from '@/lib/xcloud';
import TopupReceipt, { topupState } from '@/components/TopupReceipt';

type Topup = {
  id: string;
  code: string;
  amount_vnd: number;
  coins: number;
  status: string;
  created_at: string;
  payos_order_code: number | null;
  checkout_url: string | null;
  paid_at?: string | null;
  expires_at?: string | null;
};
type Info = { ready: boolean; rate: number; provider: 'payos' };
const PRESETS = [10000, 20000, 50000, 100000, 200000, 500000];
const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';

export default function TopUp() {
  const { user, profile, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [amount, setAmount] = useState(50000);
  const [creating, setCreating] = useState(false);
  const [active, setActive] = useState<Topup | null>(null);
  const notified = useRef<string | null>(null);
  const orderCode = searchParams.get('orderCode');
  const cancelled = searchParams.get('cancelled') === '1' || searchParams.get('cancel') === 'true';

  useEffect(() => {
    if (!cancelled) return;
    setActive(null);
    window.__lovableEvents?.track?.('project.payos_payment_failed', { reason: 'cancelled' });
    navigate('/topup', { replace: true });
    toast.info('Bạn đã hủy thanh toán. Chưa có coin nào được cộng.', { id: 'topup-cancelled' });
  }, [cancelled, navigate]);

  const info = useQuery({ queryKey: ['topup-info'], queryFn: () => invokeFn<Info>('topup', { action: 'info' }) });
  const history = useQuery({
    queryKey: ['topups', user?.id], enabled: !!user,
    refetchInterval: active?.status === 'pending' || orderCode ? 4000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.from('topups')
        .select('id,code,amount_vnd,coins,status,created_at,payos_order_code,checkout_url,paid_at,expires_at')
        .order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data as Topup[];
    },
  });

  useEffect(() => {
    if (cancelled || !orderCode || !history.data) return;
    const returned = history.data.find((item) => String(item.payos_order_code) === orderCode);
    if (returned) setActive(returned);
  }, [cancelled, orderCode, history.data]);

  useEffect(() => {
    if (!active) return;
    const fresh = history.data?.find((item) => item.id === active.id);
    if (fresh && fresh.status === 'paid' && notified.current !== fresh.id) {
      notified.current = fresh.id;
      setActive(fresh);
      window.__lovableEvents?.track?.('project.payos_payment_succeeded', { amount_vnd: fresh.amount_vnd, coins: fresh.coins });
      toast.success(`Nạp thành công: +${fresh.coins} coin`);
      refreshProfile();
    }
  }, [history.data, active, refreshProfile]);

  const rate = info.data?.rate ?? 100;
  const create = async () => {
    setCreating(true);
    try {
      const result = await invokeFn<{ topup: Topup; checkoutUrl: string; sandbox?: boolean; coins?: number }>('topup', {
        action: 'create',
        amount,
        returnUrl: `${window.location.origin}/topup`,
        cancelUrl: `${window.location.origin}/topup?cancelled=1`,
      });
      if (result.sandbox) {
        setCreating(false);
        const paid = await confirmDialog({ title: 'Giả lập thanh toán', description: `Đơn thử ${vnd(amount)} → ${result.coins ?? 0} coin. Chọn kết quả để xem website báo thế nào. Không có tiền hay coin thật thay đổi.`, confirmText: 'Thanh toán thành công', cancelText: 'Thanh toán thất bại' });
        if (paid) toast.success(`[Thử nghiệm] Nạp thành công: +${result.coins ?? 0} coin`, { description: 'Chỉ là giả lập, ví của bạn không đổi.' });
        else toast.error('[Thử nghiệm] Thanh toán thất bại', { description: 'Chỉ là giả lập, không có đơn nào được tạo.' });
        return;
      }
      setActive(result.topup);
      window.__lovableEvents?.track?.('project.payos_payment_started', { amount_vnd: amount });
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      window.__lovableEvents?.track?.('project.payos_payment_failed', { reason: 'create_error' });
      toast.error((error as Error).message);
      setCreating(false);
    }
  };

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <SandboxNotice />
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-r from-purple-500 to-sakura flex items-center justify-center"><Wallet className="w-5 h-5 text-white" /></div>
          <div>
            <h1 className="font-heading text-2xl text-gradient-sakura">NẠP COIN</h1>
            <p className="text-xs text-muted-foreground font-anime">Quét mã QR ngân hàng, coin vào ví ngay · {vnd(rate * 10)} = 10 coin</p>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm"><Coins className="w-4 h-4 text-yellow-400" /> Số dư: <b>{profile?.coins ?? 0} coin</b></div>
          {info.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : !info.data?.ready ? (
            <p className="text-sm text-muted-foreground">Nạp coin đang tạm đóng, bạn quay lại sau nhé.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((preset) => (
                  <Button key={preset} variant={amount === preset ? 'default' : 'outline'} onClick={() => setAmount(preset)}>{vnd(preset)}</Button>
                ))}
              </div>
              <label className="block text-sm">Số tiền khác (tối thiểu 5.000đ)
                <Input type="number" min={5000} step={1000} value={amount} onChange={(event) => setAmount(Math.floor(Number(event.target.value) || 0))} className="mt-1" />
              </label>
              <p className="text-sm">Nhận được: <b className="text-yellow-400">{Math.floor(amount / rate)} coin</b></p>
              <Button className="w-full" disabled={creating || amount < 5000} onClick={create}>
                {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ExternalLink className="w-4 h-4 mr-2" />}
                {creating ? 'Đang tạo mã QR...' : 'Nạp ngay'}
              </Button>
              <p className="text-xs text-muted-foreground">Bạn sẽ thấy mã QR để quét bằng app ngân hàng. Không cần gõ nội dung chuyển khoản.</p>
            </>
          )}
        </div>

        {active && (
          <div className="glass-card rounded-2xl p-5 space-y-4 text-center">
            {active.status === 'paid' ? (
              <div className="py-6 space-y-2">
                <CheckCircle2 className="w-14 h-14 text-green-400 mx-auto" />
                <p className="font-heading text-lg">Nạp thành công +{active.coins} coin</p>
              </div>
            ) : (
              <>
                <p className="font-heading text-lg">Đang chờ tiền về</p>
                <p className="text-sm">{vnd(active.amount_vnd)} → {active.coins} coin</p>
                {active.checkout_url && (
                  <Button variant="outline" onClick={() => window.location.assign(active.checkout_url!)}>
                    <ExternalLink className="w-4 h-4 mr-2" />Mở lại trang thanh toán
                  </Button>
                )}
                <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 className="w-3 h-3 animate-spin" /> Tiền về là coin tự vào ví.</p>
              </>
            )}
          </div>
        )}

        {active && <TopupReceipt topup={active} onChecked={() => { history.refetch(); refreshProfile(); }} />}

        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-heading mb-3">Lịch sử nạp</h2>
          {!history.data?.length ? <p className="text-sm text-muted-foreground">Chưa có lần nạp nào.</p> : (
            <div className="space-y-2 text-sm">
              {history.data.map((item) => (
                <button key={item.id} type="button" onClick={() => setActive(item)} className="w-full flex justify-between gap-2 border-b border-border/40 pb-2 text-left">
                  <span className="font-mono">{item.code}</span>
                  <span>{vnd(item.amount_vnd)} → {item.coins} coin</span>
                  <span className={topupState(item).tone}>{topupState(item).label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
