import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Share2, Copy, Link as LinkIcon } from 'lucide-react';

export default function ShareLinks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [creating, setCreating] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('tasks').select('*').then(({ data }) => setTasks(data ?? []));
    if (user) {
      supabase.from('bypass_links').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
        .then(({ data }) => setLinks(data ?? []));
    }
  }, [user]);

  const createLink = async (taskId: string) => {
    if (!user) return;
    setCreating(taskId);
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    const { error } = await supabase.from('bypass_links').insert({ user_id: user.id, task_id: taskId, code });
    setCreating(null);
    if (error) { toast.error('Không thể tạo link'); return; }
    toast.success('Đã tạo link! 🌸');
    const { data } = await supabase.from('bypass_links').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setLinks(data ?? []);
  };

  const copyLink = (code: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/nhancoin?code=${code}`);
    toast.success('Đã copy! ✨');
  };

  return (
    <UserLayout>
      <div className="mb-6">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider">CHIA SẺ LINK</h1>
        <p className="text-muted-foreground mt-1 text-sm font-anime">🔗 Tạo link chia sẻ để nhận bonus coin~</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        {tasks.map(task => (
          <div key={task.id} className="glass rounded-2xl p-4 sm:p-5 relative overflow-hidden hover:glow-border-sakura transition-all">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-sakura" />
            <h3 className="font-heading text-lg tracking-wider mb-1">{task.name}</h3>
            <p className="text-xs text-muted-foreground mb-4 font-anime">{task.description}</p>
            <Button onClick={() => createLink(task.id)} disabled={creating === task.id} size="sm" variant="outline"
              className="font-anime rounded-xl border-sakura/30 text-sakura hover:bg-sakura/10">
              <Share2 className="w-4 h-4 mr-1" />
              {creating === task.id ? '...' : '🌸 Tạo link'}
            </Button>
          </div>
        ))}
      </div>

      {links.length > 0 && (
        <>
          <h2 className="font-heading text-xl tracking-wider mb-3 text-gradient-sakura">LINK ĐÃ TẠO</h2>
          <div className="space-y-2">
            {links.map(link => (
              <div key={link.id} className="glass rounded-2xl p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <LinkIcon className="w-4 h-4 text-sakura flex-shrink-0" />
                  <code className="text-xs text-accent truncate font-anime">/nhancoin?code={link.code}</code>
                </div>
                <Button size="sm" variant="ghost" onClick={() => copyLink(link.code)} className="flex-shrink-0 rounded-xl">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </>
      )}
    </UserLayout>
  );
}
