import { useState } from 'react';
import UserLayout from '@/components/UserLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Smartphone, Loader2 } from 'lucide-react';

const SERVERS = [
  { name: 'Singapore', flag: '🇸🇬' }, { name: 'Hong Kong', flag: '🇭🇰' }, { name: 'Japan', flag: '🇯🇵' },
  { name: 'America', flag: '🇺🇸' }, { name: 'Germany', flag: '🇩🇪' },
];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const call = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke('ugphone', { body });
  if (error) throw new Error('Hệ thống đang gặp sự cố, vui lòng thử lại sau');
  return data as any;
};
const pickData = (r: any) => r?.data ?? r;
const errMsg = (r: any) => r?.error?.message ?? (typeof r?.error === 'string' ? r.error : null);

export default function UgphoneActivate() {
  const [code, setCode] = useState('');
  const [step, setStep] = useState('');
  const [busy, setBusy] = useState(false);
  const [storage, setStorage] = useState('');
  const [server, setServer] = useState('');
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const finish = (d: any) => {
    const ls = d?.local_storage ?? d?.data?.local_storage ?? d?.result?.local_storage;
    if (!ls) return false;
    setStorage(typeof ls === 'string' ? ls : JSON.stringify(ls, null, 2));
    setStep('✅ Kích hoạt xong! Chọn server rồi bấm "Lấy máy".');
    return true;
  };

  const activate = async () => {
    if (!code.trim()) return toast.error('Vui lòng nhập code');
    setBusy(true); setStorage(''); setResult(null); setStep('Đang gửi code...');
    try {
      let r = await call({ action: 'redeem', code: code.trim() });
      const e = errMsg(r); if (e) throw new Error(e);
      let d = pickData(r);
      for (let i = 0; i < 100 && !finish(d); i++) {
        if (d?.status === 'failed') throw new Error('Xử lý code thất bại, vui lòng liên hệ hỗ trợ');
        if (!d?.request_id) { setStep('Code này đã được kích hoạt trước đó, bấm "Tra cứu" để xem kết quả.'); break; }
        setStep(d?.status === 'waiting' ? `Đang chờ trong hàng đợi${d.queue_position ? ` (vị trí ${d.queue_position})` : ''}...` : 'Đang xử lý...');
        await sleep(4000);
        r = await call({ action: 'status', code: code.trim(), request_id: d?.request_id });
        const e2 = errMsg(r); if (e2) throw new Error(e2);
        d = pickData(r);
      }
      if (d?.request_id && !finish(d)) setStep('Xử lý lâu hơn dự kiến, bấm "Kích hoạt" lại sau ít phút để xem kết quả.');
    } catch (e) { setStep(''); toast.error((e as Error).message); }
    setBusy(false);
  };

  const lookup = async () => {
    if (!code.trim()) return toast.error('Vui lòng nhập code');
    setBusy(true); setStorage(''); setResult(null); setStep('Đang tra cứu...');
    try {
      const r = await call({ action: 'lookup', code: code.trim() });
      const e = errMsg(r); if (e) throw new Error(e);
      const d = pickData(r);
      if (!finish(d)) {
        if (d?.status === 'failed') setStep('❌ Code này xử lý thất bại, vui lòng liên hệ hỗ trợ.');
        else if (d?.status === 'waiting' || d?.status === 'processing') setStep(`⏳ Code đang được xử lý${d.queue_position ? ` (vị trí ${d.queue_position})` : ''}, tra cứu lại sau ít phút.`);
        else setStep('Chưa có kết quả cho code này, tra cứu lại sau ít phút.');
      }
    } catch (e) { setStep(''); toast.error((e as Error).message); }
    setBusy(false);
  };

  const buy = async () => {
    if (!server) return toast.error('Vui lòng chọn server');
    setBusy(true); setResult(null);
    try {
      const r = await call({ action: 'buy', server, data: storage });
      const ok = r?.code === 0 || r?.status === 'success' || /thành công|success/i.test(r?.message ?? '');
      setResult({ ok: ok && !r?.error, msg: r?.error || r?.message || (ok ? `Lấy máy thành công ở server ${server}! Kiểm tra trang UGPhone của bạn.` : 'Lấy máy thất bại, vui lòng thử lại') });
    } catch (e) { setResult({ ok: false, msg: (e as Error).message }); }
    setBusy(false);
  };

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider text-center">KÍCH HOẠT UGPHONE</h1>

        <div className="glass-sakura glow-border-sakura rounded-3xl p-6 space-y-3">
          <h2 className="font-heading tracking-wider flex items-center gap-2"><Smartphone className="w-5 h-5 text-sakura" /> BƯỚC 1: NHẬP CODE</h2>
          <p className="text-xs text-muted-foreground font-anime">Dán code Ugphone 4H bạn nhận được trong mục Đơn hàng. Code đã kích hoạt rồi thì bấm "Tra cứu" để xem lại kết quả.</p>
          <div className="flex gap-2">
            <Input value={code} onChange={e => setCode(e.target.value)} placeholder="Nhập code..." maxLength={128} className="bg-muted/50 rounded-xl font-semibold" />
            <Button onClick={activate} disabled={busy} className="bg-gradient-sakura text-primary-foreground rounded-xl">
              {busy && !storage ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Kích hoạt'}
            </Button>
            <Button onClick={lookup} disabled={busy} variant="outline" className="rounded-xl">Tra cứu</Button>
          </div>
          {step && <p className="text-sm font-anime text-sakura">{step}</p>}
        </div>

        {storage && (
          <div className="glass rounded-3xl p-6 space-y-4">
            <h2 className="font-heading tracking-wider">BƯỚC 2: CHỌN SERVER & LẤY MÁY</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SERVERS.map(s => (
                <button key={s.name} onClick={() => setServer(s.name)}
                  className={`rounded-2xl p-4 text-left border transition-all ${server === s.name ? 'glass-sakura glow-border-sakura border-primary' : 'border-border/50 hover:bg-muted/50'}`}>
                  <div className="text-2xl">{s.flag}</div>
                  <div className="text-sm font-medium mt-1">{s.name}</div>
                </button>
              ))}
            </div>
            <details>
              <summary className="text-xs text-muted-foreground cursor-pointer">Xem dữ liệu tài khoản</summary>
              <Textarea readOnly value={storage} rows={6} className="mt-2 text-xs font-mono bg-muted/50" />
            </details>
            <Button onClick={buy} disabled={busy || !server} className="w-full bg-gradient-sakura text-primary-foreground rounded-xl">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : server ? `Lấy máy ở ${server}` : 'Chọn server trước'}
            </Button>
            {result && <p className={`text-sm font-anime ${result.ok ? 'text-sakura' : 'text-destructive'}`}>{result.ok ? '🎉 ' : '❌ '}{result.msg}</p>}
          </div>
        )}
      </div>
    </UserLayout>
  );
}
