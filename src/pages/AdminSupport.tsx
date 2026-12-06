import { useEffect, useMemo, useRef, useState } from 'react';
import { confirmDialog, promptDialog } from '@/components/AppDialogs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from '@/lib/router-compat';
import { useUserPreference } from '@/hooks/use-user-preference';
import AdminLayout from '@/components/AdminLayout';
import TicketThread from '@/components/TicketThread';
import SupportAiSuggest from '@/components/SupportAiSuggest';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { invokeFn } from '@/lib/xcloud';
import { avgMinutes, TICKET_CATEGORIES, TICKET_STATUS, Ticket } from '@/lib/support';
import { topupState } from '@/components/TopupReceipt';

type Overview = {
  tickets: Ticket[]; reviews: any[]; topups: any[]; logs: any[]; profiles: { user_id: string; username: string; email: string }[];
  locks: { kind: 'ugphone' | 'xcloud'; id: string; ref: string; reason: string; locked_at: string; ticket_id: string | null }[];
};
const TABS = { tickets: 'Vé hỗ trợ', reviews: 'Giao dịch cần kiểm tra', receipts: 'Biên nhận', locks: 'Mã đang khóa', logs: 'Nhật ký thao tác', stats: 'Thống kê' } as const;
const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';
const t = (s?: string | null) => (s ? new Date(s).toLocaleString('vi-VN') : '—');

