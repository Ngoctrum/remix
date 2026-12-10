import { invokeApi } from '@/lib/api';
import { useEffect, useRef, useState } from 'react';
import UserLayout from '@/components/UserLayout';
import { SandboxNotice } from '@/components/SandboxMode';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Smartphone, Loader2, RefreshCw, Upload, Copy, Download } from 'lucide-react';
import { classifyTrial, splitTrialRecords, type TrialRecord } from '@/lib/trial-check';
import ActivationHistory from '@/components/ActivationHistory';
import ActivationAssistance from '@/components/ActivationAssistance';
import { useSearchParams } from '@/lib/router-compat';
import { useUserPreference } from '@/hooks/use-user-preference';

const SERVERS = [
  { name: 'Singapore', flag: '🇸🇬' }, { name: 'Hong Kong', flag: '🇭🇰' }, { name: 'Japan', flag: '🇯🇵' },
  { name: 'America', flag: '🇺🇸' }, { name: 'Germany', flag: '🇩🇪' },
];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const call = async (body: Record<string, unknown>) => {
  const { data, error } = await invokeApi('ugphone', { body });
  if (error) {
    const payload = error.context instanceof Response ? await error.context.json().catch(() => null) : null;
    throw new Error(typeof payload?.error === 'string' ? payload.error : 'Hệ thống đang gặp sự cố, vui lòng thử lại sau');
  }
  return data as any;
};
const pickData = (r: any) => r?.data ?? r;
const readLogin = (d: any): string | null => {
  const ls = d?.local_storage ?? d?.data?.local_storage ?? d?.result?.local_storage;
  if (!ls) return null;
  return typeof ls === 'string' ? ls : JSON.stringify(ls, null, 2);
};
const AUTO_SERVER = 'Singapore';
const IN_PROGRESS = ['submitted', 'waiting', 'running', 'processing'];
const errMsg = (r: any) => r?.error?.message ?? (typeof r?.error === 'string' ? r.error : null);

