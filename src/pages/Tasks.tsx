import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { CheckCircle, Play, FileText, BarChart3, Coins, ExternalLink, Loader2, Link as LinkIcon } from 'lucide-react';
import { fireConfetti } from '@/lib/confetti';

const typeIcons: Record<string, any> = { video: Play, survey: BarChart3, post: FileText, link: LinkIcon };
const typeLabels: Record<string, string> = { video: 'Video', survey: 'Khảo sát', post: 'Bài đăng', link: 'Vượt Link' };
const typeColors: Record<string, string> = { video: 'from-red-400 to-orange-400', survey: 'from-blue-400 to-cyan-400', post: 'from-violet-400 to-pink-400', link: 'from-pink-400 to-rose-400' };

interface UnifiedTask {
  id: string;
  name: string;
  description: string | null;
  coin_reward: number;
  type: string;
  // Link task specific
  isLinkTask?: boolean;
  required_visits?: number;
  provider?: string;
  shortened_url?: string | null;
  original_url?: string;
  is_active?: boolean;
}

export default function Tasks() {
  const { user, refreshProfile } = useAuth();
  const [tasks, setTasks] = useState<UnifiedTask[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [linkCompletions, setLinkCompletions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [shorteningId, setShorteningId] = useState<string | null>(null);

  useEffect(() => { loadTasks(); }, [user]);

  const loadTasks = async () => {
    // Load both regular tasks and link tasks in parallel
    const [{ data: regularTasks }, { data: linkTasks }] = await Promise.all([
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('link_tasks').select('*').eq('is_active', true).order('created_at', { ascending: false }),
    ]);

    // Map regular tasks
    const regular: UnifiedTask[] = (regularTasks ?? []).map(t => ({
      id: t.id,
      name: t.name,
      description: t.description,
      coin_reward: t.coin_reward,
      type: t.type,
      isLinkTask: false,
    }));

    // Map link tasks
    const links: UnifiedTask[] = (linkTasks ?? []).map(t => ({
      id: t.id,
      name: t.name,
      description: t.description,
      coin_reward: t.coin_reward,
      type: 'link',
      isLinkTask: true,
      required_visits: t.required_visits,
      provider: t.provider,
      shortened_url: t.shortened_url,
      original_url: t.original_url,
      is_active: t.is_active,
    }));

    setTasks([...regular, ...links]);

    if (user) {
      const [{ data: done }, { data: comps }] = await Promise.all([
        supabase.from('user_tasks').select('task_id').eq('user_id', user.id),
        supabase.from('link_completions').select('link_task_id').eq('user_id', user.id),
      ]);
      setCompletedIds(new Set((done ?? []).map((d: any) => d.task_id)));
      const counts: Record<string, number> = {};
      (comps ?? []).forEach((c: any) => {
        counts[c.link_task_id] = (counts[c.link_task_id] || 0) + 1;
      });
      setLinkCompletions(counts);
    }
  };

  const completeTask = async (taskId: string) => {
    if (!user) return;
    setLoading(taskId);
    const { data, error } = await supabase.rpc('complete_task', { _user_id: user.id, _task_id: taskId });
    setLoading(null);
    if (error || !data) { toast.error('Không thể hoàn thành nhiệm vụ'); return; }
    fireConfetti();
    toast.success('Hoàn thành nhiệm vụ! 🎉✨');
    setCompletedIds(prev => new Set(prev).add(taskId));
    refreshProfile();
  };

  const openLink = async (task: UnifiedTask) => {
    if (task.shortened_url) {
      window.open(task.shortened_url, '_blank');
      return;
      return;
    }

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
        await supabase.from('link_tasks').update({
          original_url: verifyUrl,
          shortened_url: result.shortenedUrl,
        }).eq('id', task.id);

        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, shortened_url: result.shortenedUrl, original_url: verifyUrl } : t));
        window.open(result.shortenedUrl, '_blank');
      } else {
        toast.error(result.error || 'Không thể rút gọn link. Thử lại sau.');
      }
    } catch {
      toast.error('Lỗi kết nối. Thử lại sau.');
    } finally {
      setShorteningId(null);
    }
  };

  const isLinkCompleted = (task: UnifiedTask) => (linkCompletions[task.id] || 0) >= (task.required_visits || 1);

  return (
    <UserLayout>
      <div className="mb-6">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-aurora tracking-wider">NHIỆM VỤ</h1>
        <p className="text-muted-foreground mt-1 text-sm font-anime">🌸 Hoàn thành nhiệm vụ để nhận coin~</p>
      </div>

      <div className="grid gap-3">
        {tasks.map(task => {
          const Icon = typeIcons[task.type] || Play;
          const gradient = typeColors[task.type] || 'from-primary to-accent';

          if (task.isLinkTask) {
            const done = isLinkCompleted(task);
            const progress = linkCompletions[task.id] || 0;
            const isShortening = shorteningId === task.id;

            return (
              <div key={`link-${task.id}`} className={`glass rounded-2xl p-4 sm:p-5 transition-all relative overflow-hidden ${done ? 'opacity-50' : 'hover:glow-border-sakura'}`}>
                <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${gradient}`} />
                <div className="flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex-shrink-0 flex items-center justify-center bg-gradient-to-br ${done ? 'from-muted to-muted' : gradient}`}>
                      <LinkIcon className={`w-5 h-5 ${done ? 'text-muted-foreground' : 'text-white'}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading text-lg sm:text-xl tracking-wider">{task.name}</h3>
                        {done && <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />}
                      </div>
                      {task.description && <p className="text-xs sm:text-sm text-muted-foreground font-anime line-clamp-2">{task.description}</p>}
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] inline-block px-2 py-0.5 rounded-full font-anime bg-gradient-to-r ${gradient} text-white`}>
                          Vượt Link
                        </span>
                        <span className="text-[10px] text-muted-foreground font-anime">{progress}/{task.required_visits} lượt</span>
                        <span className="text-[10px] text-muted-foreground font-anime capitalize">• {task.provider}</span>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-muted rounded-full h-1.5 ml-13">
                    <div className="h-1.5 rounded-full bg-gradient-sakura transition-all" style={{ width: `${Math.min((progress / (task.required_visits || 1)) * 100, 100)}%` }} />
                  </div>

                  <div className="flex items-center justify-between pl-13 sm:pl-0">
                    <div className="flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-accent" />
                      <span className="font-heading text-xl sm:text-2xl text-gradient-gold">+{task.coin_reward}</span>
                    </div>
                    {done ? (
                      <div className="flex items-center gap-1 text-primary bg-primary/10 px-3 py-1.5 rounded-xl">
                        <CheckCircle className="w-4 h-4" />
                        <span className="text-xs font-anime">Xong ✨</span>
                      </div>
                    ) : (
                      <Button onClick={() => openLink(task)} size="sm" variant="outline" disabled={isShortening}
                        className="font-anime rounded-xl border-sakura/30 text-sakura hover:bg-sakura/10">
                        {isShortening ? (
                          <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> Tạo link...</>
                        ) : (
                          <><ExternalLink className="w-3.5 h-3.5 mr-1" /> Vượt link</>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          // Regular task
          const done = completedIds.has(task.id);
          return (
            <div key={task.id} className={`glass rounded-2xl p-4 sm:p-5 transition-all relative overflow-hidden ${done ? 'opacity-50' : 'hover:glow-border-sakura'}`}>
              <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${gradient}`} />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex-shrink-0 flex items-center justify-center bg-gradient-to-br ${done ? 'from-muted to-muted' : gradient}`}>
                    <Icon className={`w-5 h-5 ${done ? 'text-muted-foreground' : 'text-white'}`} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg sm:text-xl tracking-wider">{task.name}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground font-anime line-clamp-2">{task.description}</p>
                    <span className={`text-[10px] mt-1 inline-block px-2 py-0.5 rounded-full font-anime bg-gradient-to-r ${gradient} text-white`}>
                      {typeLabels[task.type]}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-accent" />
                    <span className="font-heading text-xl sm:text-2xl text-gradient-gold">+{task.coin_reward}</span>
                  </div>
                  {done ? (
                    <div className="flex items-center gap-1 text-primary bg-primary/10 px-3 py-1.5 rounded-xl">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-xs font-anime">Xong ✨</span>
                    </div>
                  ) : (
                    <Button onClick={() => completeTask(task.id)} disabled={loading === task.id} size="sm"
                      className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl hover:opacity-90">
                      {loading === task.id ? '...' : '🌸 Làm ngay'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {tasks.length === 0 && (
          <div className="text-center py-16 text-muted-foreground font-anime">
            <p className="text-lg">Chưa có nhiệm vụ nào~ 🌸</p>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
