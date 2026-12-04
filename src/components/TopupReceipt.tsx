import { Fragment, useState } from 'react';
import { Link } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Download, AlertTriangle, Loader2, LifeBuoy } from 'lucide-react';
import { toast } from 'sonner';
import { invokeFn } from '@/lib/xcloud';

export type ReceiptTopup = {
  id: string; code: string; amount_vnd: number; coins: number; status: string; created_at: string;
  payos_order_code: number | null; paid_at?: string | null; expires_at?: string | null;
};
const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';
const time = (s?: string | null) => (s ? new Date(s).toLocaleString('vi-VN') : '—');

export function topupState(t: ReceiptTopup) {
  if (t.status === 'paid') return { label: 'Đã thanh toán', tone: 'text-green-400' };
  if (t.status === 'cancelled') return { label: 'Đã hủy', tone: 'text-muted-foreground' };
  if (t.status === 'refunded') return { label: 'Đã thu hồi', tone: 'text-red-400' };
  if (t.expires_at && new Date(t.expires_at) < new Date()) return { label: 'Đã hết hạn', tone: 'text-red-400' };
  return { label: 'Chờ thanh toán', tone: 'text-yellow-400' };
}

export default function TopupReceipt({ topup, onChecked }: { topup: ReceiptTopup; onChecked: () => void }) {
  const [busy, setBusy] = useState(false);
  const state = topupState(topup);
  const rows: [string, string][] = [
    ['Mã giao dịch', topup.code], ['Mã đơn ngân hàng', String(topup.payos_order_code ?? '—')], ['Số tiền', vnd(topup.amount_vnd)],
    ['Coin nhận', `${topup.coins} coin`], ['Trạng thái', state.label], ['Tạo lúc', time(topup.created_at)],
    ['Hết hạn lúc', time(topup.expires_at)], ['Thanh toán lúc', time(topup.paid_at)],
  ];
  const download = () => {
    const text = ['BIÊN NHẬN NẠP COIN', '', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = `bien-nhan-${topup.code}.txt`; a.click(); URL.revokeObjectURL(a.href);
  };
  const report = async () => {
    setBusy(true);
    try {
      const r = await invokeFn<{ ok: boolean; message: string }>('support', { action: 'report_topup', topup_id: topup.id });
      (r.ok ? toast.success : toast.info)(r.message);
      onChecked();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="glass-card rounded-2xl p-5 space-y-3">
      <h2 className="font-heading">Biên nhận giao dịch</h2>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        {rows.map(([k, v]) => (<Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className={`font-mono break-all ${k === 'Trạng thái' ? state.tone : ''}`}>{v}</dd></Fragment>))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={download}><Download className="w-4 h-4 mr-1" />Tải biên nhận</Button>
        {topup.status === 'pending' && (
          <Button variant="outline" size="sm" disabled={busy} onClick={report}>
            {busy ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <AlertTriangle className="w-4 h-4 mr-1" />}Tôi đã chuyển tiền
          </Button>
        )}
        <Button asChild variant="ghost" size="sm"><Link to={`/support?new=topup&ref=${topup.code}`}><LifeBuoy className="w-4 h-4 mr-1" />Gửi vé hỗ trợ</Link></Button>
      </div>
      {topup.status === 'pending' && <p className="text-xs text-muted-foreground">Chuyển rồi mà chưa thấy coin? Bấm “Tôi đã chuyển tiền” để kiểm tra lại. Nếu chưa thấy tiền về, admin sẽ xem giúp bạn.</p>}
    </div>
  );
}