export default function UgphoneActivate() {
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') ?? '');
  const [step, setStep] = useState('');
  const [busy, setBusy] = useState(false);
  const [storage, setStorage] = useState('');
  const [server, setServer] = useState('');
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [view, setView] = useState<'activate' | 'lookup' | 'queue' | 'trial' | 'history' | 'support'>(params.has('support') ? 'support' : params.get('view') === 'history' ? 'history' : 'activate');
  const [savedView, saveView, viewLoaded] = useUserPreference<string>('ugphone_view', 'activate');
  const viewRestored = useRef(false);
  useEffect(() => {
    if (!viewLoaded || viewRestored.current) return;
    viewRestored.current = true;
    if (!params.has('support') && !params.has('view') && !params.has('code') && ['activate', 'lookup', 'queue', 'trial', 'history'].includes(savedView)) setView(savedView as typeof view);
  }, [viewLoaded]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (viewRestored.current && view !== 'support' && view !== savedView) saveView(view);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const [supportId, setSupportId] = useState<string | undefined>(params.get('support') ?? undefined);
  const [supportCode, setSupportCode] = useState<string | undefined>(params.get('code') ?? undefined);
  const [queue, setQueue] = useState<{ waiting: number; running: number; requests: { code: string; status: string; queue_position: number | null }[] } | null>(null);
  const [trialInput, setTrialInput] = useState('');
  const [trials, setTrials] = useState<TrialRecord[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadQueue = async () => {
    setBusy(true);
    try {
      const r = await call({ action: 'queue' });
      if (errMsg(r)) throw new Error(errMsg(r));
      setQueue(pickData(r));
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };

  const copyTrials = async (status: 'live' | 'die') => {
    try {
      await navigator.clipboard.writeText(trials.filter(item => item.status === status).map(item => item.raw).join('\n'));
      toast.success('Đã copy!');
    } catch { toast.error('Không thể copy dữ liệu'); }
  };

  const finish = (d: any) => {
    const login = readLogin(d);
    if (!login) return false;
    setStorage(login);
    setStep('✅ Kích hoạt xong! Chọn server rồi bấm "Lấy máy".');
    return true;
  };

  /** Picks Singapore automatically once the code is activated, so the customer does not have to wait and choose. */
  const autoBuy = async (login: string, value: string) => {
    setServer(AUTO_SERVER);
    setStep(`Đang tự lấy máy ở server ${AUTO_SERVER}...`);
    try {
      const r = await call({ action: 'buy', code: value, server: AUTO_SERVER, data: login });
      const ok = r?.tracking?.device_status === 'ready' && !r?.error;
      setResult({ ok, msg: ok ? (r?.sandbox ? r.message : `Lấy máy thành công ở server ${AUTO_SERVER}! Bấm "Sao chép mã đăng nhập" bên dưới.`) : (r?.error || r?.message || 'Chưa lấy được máy, vui lòng chọn server khác.') });
      setStep(ok ? '✅ Hoàn tất! Máy UGPhone đã sẵn sàng.' : `⚠️ Chưa lấy được máy ở ${AUTO_SERVER}, bạn chọn server khác bên dưới rồi bấm "Lấy máy".`);
    } catch (e) {
      setResult({ ok: false, msg: (e as Error).message });
      setStep(`⚠️ Chưa lấy được máy ở ${AUTO_SERVER}, bạn chọn server khác bên dưới rồi bấm "Lấy máy".`);
    }
  };

  /** Runs every step by itself: checks whether the code was already sent, follows its progress, then gets the device. */
  const activate = async () => {
    const value = code.trim();
    if (!value) { toast.error('Vui lòng nhập code'); return; }
    setBusy(true); setStorage(''); setResult(null); setServer('');
    try {
      setStep('Đang kiểm tra mã đã được gửi đi chưa...');
      let d: any = null;
      let deviceReady = false;
      try {
        const found = await call({ action: 'lookup', code: value });
        if (!errMsg(found)) { d = pickData(found); deviceReady = found?.tracking?.device_status === 'ready'; }
      } catch (e) {
        if (/không hợp lệ|không thuộc|tạm khóa/i.test((e as Error).message)) throw e;
      }
      let login = readLogin(d);
      if (!login && d?.request_id && IN_PROGRESS.includes(d?.status)) {
        setStep('Mã đã được gửi trước đó, đang theo dõi tiến trình...');
      } else if (!login) {
        setStep('Đang gửi mã kích hoạt...');
        const r = await call({ action: 'redeem', code: value });
        const e = errMsg(r); if (e) throw new Error(e);
        d = pickData(r);
        login = readLogin(d);
      }
      for (let i = 0; i < 100 && !login; i++) {
        if (d?.status === 'failed') throw new Error('Xử lý code thất bại, vui lòng liên hệ hỗ trợ');
        if (!d?.request_id) throw new Error('Chưa nhận được mã yêu cầu, bấm "Kích hoạt" lại sau ít phút.');
        setStep(d?.status === 'waiting' ? `⏳ Đang chờ trong hàng đợi${d.queue_position ? ` (vị trí ${d.queue_position})` : ''}...` : '⚙️ Đang kích hoạt...');
        await sleep(4000);
        const r = await call({ action: 'status', code: value, request_id: d.request_id });
        const e = errMsg(r); if (e) throw new Error(e);
        d = pickData(r);
        login = readLogin(d);
      }
      if (!login) { setStep('Xử lý lâu hơn dự kiến, bấm "Kích hoạt" lại sau ít phút để xem tiến trình.'); return; }
      setStorage(login);
      if (deviceReady) {
        setResult({ ok: true, msg: 'Mã này đã lấy máy trước đó. Bấm "Sao chép mã đăng nhập" bên dưới.' });
        setStep('✅ Mã này đã hoàn tất.');
        return;
      }
      await autoBuy(login, value);
    } catch (e) { setStep(''); toast.error((e as Error).message); }
    finally { setBusy(false); }
  };

  const lookup = async () => {
    if (!code.trim()) { toast.error('Vui lòng nhập code'); return; }
    setBusy(true); setStorage(''); setResult(null); setStep('Đang tra cứu...');
    try {
      const r = await call({ action: 'lookup', code: code.trim() });
      const e = errMsg(r); if (e) throw new Error(e);
      const d = pickData(r);
      if (r?.tracking?.device_status === 'ready') setResult({ ok: true, msg: 'Máy đã được lấy thành công.' });
      if (!finish(d)) {
        if (d?.status === 'failed') setStep('❌ Code này xử lý thất bại, vui lòng liên hệ hỗ trợ.');
        else if (d?.status === 'waiting' || d?.status === 'processing' || d?.status === 'running') setStep(`⏳ Code đang được xử lý${d.queue_position ? ` (vị trí ${d.queue_position})` : ''}, tra cứu lại sau ít phút.`);
        else setStep('Chưa có kết quả cho code này, tra cứu lại sau ít phút.');
      }
    } catch (e) { setStep(''); toast.error((e as Error).message); }
    setBusy(false);
  };

  const copyLogin = async () => {
    try { await navigator.clipboard.writeText(storage); toast.success('Đã copy dữ liệu đăng nhập'); }
    catch { toast.error('Không thể copy dữ liệu đăng nhập'); }
  };

  const downloadExtension = async () => {
    try {
      const response = await fetch('/ugphone-login-extension.zip');
      if (!response.ok) throw new Error('Không thể tải tiện ích. Vui lòng thử lại.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url; link.download = 'ugphone-login-extension.zip';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch { toast.error('Không thể tải tiện ích. Vui lòng thử lại.'); }
  };

  const buy = async () => {
    if (!server) { toast.error('Vui lòng chọn server'); return; }
    setBusy(true); setResult(null);
    try {
      const r = await call({ action: 'buy', code: code.trim(), server, data: storage });
      const ok = r?.tracking?.device_status === 'ready';
      setResult({ ok: ok && !r?.error, msg: r?.error || r?.message || (ok ? `Lấy máy thành công ở server ${server}! Kiểm tra trang UGPhone của bạn.` : 'Lấy máy thất bại, vui lòng thử lại') });
    } catch (e) { setResult({ ok: false, msg: (e as Error).message }); }
    setBusy(false);
  };

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <SandboxNotice />
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider text-center">KÍCH HOẠT UGPHONE</h1>

        <div role="tablist" aria-label="UGPhone" className="grid grid-cols-2 gap-2">
          {([{ id: 'activate', label: 'Kích hoạt' }, { id: 'lookup', label: 'Tra cứu kết quả' }, { id: 'queue', label: 'Hàng đợi' }, { id: 'trial', label: 'Check Live Trial 4H' }, { id: 'history', label: 'Lịch sử kích hoạt' }, { id: 'support', label: 'Hỗ trợ lỗi AI' }] as const).map(tab => (
            <Button key={tab.id} role="tab" aria-selected={view === tab.id} disabled={busy} variant={view === tab.id ? 'default' : 'outline'} className="h-auto min-h-10 whitespace-normal" onClick={() => { setView(tab.id); setStep(''); if (tab.id === 'queue') void loadQueue(); }}>{tab.label}</Button>
          ))}
        </div>

        {view === 'history' && <ActivationHistory onLookup={value => { setCode(value); setView('lookup'); }} onSupport={record => { setSupportId(record.id); setSupportCode(record.public_code); setView('support'); }} />}
        {view === 'support' && <ActivationAssistance {...(supportId ? { activationId: supportId } : {})} {...(supportCode ? { publicCode: supportCode } : {})} />}

        {(view === 'activate' || view === 'lookup') && <section className="py-4 space-y-3">
          <h2 className="font-heading flex items-center gap-2"><Smartphone className="w-5 h-5 text-sakura" /> {view === 'activate' ? 'KÍCH HOẠT' : 'TRA CỨU KẾT QUẢ'}</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input aria-label="Mã MR" value={code} onChange={e => setCode(e.target.value)} placeholder="MR-123-456" maxLength={128} disabled={busy} className="bg-muted/50 font-semibold" />
            {view === 'activate' ? <Button onClick={activate} disabled={busy} className="bg-gradient-sakura text-primary-foreground">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Kích hoạt'}
            </Button> : <Button onClick={lookup} disabled={busy} variant="outline">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Tra cứu kết quả'}</Button>}
          </div>
          {step && <p className="text-sm font-anime text-sakura">{step}</p>}
        </section>}

        {view === 'queue' && <section className="py-4 space-y-4">
          <div className="flex items-center justify-between gap-2"><h2 className="font-heading">HÀNG ĐỢI</h2><Button variant="outline" size="icon" aria-label="Làm mới hàng đợi" title="Làm mới hàng đợi" disabled={busy} onClick={loadQueue}><RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} /></Button></div>
          {queue && <>
            <p className="text-sm text-muted-foreground">{queue.waiting} đang chờ · {queue.running} đang xử lý</p>
            {queue.requests.length ? queue.requests.map(item => <div key={item.code} className="flex flex-wrap justify-between gap-2 border-b border-border py-3"><span className="font-mono">{item.code}</span><span>{({ waiting: 'Đang chờ', running: 'Đang xử lý', completed: 'Hoàn thành', failed: 'Thất bại' } as Record<string, string>)[item.status] ?? item.status}{item.queue_position ? ` · #${item.queue_position}` : ''}</span></div>) : <p className="text-sm text-muted-foreground">Bạn chưa có mã trong hàng đợi.</p>}
          </>}
        </section>}

        {view === 'trial' && <section className="py-4 space-y-4">
          <h2 className="font-heading">CHECK LIVE TRIAL 4H</h2>
          <Textarea aria-label="LocalStorage Trial 4H" value={trialInput} onChange={e => setTrialInput(e.target.value)} rows={8} placeholder="LocalStorage" className="font-mono text-xs" />
          <input ref={fileInput} type="file" accept=".txt,.json" className="hidden" onChange={async e => { const file = e.target.files?.[0]; if (file) { if (file.size > 5 * 1024 * 1024) { toast.error('File tối đa 5 MB'); return; } setTrialInput(await file.text()); setTrials([]); } e.target.value = ''; }} />
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => fileInput.current?.click()}><Upload className="w-4 h-4 mr-2" />Chọn file TXT</Button><Button disabled={!trialInput.trim()} onClick={() => { const now = Date.now(); setTrials(splitTrialRecords(trialInput).map(raw => classifyTrial(raw, now))); }}>Phân loại Live / Die</Button></div>
          {trials.length > 0 && <div className="space-y-4">{(['live', 'die'] as const).map(status => <div key={status} className="space-y-2"><div className="flex justify-between items-center"><h3 className="font-heading">{status.toUpperCase()} · {trials.filter(item => item.status === status).length}</h3><Button variant="ghost" size="icon" aria-label={`Copy ${status}`} title={`Copy ${status}`} disabled={!trials.some(item => item.status === status)} onClick={() => void copyTrials(status)}><Copy className="w-4 h-4" /></Button></div><Textarea readOnly aria-label={`Kết quả ${status}`} rows={4} value={trials.filter(item => item.status === status).map(item => item.raw).join('\n')} className="font-mono text-xs" />{status === 'die' && trials.filter(item => item.status === status).map((item, index) => <p key={index} className="text-xs text-destructive">#{index + 1}: {item.reason}</p>)}</div>)}</div>}
        </section>}

        {storage && (view === 'activate' || view === 'lookup') && (
          <section className="py-6 space-y-4">
            <h2 className="font-heading tracking-wider">MÁY UGPHONE</h2>
            {result?.ok !== true && <p className="text-xs text-muted-foreground">Website tự chọn Singapore. Nếu chưa được, chọn server khác rồi bấm "Lấy máy".</p>}
            {result?.ok !== true && <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SERVERS.map(s => (
                <Button key={s.name} variant="outline" disabled={busy} onClick={() => setServer(s.name)}
                  className={`h-auto flex-col items-start p-4 text-left border transition-all ${server === s.name ? 'glass-sakura glow-border-sakura border-primary' : 'border-border/50 hover:bg-muted/50'}`}>
                  <div className="text-2xl">{s.flag}</div>
                  <div className="text-sm font-medium mt-1">{s.name}</div>
                </Button>
              ))}
            </div>}
            <details>
              <summary className="text-xs text-muted-foreground cursor-pointer">Xem dữ liệu tài khoản</summary>
              <Textarea readOnly value={storage} rows={6} className="mt-2 text-xs font-mono bg-muted/50" />
            </details>
            {result?.ok !== true && <Button onClick={buy} disabled={busy || !server} className="w-full bg-gradient-sakura text-primary-foreground rounded-xl">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : server ? `Lấy máy ở ${server}` : 'Chọn server trước'}
            </Button>}
            {result && <p className={`text-sm font-anime ${result.ok ? 'text-sakura' : 'text-destructive'}`}>{result.ok ? '🎉 ' : '❌ '}{result.msg}</p>}
            {result?.ok && <div className="space-y-2">
              <h3 className="font-heading">DỮ LIỆU ĐĂNG NHẬP UGPHONE</h3>
              <Button onClick={copyLogin} className="w-full bg-gradient-sakura text-primary-foreground"><Copy className="w-4 h-4 mr-2" />Sao chép mã đăng nhập</Button>
              <p className="text-xs text-muted-foreground">Mở ugphone.com, bấm nút tròn của tiện ích ở góc màn hình, dán mã rồi bấm Đăng nhập.</p>
              <Textarea readOnly aria-label="Dữ liệu đăng nhập UGPhone" value={storage} rows={6} className="text-xs font-mono bg-muted/50" />
            </div>}
          </section>
        )}
        <section className="border-t border-border py-6 space-y-3">
          <h2 className="font-heading">TIỆN ÍCH ĐĂNG NHẬP UGPHONE</h2>
          <Button variant="outline" onClick={downloadExtension} className="w-full sm:w-auto"><Download className="w-4 h-4 mr-2" />Tải tiện ích đăng nhập một chạm</Button>
          <details className="text-sm text-muted-foreground">
            <summary className="cursor-pointer">Cài tiện ích trên Chrome / Edge</summary>
            <ol className="list-decimal pl-5 mt-3 space-y-2">
              <li>Giải nén tệp vừa tải.</li>
              <li>Mở <span className="font-mono">chrome://extensions</span> (Edge: <span className="font-mono">edge://extensions</span>).</li>
              <li>Bật <strong>Chế độ dành cho nhà phát triển / Developer mode</strong>.</li>
              <li>Chọn <strong>Tải tiện ích đã giải nén / Load unpacked</strong> rồi chọn thư mục vừa giải nén.</li>
            </ol>
          </details>
        </section>
      </div>
    </UserLayout>
  );
}
