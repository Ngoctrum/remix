import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import UserLayout from '@/components/UserLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Wallet, Copy, Loader2, CheckCircle2, Coins } from 'lucide-react';
import { invokeFn } from '@/lib/xcloud';

type Topup = { id: string; code: string; amount_vnd: number; coins: number; status: string; created_at: string };
type Info = { ready: boolean; rate: number; bank: string; account: string; name: string };
const PRESETS = [10000, 20000, 50000, 100000, 200000, 500000];
const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';

export default function TopUp() {
  const { user, profile, refreshProfile } = useAuth();
  const [amount, setAmount] = useState(50000);
  const [creating, setCreating] = useState(false);
  const [active, setActive] = useState<Topup | null>(null);
  const notified = useRef<string | null>(null);

  const info = useQuery({ queryKey: ['topup-info'], queryFn: () => invokeFn<Info>('topup', { action: 'info' }) });
  const history = useQuery({
    queryKey: ['topups', user?.id], enabled: !!user,
    refetchInterval: active?.status === 'pending' ? 4000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.from('topups').select('id,code,amount_vnd,coins,status,created_at').order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data as Topup[];
    },
  });

  useEffect(() => {
    if (!active) return;
    const fresh = history.data?.find((t) => t.id === active.id);
    if (fresh && fresh.status === 'paid' && notified.current !== fresh.id) {
      notified.current = fresh.id;
      setActive(fresh);
      toast.success(`Đã cộng ${fresh.coins} coin!`);
      refreshProfile();
    }
  }, [history.data, active, refreshProfile]);

  const rate = info.data?.rate ?? 100;
  const create = async () => {
    setCreating(true);
    try {
      const r = await invokeFn<{ topup: Topup }>('topup', { action: 'create', amount });
      setActive(r.topup);
      history.refetch();
    } catch (e) { toast.error((e as Error).message); } finally { setCreating(false); }
  };
  const copy = (t: string) => { navigator.clipboard.writeText(t); toast.success('Đã sao chép'); };
  const i = info.data;
  const qr = active && i ? `https://qr.sepay.vn/img?acc=${encodeURIComponent(i.account)}&bank=${encodeURIComponent(i.bank)}&amount=${active.amount_vnd}&des=${active.code}` : '';

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-500 to-sakura flex items-center justify-center"><Wallet className="w-5 h-5 text-white" /></div>
          <div>
            <h1 className="font-heading text-2xl text-gradient-sakura">NẠP COIN</h1>
            <p className="text-xs text-muted-foreground font-anime">Chuyển khoản ngân hàng, coin tự cộng sau vài giây · {vnd(rate * 10)} = 10 coin</p>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm"><Coins className="w-4 h-4 text-yellow-400" /> Số dư: <b>{profile?.coins ?? 0} coin</b></div>
          {info.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : !i?.ready ? (
            <p className="text-sm text-muted-foreground">Nạp tự động đang được cài đặt, vui lòng quay lại sau.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((p) => (
                  <Button key={p} variant={amount === p ? 'default' : 'outline'} onClick={() => setAmount(p)}>{vnd(p)}</Button>
                ))}
              </div>
              <label className="block text-sm">Số tiền khác (tối thiểu 10.000đ)
                <Input type="number" min={10000} step={1000} value={amount} onChange={(e) => setAmount(Math.floor(Number(e.target.value) || 0))} className="mt-1" />
              </label>
              <p className="text-sm">Nhận được: <b className="text-yellow-400">{Math.floor(amount / rate)} coin</b></p>
              <Button className="w-full" disabled={creating || amount < 10000} onClick={create}>
                {creating && <Loader2 className="w-4 h-4 animate-spin mr-2" />}Tạo mã QR chuyển khoản
              </Button>
            </>
          )}
        </div>

        {active && i && (
          <div className="glass-card rounded-2xl p-5 space-y-4 text-center">
            {active.status === 'paid' ? (
              <div className="py-6 space-y-2">
                <CheckCircle2 className="w-14 h-14 text-green-400 mx-auto" />
                <p className="font-heading text-lg">Nạp thành công +{active.coins} coin</p>
              </div>
            ) : (
              <>
                <img src={qr} alt="Mã QR chuyển khoản" className="w-64 h-64 mx-auto rounded-xl bg-white p-2" />
                <div className="text-left text-sm space-y-2">
                  {[
                    ['Ngân hàng', i.bank], ['Số tài khoản', i.account], ['Chủ tài khoản', i.name],
                    ['Số tiền', vnd(active.amount_vnd)], ['Nội dung', active.code],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-2 border-b border-border/40 pb-1">
                      <span className="text-muted-foreground">{k}</span>
                      <span className="flex items-center gap-2 font-mono">{v}
                        {(k === 'Số tài khoản' || k === 'Nội dung') && <button onClick={() => copy(String(v))} aria-label={`Sao chép ${k}`}><Copy className="w-3.5 h-3.5" /></button>}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-yellow-300">Ghi đúng nội dung <b>{active.code}</b> và chuyển đủ số tiền. Trang sẽ tự báo khi coin được cộng.</p>
                <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 className="w-3 h-3 animate-spin" /> Đang chờ tiền về...</p>
              </>
            )}
          </div>
        )}

        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-heading mb-3">Lịch sử nạp</h2>
          {!history.data?.length ? <p className="text-sm text-muted-foreground">Chưa có lần nạp nào.</p> : (
            <div className="space-y-2 text-sm">
              {history.data.map((t) => (
                <div key={t.id} className="flex justify-between border-b border-border/40 pb-1">
                  <span className="font-mono">{t.code}</span>
                  <span>{vnd(t.amount_vnd)} → {t.coins} coin</span>
                  <span className={t.status === 'paid' ? 'text-green-400' : 'text-muted-foreground'}>{t.status === 'paid' ? 'Đã cộng' : 'Chờ chuyển'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
