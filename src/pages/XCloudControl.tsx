import { useState } from 'react';
import { Link, useParams } from '@/lib/router-compat';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Loader2, Maximize2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { invokeFn, timeLeft } from '@/lib/xcloud';

/** Device control inside our own website: the share link is embedded in a frame. */
export default function XCloudControl() {
  const { id } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [retrying, setRetrying] = useState(false);
  const q = useQuery({
    queryKey: ['xcloud-rental', id, user?.id],
    enabled: !!user && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('xcloud_rentals').select('*').eq('id', id!).eq('user_id', user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
    refetchInterval: (s) => (s.state.data && !s.state.data.share_url ? 10000 : false),
  });
  const r = q.data;
  const expired = r?.end_time && new Date(r.end_time).getTime() < Date.now();

  const retry = async () => {
    setRetrying(true);
    try {
      const res = await invokeFn('xcloud', { action: 'retry_share', rental_id: id });
      if (res?.error) toast.error(res.error);
    } catch (e) { toast.error((e as Error).message); }
    finally { setRetrying(false); qc.invalidateQueries({ queryKey: ['xcloud-rental', id] }); }
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-background">
      <header className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <Button asChild variant="ghost" size="sm"><Link to="/xcloud"><ArrowLeft className="w-4 h-4 mr-1" />Quay lại</Link></Button>
        <div className="min-w-0 flex-1 text-sm truncate">
          <span className="font-heading">{r?.plan_name ?? 'XCloud Phone'}</span>
          {r?.end_time && <span className="text-muted-foreground ml-2">Còn lại: {timeLeft(r.end_time)}</span>}
        </div>
        {r?.share_url && !expired && (
          <Button asChild variant="outline" size="sm"><a href={r.share_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 sm:mr-1" /><span className="hidden sm:inline">Mở tab mới</span></a></Button>
        )}
        {r?.share_url && !expired && (
          <Button variant="ghost" size="sm" onClick={() => document.getElementById('xcloud-frame')?.requestFullscreen?.()}><Maximize2 className="w-4 h-4" /></Button>
        )}
      </header>
      <main className="flex-1 min-h-0 flex items-center justify-center">
        {q.isLoading ? <Loader2 className="w-6 h-6 animate-spin" />
          : q.isError ? <p className="text-sm text-muted-foreground">Không tải được máy, vui lòng thử lại.</p>
          : !r ? <p className="text-sm text-muted-foreground">Không tìm thấy máy này.</p>
          : expired ? <p className="text-sm text-muted-foreground p-4 text-center">Máy đã hết hạn. Quay lại để thuê máy mới.</p>
          : r.share_url ? (
            <iframe id="xcloud-frame" title="Điều khiển XCloud Phone" src={r.share_url} className="w-full h-full border-0"
              allow="clipboard-read; clipboard-write; fullscreen; autoplay" allowFullScreen />
          ) : (
            <div className="text-center space-y-3 p-4">
              <p className="text-sm text-muted-foreground">Đang tạo link điều khiển máy…</p>
              <Button size="sm" variant="outline" disabled={retrying} onClick={retry}>{retrying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Thử lại'}</Button>
            </div>
          )}
      </main>
    </div>
  );
}
