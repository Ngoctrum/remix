import { RefreshCw, Search, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { activationLabels, type ActivationRecord, useActivationHistory } from '@/hooks/use-activation-history';
import { Link } from '@/lib/router-compat';

export default function ActivationHistory({ onLookup, onSupport }: { onLookup: (code: string) => void; onSupport: (record: ActivationRecord) => void }) {
  const { records, loading, refreshing, error, refresh } = useActivationHistory();
  return <section className="py-4 space-y-4">
    <div className="flex items-center justify-between gap-2"><h2 className="font-heading">LỊCH SỬ KÍCH HOẠT</h2><Button variant="outline" size="icon" disabled={refreshing} title="Cập nhật trạng thái" aria-label="Cập nhật trạng thái" onClick={() => void refresh()}><RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /></Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : records.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có lịch sử kích hoạt.</p> : <div className="divide-y divide-border">{records.map(record => <article key={record.id} className="py-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-mono text-sm">{record.public_code}</h3><span className={`text-sm ${record.status === 'failed' ? 'text-destructive' : 'text-primary'}`}>{activationLabels[record.status] ?? 'Chưa có kết quả'}</span></div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{new Date(record.created_at).toLocaleString('vi-VN')}</span>{record.order_id && <span>Đơn #{record.order_id.slice(0, 8)}</span>}{record.queue_position && <span>Vị trí #{record.queue_position}</span>}</div>
      {record.device_status && <p className={`text-sm ${record.device_status === 'failed' ? 'text-destructive' : 'text-primary'}`}>{record.device_status === 'ready' ? `Đã lấy máy${record.server ? ` · ${record.server}` : ''}` : 'Lấy máy chưa thành công'}</p>}
      {record.last_error && <p className="text-sm text-destructive">{record.last_error}</p>}
      <p className="text-xs text-muted-foreground">Cập nhật: {new Date(record.updated_at).toLocaleString('vi-VN')}</p>
      <div className="flex flex-wrap gap-2">{record.public_code.startsWith('MR-') ? <Button variant="outline" size="sm" onClick={() => onLookup(record.public_code)}><Search className="w-4 h-4 mr-2" />Tra cứu</Button> : <Button variant="outline" size="sm" asChild><Link to="/shop/orders"><Search className="w-4 h-4 mr-2" />Xem đơn hàng cũ</Link></Button>}<Button variant="ghost" size="sm" onClick={() => onSupport(record)}><Sparkles className="w-4 h-4 mr-2" />Hỗ trợ lỗi</Button></div>
    </article>)}</div>}
  </section>;
}