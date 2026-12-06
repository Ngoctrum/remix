import { useQuery, useQueryClient } from '@tanstack/react-query';
import { confirmDialog } from '@/components/AppDialogs';
import { useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { KeyRound, Loader2, Trash2, Plus, RefreshCw, Cloud, CheckCircle2, Plug } from 'lucide-react';
import { invokeFn, RENTAL_STATUS, timeLeft } from '@/lib/xcloud';

const GROUPS = [
  { title: 'XCloudPhone', note: 'Khóa API dùng để thuê máy; tài khoản + mật khẩu dùng để tự tạo link điều khiển cho khách.', keys: [
    { key: 'XCLOUDPHONE_API_TOKEN', label: 'Khóa API (xcp_live_...)' },
    { key: 'XCLOUDPHONE_USERNAME', label: 'Tên đăng nhập' },
    { key: 'XCLOUDPHONE_PASSWORD', label: 'Mật khẩu' },
  ] },
  { title: 'ShopCloudPhone', note: 'Dùng để lấy hàng và mua mã UGPhone.', keys: [
    { key: 'SHOPCLOUDPHONE_USERNAME', label: 'Tên đăng nhập' },
    { key: 'SHOPCLOUDPHONE_PASSWORD', label: 'Mật khẩu' },
  ] },
  { title: 'Nạp coin tự động (SePay)', note: 'Khóa API SePay để xác thực thông báo tiền vào; ngân hàng + số tài khoản hiện trên mã QR cho khách.', keys: [
    { key: 'SEPAY_API_KEY', label: 'Khóa API SePay' },
    { key: 'SEPAY_BANK_CODE', label: 'Mã ngân hàng (vd: MBBank, Vietcombank)' },
    { key: 'SEPAY_ACCOUNT_NUMBER', label: 'Số tài khoản' },
    { key: 'SEPAY_ACCOUNT_NAME', label: 'Tên chủ tài khoản' },
  ] },
];

export default function AdminApiShop() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-r from-purple-500 to-sakura flex items-center justify-center"><KeyRound className="w-5 h-5 text-white" /></div>
          <div>
            <h1 className="font-heading text-2xl text-gradient-sakura">API SHOP</h1>
            <p className="text-xs text-muted-foreground font-anime">Tài khoản nhà cung cấp, gói thuê XCloud Phone, đơn thuê</p>
          </div>
        </div>
        <PayosWebhookUrl />
        <Credentials />
        <XCloudOverview />
        <HourlyConfig />
        <Plans />
        <Rentals />
      </div>
    </AdminLayout>
  );
}