export default function AdminSupport() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as keyof typeof TABS) || 'tickets';
  const q = (params.get('q') || '').toLowerCase();
  const status = params.get('status') || '';
  const selected = params.get('ticket');
  const setParam = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); return n; });
  const [saved, savePref, prefLoaded] = useUserPreference<{ tab?: string; status?: string }>('admin_support_view', {});
  const restored = useRef(false);
  useEffect(() => {
    if (!prefLoaded || restored.current) return;
    restored.current = true;
    if (!params.has('tab') && !params.has('status') && (saved.tab || saved.status)) {
      const n = new URLSearchParams(params);
      if (saved.tab) n.set('tab', saved.tab);
      if (saved.status) n.set('status', saved.status);
      setParams(n, { replace: true });
    }
  }, [prefLoaded]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!restored.current) return;
    if (saved.tab !== tab || (saved.status ?? '') !== status) savePref({ tab, status });
  }, [tab, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const [reply, setReply] = useState('');
  const [lock, setLock] = useState({ kind: 'ugphone', ref: '', reason: 'Đang kiểm tra theo vé hỗ trợ' });

  const data = useQuery({ queryKey: ['support-overview'], refetchInterval: 20000, queryFn: () => invokeFn<Overview>('support', { action: 'staff_overview' }) });
  const act = useMutation({
    mutationFn: (body: Record<string, unknown>) => invokeFn('support', body),
    onSuccess: () => { toast.success('Đã lưu'); qc.invalidateQueries({ queryKey: ['support-overview'] }); qc.invalidateQueries({ queryKey: ['ticket-messages'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const who = useMemo(() => new Map((data.data?.profiles ?? []).map((p) => [p.user_id, p.username || p.email])), [data.data]);
  const match = (...vals: unknown[]) => !q || vals.some((v) => String(v ?? '').toLowerCase().includes(q));
  const tickets = (data.data?.tickets ?? []).filter((x) => (!status || x.status === status) && match(x.code, x.title, x.related_ref, who.get(x.user_id)));
  const ticket = data.data?.tickets.find((x) => x.id === selected);
  const all = data.data?.tickets ?? [];

  return (
    <AdminLayout>
      <h2 className="font-heading text-2xl tracking-wider text-gradient-sakura mb-4">TRUNG TÂM HỖ TRỢ</h2>
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(TABS).map(([k, v]) => <Button key={k} size="sm" variant={tab === k ? 'default' : 'outline'} onClick={() => setParams({ tab: k })}>{v}</Button>)}
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <Input className="max-w-xs" placeholder="Tìm mã vé, mã nạp, khách..." value={params.get('q') || ''} onChange={(e) => setParam('q', e.target.value)} />
        {tab === 'tickets' && (
          <select className="rounded-md border border-input bg-background px-3" value={status} onChange={(e) => setParam('status', e.target.value)}>
            <option value="">Mọi trạng thái</option>
            {Object.entries(TICKET_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
      </div>
      {data.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : data.isError ? <p className="text-destructive text-sm">{(data.error as Error).message}</p> : (
        <div className="glass-card rounded-2xl p-4 overflow-x-auto">
          {tab === 'tickets' && (ticket ? (
            <div className="space-y-4">
              <Button variant="ghost" size="sm" onClick={() => setParam('ticket', '')}>← Danh sách</Button>
              <p className="text-xs text-muted-foreground">Khách: {who.get(ticket.user_id) ?? ticket.user_id}</p>
              <TicketThread ticket={ticket} />
              <SupportAiSuggest key={ticket.id} ticketId={ticket.id} onUse={setReply} />
              <Textarea rows={3} placeholder="Trả lời khách..." value={reply} onChange={(e) => setReply(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={!reply.trim() || act.isPending} onClick={() => act.mutate({ action: 'staff_reply', ticket_id: ticket.id, body: reply }, { onSuccess: () => setReply('') })}>Gửi (cần thêm thông tin)</Button>
                <Button size="sm" variant="outline" disabled={!reply.trim() || act.isPending} onClick={() => act.mutate({ action: 'staff_reply', ticket_id: ticket.id, body: reply, status: 'done' }, { onSuccess: () => setReply('') })}>Gửi & đánh dấu đã xử lý</Button>
                {(['waiting_admin', 'done', 'closed'] as const).map((s) => <Button key={s} size="sm" variant="ghost" onClick={() => act.mutate({ action: 'staff_status', ticket_id: ticket.id, status: s })}>{TICKET_STATUS[s]}</Button>)}
                {ticket.related_ref && /^MR-/i.test(ticket.related_ref) && <Button size="sm" variant="destructive" onClick={() => act.mutate({ action: 'lock', kind: 'ugphone', ref: ticket.related_ref, reason: `Theo vé ${ticket.code}`, ticket_id: ticket.id })}>Khóa mã {ticket.related_ref}</Button>}
              </div>
            </div>
          ) : (
            <table className="w-full min-w-[720px] text-sm [&_th]:px-2 [&_th]:py-2 [&_td]:px-2 [&_td]:align-top"><thead><tr className="text-left text-muted-foreground"><th>Mã</th><th>Khách</th><th>Loại</th><th>Tiêu đề</th><th>Trạng thái</th><th>Tạo lúc</th></tr></thead>
              <tbody>{tickets.map((x) => (
                <tr key={x.id} className="border-t border-border/40 cursor-pointer hover:bg-muted/30" onClick={() => setParam('ticket', x.id)}>
                  <td className="font-mono py-2">{x.code}</td><td>{who.get(x.user_id) ?? '—'}</td><td>{TICKET_CATEGORIES[x.category]}</td><td className="max-w-xs truncate">{x.title}</td><td>{TICKET_STATUS[x.status]}</td><td>{t(x.created_at)}</td>
                </tr>))}</tbody></table>
          ))}
          {tab === 'reviews' && (
            <table className="w-full min-w-[720px] text-sm [&_th]:px-2 [&_th]:py-2 [&_td]:px-2 [&_td]:align-top"><thead><tr className="text-left text-muted-foreground"><th>Mã nạp</th><th>Số tiền</th><th>Lý do</th><th>Trạng thái</th><th></th></tr></thead>
              <tbody>{data.data!.reviews.filter((r) => match(r.topups?.code, r.reason, who.get(r.user_id))).map((r) => (
                <tr key={r.id} className="border-t border-border/40">
                  <td className="font-mono py-2">{r.topups?.code}</td><td>{vnd(r.topups?.amount_vnd ?? 0)}</td><td>{r.reason}{r.resolution ? ` → ${r.resolution}` : ''}</td><td>{r.status === 'open' ? 'Đang mở' : r.status === 'resolved' ? 'Đã xử lý' : 'Từ chối'}</td>
                  <td className="whitespace-nowrap">{r.status === 'open' && <>
                    <Button size="sm" variant="outline" onClick={() => act.mutate({ action: 'resolve_review', review_id: r.id, decision: 'recheck' })}>Kiểm tra lại</Button>{' '}
                    <Button size="sm" onClick={async () => { if (await confirmDialog({ title: `Cộng tay ${r.topups?.coins} coin cho ${r.topups?.code}?`, confirmText: 'Cộng coin' })) act.mutate({ action: 'resolve_review', review_id: r.id, decision: 'credit', note: 'Đã đối soát sao kê' }); }}>Cộng coin</Button>{' '}
                    <Button size="sm" variant="ghost" onClick={async () => { const note = await promptDialog({ title: 'Lý do từ chối?', placeholder: 'Nhập lý do', confirmText: 'Từ chối', destructive: true }); if (note) act.mutate({ action: 'resolve_review', review_id: r.id, decision: 'reject', note }); }}>Từ chối</Button>
                  </>}</td>
                </tr>))}</tbody></table>
          )}
          {tab === 'receipts' && (
            <table className="w-full min-w-[720px] text-sm [&_th]:px-2 [&_th]:py-2 [&_td]:px-2 [&_td]:align-top"><thead><tr className="text-left text-muted-foreground"><th>Mã</th><th>Khách</th><th>Số tiền</th><th>Coin</th><th>Trạng thái</th><th>Tạo</th><th>Thanh toán</th><th></th></tr></thead>
              <tbody>{data.data!.topups.filter((x) => match(x.code, x.payos_order_code, who.get(x.user_id))).map((x) => (
                <tr key={x.id} className="border-t border-border/40"><td className="font-mono py-2">{x.code}</td><td>{who.get(x.user_id) ?? '—'}</td><td>{vnd(x.amount_vnd)}</td><td>{x.coins}</td><td className={topupState(x).tone}>{topupState(x).label}</td><td>{t(x.created_at)}</td><td>{t(x.paid_at)}</td>
                  <td className="whitespace-nowrap space-x-1">
                    {x.status !== 'paid' && x.status !== 'refunded' && <>
                      <Button size="sm" onClick={async () => { if (await confirmDialog({ title: `Cộng ${x.coins} coin cho đơn ${x.code}?`, confirmText: 'Cộng coin' })) act.mutate({ action: 'topup_admin', topup_id: x.id, op: 'credit' }); }}>Cộng coin</Button>
                      <Button size="sm" variant="outline" onClick={async () => { const a = Number(await promptDialog({ title: `Sửa đơn ${x.code}: số tiền (đ)`, inputType: 'number', defaultValue: String(x.amount_vnd), confirmText: 'Tiếp' })); if (!a) return; const c = Number(await promptDialog({ title: `Sửa đơn ${x.code}: số coin`, inputType: 'number', defaultValue: String(x.coins), confirmText: 'Lưu' })); if (c) act.mutate({ action: 'topup_admin', topup_id: x.id, op: 'edit', amount_vnd: a, coins: c }); }}>Sửa</Button>
                    </>}
                    {x.status === 'pending' && <Button size="sm" variant="ghost" onClick={async () => { if (await confirmDialog({ title: `Hủy đơn ${x.code}?`, confirmText: 'Hủy đơn', cancelText: 'Giữ lại', destructive: true })) act.mutate({ action: 'topup_admin', topup_id: x.id, op: 'cancel' }); }}>Hủy</Button>}
                    {x.status === 'paid' && <Button size="sm" variant="destructive" onClick={async () => { const note = await promptDialog({ title: `Thu hồi ${x.coins} coin của đơn ${x.code}`, description: 'Nhập lý do thu hồi.', placeholder: 'Lý do', confirmText: 'Thu hồi', destructive: true }); if (note) act.mutate({ action: 'topup_admin', topup_id: x.id, op: 'revoke', note }); }}>Thu hồi coin</Button>}
                  </td></tr>))}</tbody></table>
          )}
          {tab === 'locks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <select className="rounded-md border border-input bg-background px-3" value={lock.kind} onChange={(e) => setLock({ ...lock, kind: e.target.value })}><option value="ugphone">Mã UGPhone (MR-…)</option><option value="xcloud">Máy XCloud (mã thuê)</option></select>
                <Input className="max-w-xs" placeholder={lock.kind === 'ugphone' ? 'MR-123-456' : 'Mã thuê máy'} value={lock.ref} onChange={(e) => setLock({ ...lock, ref: e.target.value })} />
                <Input className="max-w-xs" value={lock.reason} onChange={(e) => setLock({ ...lock, reason: e.target.value })} />
                <Button size="sm" variant="destructive" disabled={!lock.ref.trim()} onClick={() => act.mutate({ action: 'lock', ...lock }, { onSuccess: () => setLock({ ...lock, ref: '' }) })}>Khóa</Button>
              </div>
              {!data.data!.locks.length ? <p className="text-sm text-muted-foreground">Không có mã nào đang khóa.</p> : data.data!.locks.map((l) => (
                <div key={l.id} className="flex justify-between gap-2 border-t border-border/40 pt-2 text-sm"><span><b>{l.kind === 'ugphone' ? 'UGPhone' : 'XCloud'}</b> {l.ref} — {l.reason} · {t(l.locked_at)}</span><Button size="sm" variant="outline" onClick={() => act.mutate({ action: 'unlock', kind: l.kind, id: l.id })}>Mở khóa</Button></div>
              ))}
            </div>
          )}
          {tab === 'logs' && (
            <table className="w-full min-w-[720px] text-sm [&_th]:px-2 [&_th]:py-2 [&_td]:px-2 [&_td]:align-top"><thead><tr className="text-left text-muted-foreground"><th>Lúc</th><th>Người làm</th><th>Thao tác</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead>
              <tbody>{data.data!.logs.filter((l) => match(l.action, l.target)).map((l) => (
                <tr key={l.id} className="border-t border-border/40"><td className="py-2">{t(l.created_at)}</td><td>{who.get(l.actor_id) ?? l.actor_id?.slice(0, 8)}</td><td>{l.action}</td><td className="font-mono">{l.target}</td><td className="text-xs">{JSON.stringify(l.details)}</td></tr>))}</tbody></table>
          )}
          {tab === 'stats' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {[
                ['Tổng vé', all.length], ['Chờ nhân viên', all.filter((x) => x.status === 'waiting_admin').length],
                ['Hệ thống tự xử lý', all.filter((x) => x.status === 'done' && !x.first_response_at).length], ['Đã xử lý / đóng', all.filter((x) => ['done', 'closed'].includes(x.status)).length],
                ['Phản hồi đầu TB', avgMinutes(all, 'first_response_at') === null ? '—' : `${avgMinutes(all, 'first_response_at')} phút`],
                ['Xử lý xong TB', avgMinutes(all, 'resolved_at') === null ? '—' : `${avgMinutes(all, 'resolved_at')} phút`],
                ['Giao dịch cần kiểm tra', data.data!.reviews.filter((r) => r.status === 'open').length], ['Mã đang khóa', data.data!.locks.length],
              ].map(([k, v]) => <div key={k as string} className="rounded-xl border border-border/60 p-3"><p className="text-muted-foreground text-xs">{k}</p><p className="font-heading text-xl">{v}</p></div>)}
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
