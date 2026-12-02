import { invokeApi } from '@/lib/api';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Sparkles, LogIn, Coins } from 'lucide-react';

type Flag = {
  user_id: string; username: string; risk: 'high' | 'medium' | 'low';
  reasons: string[]; recommendation: string;
  stats?: Record<string, number | string | null>;
};
type Report = { summary: string; flags: Flag[]; analyzed_users?: number; logins?: number; transactions?: number };

const riskStyle: Record<Flag['risk'], string> = {
  high: 'bg-destructive/20 text-destructive border-destructive/40',
  medium: 'bg-accent/20 text-accent border-accent/40',
  low: 'bg-muted text-muted-foreground border-border',
};
const riskLabel = { high: 'Cao', medium: 'Trung bình', low: 'Thấp' };

export default function AdminFraud() {
  const [days, setDays] = useState('7');
  const [userId, setUserId] = useState('all');
  const [useLogins, setUseLogins] = useState(true);
  const [useCoins, setUseCoins] = useState(true);
  const [users, setUsers] = useState<{ user_id: string; username: string }[]>([]);
  const [logins, setLogins] = useState<any[]>([]);
  const [coins, setCoins] = useState<any[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    supabase.from('profiles').select('user_id, username').order('username').then(({ data }) => setUsers(data ?? []));
  }, []);

  useEffect(() => {
    const since = new Date(Date.now() - Number(days) * 86400000).toISOString();
    let lq = supabase.from('login_history').select('*').gte('login_at', since).order('login_at', { ascending: false }).limit(50);
    let cq = supabase.from('coin_history').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(50);
    if (userId !== 'all') { lq = lq.eq('user_id', userId); cq = cq.eq('user_id', userId); }
    lq.then(({ data }) => setLogins(data ?? []));
    cq.then(({ data }) => setCoins(data ?? []));
    setReport(null);
  }, [days, userId]);

  const name = (id: string) => users.find(u => u.user_id === id)?.username ?? id.slice(0, 8);

  const analyze = async () => {
    const sources = [useLogins && 'logins', useCoins && 'coins'].filter(Boolean);
    if (!sources.length) { toast.error('Chọn ít nhất một loại nhật ký'); return; }
    setAnalyzing(true);
    const { data, error } = await invokeApi('detect-suspicious', {
      body: { days: Number(days), user_id: userId === 'all' ? null : userId, sources },
    });
    setAnalyzing(false);
    if (error || data?.error) {
      let msg = data?.error;
      try { msg = msg ?? (await (error as any)?.context?.json())?.error; } catch { /* ignore */ }
      { toast.error(msg ?? 'Phân tích thất bại'); return; }
    }
    setReport(data);
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Khoảng thời gian</Label>
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">24 giờ qua</SelectItem>
                <SelectItem value="7">7 ngày qua</SelectItem>
                <SelectItem value="30">30 ngày qua</SelectItem>
                <SelectItem value="90">90 ngày qua</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Người dùng</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả người dùng</SelectItem>
                {users.map(u => <SelectItem key={u.user_id} value={u.user_id}>{u.username}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={useLogins} onCheckedChange={v => setUseLogins(!!v)} /> Nhật ký đăng nhập</label>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={useCoins} onCheckedChange={v => setUseCoins(!!v)} /> Giao dịch coin</label>
          <Button onClick={analyze} disabled={analyzing} className="ml-auto">
            <Sparkles className="w-4 h-4 mr-2" />{analyzing ? 'AI đang phân tích...' : 'Phân tích bằng AI'}
          </Button>
        </div>
      </div>

      {report && (
        <div className="glass rounded-2xl p-4 space-y-3">
          <h3 className="font-heading tracking-wider">KẾT QUẢ RÀ SOÁT</h3>
          <p className="text-sm">{report.summary}</p>
          {report.analyzed_users !== undefined && (
            <p className="text-xs text-muted-foreground">Đã xét {report.analyzed_users} người dùng · {report.logins} lượt đăng nhập · {report.transactions} giao dịch</p>
          )}
          {report.flags.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không phát hiện hoạt động đáng ngờ.</p>
          ) : report.flags.map(f => (
            <div key={f.user_id} className="rounded-xl border border-border p-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{f.username}</span>
                <Badge variant="outline" className={riskStyle[f.risk]}>Rủi ro {riskLabel[f.risk]}</Badge>
                <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setUserId(f.user_id)}>Xem nhật ký</Button>
              </div>
              <ul className="list-disc pl-5 text-sm space-y-0.5">{f.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
              <p className="text-sm"><span className="text-primary font-semibold">Đề xuất:</span> {f.recommendation}</p>
              {f.stats && (
                <p className="text-xs text-muted-foreground">
                  Đăng nhập {f.stats['logins']} (sai {f.stats['failed_logins']}) · {f.stats['distinct_ips']} IP · Kiếm {f.stats['earned']} · Tiêu {f.stats['spent']} · Số dư {f.stats['balance']}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {useLogins && (
          <div className="glass rounded-2xl p-4">
            <h3 className="font-heading tracking-wider mb-2 flex items-center gap-2"><LogIn className="w-4 h-4" />ĐĂNG NHẬP ({logins.length})</h3>
            <div className="space-y-1 max-h-96 overflow-y-auto text-xs">
              {logins.length === 0 && <p className="text-muted-foreground">Chưa có dữ liệu.</p>}
              {logins.map(l => (
                <div key={l.id} className="flex gap-2 py-1 border-b border-border/50">
                  <span className={l.success ? 'text-primary' : 'text-destructive'}>{l.success ? '✓' : '✗'}</span>
                  <span className="font-semibold">{name(l.user_id)}</span>
                  <span className="text-muted-foreground">{l.ip_address ?? '—'}</span>
                  <span className="ml-auto text-muted-foreground">{new Date(l.login_at).toLocaleString('vi-VN')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {useCoins && (
          <div className="glass rounded-2xl p-4">
            <h3 className="font-heading tracking-wider mb-2 flex items-center gap-2"><Coins className="w-4 h-4" />GIAO DỊCH COIN ({coins.length})</h3>
            <div className="space-y-1 max-h-96 overflow-y-auto text-xs">
              {coins.length === 0 && <p className="text-muted-foreground">Chưa có dữ liệu.</p>}
              {coins.map(c => (
                <div key={c.id} className="flex gap-2 py-1 border-b border-border/50">
                  <span className="font-semibold">{name(c.user_id)}</span>
                  <span className={c.type === 'spend' ? 'text-destructive' : 'text-primary'}>{c.type === 'spend' ? '-' : '+'}{Math.abs(c.amount)}</span>
                  <span className="text-muted-foreground">{c.type}</span>
                  <span className="ml-auto text-muted-foreground">{new Date(c.created_at).toLocaleString('vi-VN')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