function Credentials() {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['shop-api-settings'], queryFn: () => invokeFn('shop-api-settings', { action: 'list' }) });
  const byKey = new Map<string, any>((q.data?.settings ?? []).map((s: any) => [s.key, s]));

  const run = async (key: string, action: 'save' | 'clear') => {
    setBusy(key + action);
    try {
      const data = await invokeFn('shop-api-settings', action === 'save' ? { action, key, value: values[key] ?? '' } : { action, key });
      qc.setQueryData(['shop-api-settings'], data);
      setValues((v) => ({ ...v, [key]: '' }));
      toast.success(action === 'save' ? 'Đã lưu' : 'Đã xoá');
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(null); }
  };

  const testLogin = async () => {
    setBusy('test');
    try {
      const r = await invokeFn('xcloud', { action: 'admin_test_login' });
      r.ok ? toast.success('Đăng nhập XCloudPhone thành công, có thể tự tạo link.') : toast.error(`Đăng nhập XCloudPhone thất bại (${r.code}).`);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(null); }
  };

  return (
    <section className="glass rounded-xl p-4 space-y-5">
      <h2 className="font-heading tracking-wider">TÀI KHOẢN NHÀ CUNG CẤP</h2>
      <p className="text-xs text-muted-foreground">Giá trị đã lưu được giữ kín, không hiển thị lại. Nhập giá trị mới để thay.</p>
      {q.isLoading && <Loader2 className="w-5 h-5 animate-spin" />}
      {q.error && <p className="text-sm text-red-400">{(q.error as Error).message}</p>}
      {GROUPS.map((g) => (
        <div key={g.title} className="space-y-3">
          <div>
            <h3 className="font-heading text-sm">{g.title}</h3>
            <p className="text-xs text-muted-foreground">{g.note}</p>
          </div>
          {g.keys.map(({ key, label }) => {
            const s = byKey.get(key);
            return (
              <div key={key} className="grid gap-2 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                <label htmlFor={key} className="text-xs">
                  {label}
                  <span className={`block text-[11px] ${s?.saved || s?.from_secret ? 'text-green-400' : 'text-muted-foreground'}`}>
                    {s?.saved ? 'Đã lưu' : s?.from_secret ? 'Đang dùng giá trị cũ' : 'Chưa có'}
                  </span>
                </label>
                <Input id={key} type="password" autoComplete="new-password" placeholder={s?.saved ? '•••••••• (nhập để thay)' : 'Nhập giá trị'}
                  value={values[key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
                <div className="flex gap-2">
                  <Button size="sm" disabled={!values[key]?.trim() || !!busy} onClick={() => run(key, 'save')}>
                    {busy === key + 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lưu'}
                  </Button>
                  {s?.saved && <Button size="sm" variant="ghost" aria-label={`Xoá ${label}`} disabled={!!busy} onClick={() => run(key, 'clear')}><Trash2 className="w-4 h-4" /></Button>}
                </div>
              </div>
            );
          })}
          {g.title === 'XCloudPhone' && (
            <Button size="sm" variant="outline" disabled={!!busy} onClick={testLogin}>
              {busy === 'test' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plug className="w-4 h-4 mr-2" />}Kiểm tra đăng nhập XCloudPhone
            </Button>
          )}
        </div>
      ))}
    </section>
  );
}

function XCloudOverview() {
  const q = useQuery({ queryKey: ['xcloud-overview'], queryFn: () => invokeFn('xcloud', { action: 'admin_overview' }) });
  const d = q.data;
  return (
    <section className="glass rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading tracking-wider flex items-center gap-2"><Cloud className="w-4 h-4" />TÀI KHOẢN XCLOUDPHONE</h2>
        <Button size="sm" variant="ghost" onClick={() => q.refetch()}><RefreshCw className={`w-4 h-4 ${q.isFetching ? 'animate-spin' : ''}`} /></Button>
      </div>
      {q.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : q.error ? <p className="text-sm text-red-400">{(q.error as Error).message}</p>
        : !d?.configured ? <p className="text-sm text-muted-foreground">Chưa nhập khóa API XCloudPhone.</p>
        : d.error ? <p className="text-sm text-red-400">Khóa API không dùng được ({d.error}).</p>
        : (
          <>
            <div className="flex flex-wrap gap-4 text-sm">
              <span>Tài khoản: <b>{d.account.username}</b></span>
              <span>Giờ khuyến mãi còn: <b className="text-green-400">{d.account.free_hours} giờ</b></span>
              <span>Số dư: <b>{Number(d.account.balance).toLocaleString('vi-VN')} {d.account.currency}</b></span>
            </div>
            <div className="text-xs text-muted-foreground">Gói thuê được bằng giờ khuyến mãi:</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {d.packages.filter((p: any) => p.free_hours).map((p: any) => (
                <div key={p.code} className="rounded-lg border border-border/50 p-2 text-xs">
                  <b>{p.name}</b> <span className="text-muted-foreground">({p.code})</span>
                  <div className="text-muted-foreground">Android {p.android} · RAM {p.ram} · {p.available ?? '?'} máy trống · {p.min_hours}–{p.max_hours} giờ</div>
                </div>
              ))}
            </div>
          </>
        )}
    </section>
  );
}

function HourlyConfig() {
  const qc = useQueryClient();
  const [form, setForm] = useState<any | null>(null);
  const q = useQuery({
    queryKey: ['xcloud-config'],
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_config').select('*').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const f = form ?? q.data;
  const save = async () => {
    if (!f || f.coins_per_hour < 0 || f.max_hours < 1 || !f.package_code) { toast.error('Kiểm tra lại giá, gói máy và số giờ tối đa.'); return; }
    const { error } = await supabase.from('xcloud_config').update({
      coins_per_hour: Number(f.coins_per_hour), max_hours: Number(f.max_hours), package_code: f.package_code.trim(), is_active: f.is_active, updated_at: new Date().toISOString(),
    }).eq('id', true);
    if (error) { toast.error('Không lưu được.'); return; }
    toast.success('Đã lưu giá thuê theo giờ');
    setForm(null);
    qc.invalidateQueries({ queryKey: ['xcloud-config'] });
  };
  if (!f) return null;
  return (
    <section className="glass rounded-xl p-4 space-y-3">
      <h2 className="font-heading tracking-wider">THUÊ THEO GIỜ (KHÁCH TỰ CHỌN SỐ GIỜ)</h2>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-xs space-y-1">Coin cho 1 giờ<Input type="number" min={0} value={f.coins_per_hour} onChange={(e) => setForm({ ...f, coins_per_hour: e.target.value })} /></label>
        <label className="text-xs space-y-1">Tối đa mỗi lần (giờ)<Input type="number" min={1} value={f.max_hours} onChange={(e) => setForm({ ...f, max_hours: e.target.value })} /></label>
        <label className="text-xs space-y-1">Mã gói máy<Input value={f.package_code} onChange={(e) => setForm({ ...f, package_code: e.target.value })} /></label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm"><Switch checked={f.is_active} onCheckedChange={(v) => setForm({ ...f, is_active: v })} />Đang bán</label>
        <Button size="sm" disabled={!form} onClick={save}>Lưu</Button>
      </div>
    </section>
  );
}

const emptyPlan = { name: '', description: '', package_code: '', rental_hours: 1, price_coins: 1, is_active: true, sort_order: 0 };

function Plans() {
  const qc = useQueryClient();
  const [form, setForm] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const overview = useQuery({ queryKey: ['xcloud-overview'], queryFn: () => invokeFn('xcloud', { action: 'admin_overview' }) });
  const q = useQuery({
    queryKey: ['xcloud-plans-admin'],
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_plans').select('*').order('sort_order').order('price_coins');
      if (error) throw error;
      return data ?? [];
    },
  });
  const freePackages = (overview.data?.packages ?? []).filter((p: any) => p.free_hours);

  const save = async () => {
    if (!form.name.trim() || !form.package_code || form.rental_hours < 1 || form.price_coins < 0) { toast.error('Điền đủ tên, gói máy, số giờ và giá.'); return; }
    setSaving(true);
    const row = {
      name: form.name.trim(), description: form.description?.trim() || null, package_code: form.package_code,
      rental_hours: Number(form.rental_hours), price_coins: Number(form.price_coins), is_active: form.is_active, sort_order: Number(form.sort_order) || 0,
    };
    const { error } = form.id ? await supabase.from('xcloud_plans').update(row).eq('id', form.id) : await supabase.from('xcloud_plans').insert(row);
    setSaving(false);
    if (error) { toast.error('Không lưu được gói thuê.'); return; }
    toast.success('Đã lưu gói thuê');
    setForm(null);
    qc.invalidateQueries({ queryKey: ['xcloud-plans-admin'] });
    qc.invalidateQueries({ queryKey: ['xcloud-plans'] });
  };

  const remove = async (id: string) => {
    if (!(await confirmDialog({ title: 'Xoá gói thuê này?', confirmText: 'Xoá', destructive: true }))) return;
    const { error } = await supabase.from('xcloud_plans').delete().eq('id', id);
    if (error) { toast.error('Không xoá được.'); return; }
    qc.invalidateQueries({ queryKey: ['xcloud-plans-admin'] });
  };

  return (
    <section className="glass rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading tracking-wider">GÓI THUÊ XCLOUD PHONE</h2>
        <Button size="sm" onClick={() => setForm({ ...emptyPlan, package_code: freePackages[0]?.code ?? '' })}><Plus className="w-4 h-4 mr-1" />Thêm gói</Button>
      </div>
      {form && (
        <div className="rounded-lg border border-border/50 p-3 grid gap-2 sm:grid-cols-2">
          <Input aria-label="Tên gói" placeholder="Tên gói, ví dụ: XCloud Phone 6GB · 4 giờ" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select aria-label="Gói máy XCloudPhone" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.package_code} onChange={(e) => setForm({ ...form, package_code: e.target.value })}>
            <option value="">Chọn gói máy XCloudPhone</option>
            {freePackages.map((p: any) => <option key={p.code} value={p.code}>{p.name} ({p.code})</option>)}
            {form.package_code && !freePackages.some((p: any) => p.code === form.package_code) && <option value={form.package_code}>{form.package_code}</option>}
          </select>
          <label className="text-xs">Số giờ thuê<Input type="number" min={1} value={form.rental_hours} onChange={(e) => setForm({ ...form, rental_hours: e.target.value })} /></label>
          <label className="text-xs">Giá (coin)<Input type="number" min={0} value={form.price_coins} onChange={(e) => setForm({ ...form, price_coins: e.target.value })} /></label>
          <Textarea aria-label="Mô tả" className="sm:col-span-2" placeholder="Mô tả cho khách (tuỳ chọn)" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="text-xs flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />Đang bán</label>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setForm(null)}>Huỷ</Button>
            <Button disabled={saving} onClick={save}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lưu gói'}</Button>
          </div>
        </div>
      )}
      {!q.data?.length ? <p className="text-sm text-muted-foreground">Chưa có gói thuê.</p> : (
        <div className="space-y-2">
          {q.data.map((p: any) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 p-2 text-sm">
              <div>
                <b>{p.name}</b> {!p.is_active && <span className="text-xs text-muted-foreground">(ẩn)</span>}
                <div className="text-xs text-muted-foreground">{p.package_code} · {p.rental_hours} giờ · {p.price_coins} coin</div>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => setForm(p)}>Sửa</Button>
                <Button size="sm" variant="ghost" aria-label={`Xoá ${p.name}`} onClick={() => remove(p.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Rentals() {
  const qc = useQueryClient();
  const [links, setLinks] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['xcloud-rentals-admin'],
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_rentals').select('*').order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });
  const act = async (id: string, body: Record<string, unknown>, ok: string) => {
    setBusy(id);
    try {
      const r = await invokeFn('xcloud', { ...body, rental_id: id });
      if (r?.error) toast.error(r.error); else toast.success(ok);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(null); qc.invalidateQueries({ queryKey: ['xcloud-rentals-admin'] }); }
  };
  return (
    <section className="glass rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading tracking-wider">ĐƠN THUÊ XCLOUD PHONE</h2>
        <Button size="sm" variant="ghost" onClick={() => q.refetch()}><RefreshCw className="w-4 h-4" /></Button>
      </div>
      {!q.data?.length ? <p className="text-sm text-muted-foreground">Chưa có đơn thuê.</p> : q.data.map((r: any) => {
        const st = RENTAL_STATUS[r.status] ?? { label: r.status, tone: '' };
        return (
          <div key={r.id} className="rounded-lg border border-border/50 p-3 space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <b>{r.plan_name}</b>
              <span className={`text-xs font-semibold ${st.tone}`}>{st.label}</span>
            </div>
            <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 break-all">
              <span>{new Date(r.created_at).toLocaleString('vi-VN')}</span>
              <span>{r.coins_paid} coin</span>
              {r.session_id && <span>Phiên: {r.session_id}</span>}
              {r.end_time && <span>Còn: {timeLeft(r.end_time)}</span>}
              {r.last_error && <span className="text-red-400">Lỗi: {r.last_error}</span>}
            </div>
            {r.share_url && <a className="text-xs text-sky-400 break-all" href={r.share_url} target="_blank" rel="noopener noreferrer">{r.share_url}</a>}
            {r.status === 'awaiting_link' && (
              <div className="flex flex-col sm:flex-row gap-2">
                <Input aria-label="Link chia sẻ" placeholder="https://app.xcloudphone.net/share/..." value={links[r.id] ?? ''} onChange={(e) => setLinks({ ...links, [r.id]: e.target.value })} />
                <Button size="sm" disabled={busy === r.id || !links[r.id]} onClick={() => act(r.id, { action: 'admin_set_link', share_url: links[r.id] }, 'Đã gắn link')}><CheckCircle2 className="w-4 h-4 mr-1" />Gắn link</Button>
                <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => act(r.id, { action: 'retry_share' }, 'Đã tạo link')}>Tự tạo lại</Button>
              </div>
            )}
            {['pending', 'awaiting_link', 'failed'].includes(r.status) && (
              <Button size="sm" variant="ghost" className="text-red-400" disabled={busy === r.id}
                onClick={async () => { if (await confirmDialog({ title: 'Hoàn coin cho khách?', confirmText: 'Hoàn coin', destructive: true })) act(r.id, { action: 'admin_refund' }, 'Đã hoàn coin'); }}>Hoàn coin</Button>
            )}
          </div>
        );
      })}
    </section>
  );
}

function PayosWebhookUrl() {
  const [busy, setBusy] = useState(false);
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/payos-webhook`;
  const confirm = async () => {
    setBusy(true);
    try {
      await invokeFn('topup', { action: 'confirm_webhook', webhookUrl: url });
      toast.success('PayOS đã xác nhận Webhook thành công');
    } catch (error) { toast.error((error as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <div className="glass-card rounded-2xl p-4 space-y-2">
      <p className="font-heading text-sm">Địa chỉ Webhook PayOS</p>
      <p className="text-xs text-muted-foreground">Dán vào ô Webhook url của kênh thanh toán PayOS, hoặc bấm xác nhận tự động. Địa chỉ này giữ nguyên dù website chạy ở tên miền nào.</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input readOnly value={url} className="font-mono text-xs" aria-label="Địa chỉ Webhook PayOS" />
        <Button variant="outline" onClick={() => { navigator.clipboard.writeText(url); toast.success('Đã sao chép'); }}>Sao chép</Button>
        <Button disabled={busy} onClick={confirm}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Xác nhận với PayOS'}</Button>
      </div>
    </div>
  );
}
