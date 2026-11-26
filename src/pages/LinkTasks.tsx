import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ExternalLink, Coins, CheckCircle, Link as LinkIcon, Loader2 } from 'lucide-react';

export default function LinkTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [completions, setCompletions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [shorteningId, setShorteningId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    const { data: linkTasks } = await supabase.from('link_tasks').select('*').eq('is_active', true).order('created_at', { ascending: false });
    setTasks(linkTasks ?? []);

    if (user) {
      const { data: comps } = await supabase.from('link_completions').select('link_task_id').eq('user_id', user.id);
      const counts: Record<string, number> = {};
      (comps ?? []).forEach((c: any) => {
        counts[c.link_task_id] = (counts[c.link_task_id] || 0) + 1;
      });
      setCompletions(counts);
    }
    setLoading(false);
  };

  const openLink = async (task: any) => {
    // If already has shortened_url, open it directly
    if (task.shortened_url) {
      window.open(task.shortened_url, '_blank');
      toast.info('Sau khi vượt link xong, nhấn "Nhận coin" để xác nhận!');
      return;
    }

    // Otherwise, generate shortened URL on-the-fly
    setShorteningId(task.id);
    try {
      const siteUrl = window.location.origin;
      const verifyUrl = `${siteUrl}/coin/verify?task=${task.id}`;

      const { data: session } = await supabase.auth.getSession();
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const resp = await fetch(`https://${projectId}.supabase.co/functions/v1/shorten-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.session?.access_token}`,
        },
        body: JSON.stringify({ url: verifyUrl, provider: task.provider }),
      });
      const result = await resp.json();

      if (result.shortenedUrl) {
        // Save shortened URL to DB for future use
        await supabase.from('link_tasks').update({
          original_url: verifyUrl,
          shortened_url: result.shortenedUrl,
        }).eq('id', task.id);

        // Update local state
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, shortened_url: result.shortenedUrl, original_url: verifyUrl } : t));

        window.open(result.shortenedUrl, '_blank');
        toast.info('Sau khi vượt link xong, nhấn "Nhận coin" để xác nhận!');
      } else {
        toast.error(result.error || 'Không thể rút gọn link. Thử lại sau.');
      }
    } catch {
      toast.error('Lỗi kết nối. Thử lại sau.');
    } finally {
      setShorteningId(null);
    }
  };

  const verifyUrl = (taskId: string) => {
    window.location.href = `/coin/verify?task=${taskId}`;
  };

  const isCompleted = (task: any) => (completions[task.id] || 0) >= task.required_visits;

  if (loading) {
    return (
      <UserLayout>
        <div className="text-center py-16 animate-pulse">
          <p className="font-anime text-muted-foreground">Đang tải...</p>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <div className="mb-6">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider">VƯỢT LINK</h1>
        <p className="text-muted-foreground mt-1 text-sm font-anime">🔗 Vượt link rút gọn để nhận coin~</p>
      </div>

      {tasks.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <LinkIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <p className="font-anime text-muted-foreground">Chưa có nhiệm vụ vượt link nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {tasks.map(task => {
            const done = isCompleted(task);
            const progress = completions[task.id] || 0;
            const isShortening = shorteningId === task.id;

            return (
              <div key={task.id} className={`glass rounded-2xl p-5 relative overflow-hidden transition-all ${done ? 'opacity-60' : 'hover:glow-border-sakura'}`}>
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-sakura" />

                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-lg tracking-wider">{task.name}</h3>
                    {task.description && <p className="text-xs text-muted-foreground font-anime mt-1">{task.description}</p>}
                  </div>
                  {done && <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />}
                </div>

                <div className="flex items-center gap-3 mb-3 text-xs font-anime text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-accent" />
                    {task.coin_reward} coin
                  </span>
                  <span>•</span>
                  <span>{progress}/{task.required_visits} lượt</span>
                  <span>•</span>
                  <span className="capitalize">{task.provider}</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-muted rounded-full h-2 mb-4">
                  <div className="h-2 rounded-full bg-gradient-sakura transition-all" style={{ width: `${Math.min((progress / task.required_visits) * 100, 100)}%` }} />
                </div>

                {!done ? (
                  <div className="flex gap-2">
                    <Button onClick={() => openLink(task)} size="sm" variant="outline" disabled={isShortening}
                      className="flex-1 font-anime rounded-xl border-sakura/30 text-sakura hover:bg-sakura/10">
                      {isShortening ? (
                        <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Đang tạo link...</>
                      ) : (
                        <><ExternalLink className="w-4 h-4 mr-1" /> Vượt link</>
                      )}
                    </Button>
                    <Button onClick={() => verifyUrl(task.id)} size="sm"
                      className="flex-1 bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
                      <Coins className="w-4 h-4 mr-1" />
                      Nhận coin
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-1">
                    <span className="text-xs font-anime text-green-400">✅ Đã hoàn thành</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </UserLayout>
  );
}
