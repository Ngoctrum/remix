import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { toast } from 'sonner';
import { Trophy, Lock, Sparkles } from 'lucide-react';

interface Achievement {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  coin_threshold: number;
  task_threshold: number;
  streak_threshold: number;
}

export default function Achievements() {
  const { user } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [earned, setEarned] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadData();
    checkNew();
  }, [user]);

  const loadData = async () => {
    const [{ data: all }, { data: mine }] = await Promise.all([
      supabase.from('achievements').select('*').order('coin_threshold'),
      supabase.from('user_achievements').select('achievement_id').eq('user_id', user!.id),
    ]);
    setAchievements((all as Achievement[]) ?? []);
    setEarned(new Set((mine ?? []).map((m: any) => m.achievement_id)));
    setLoading(false);
  };

  const checkNew = async () => {
    const { data } = await supabase.rpc('check_achievements', { _user_id: user!.id });
    const result = data as any;
    if (result?.new_achievements?.length > 0) {
      result.new_achievements.forEach((a: any) => {
        toast.success(`🎉 Đạt thành tựu: ${a.icon} ${a.name}`);
      });
      loadData();
    }
  };

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider">THÀNH TỰU</h1>
          <p className="text-muted-foreground text-sm font-anime mt-1">
            <Sparkles className="w-4 h-4 inline" /> Đã đạt {earned.size}/{achievements.length} thành tựu
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass rounded-2xl p-4 h-24 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((a) => {
              const unlocked = earned.has(a.id);
              return (
                <div
                  key={a.id}
                  className={`glass rounded-2xl p-4 relative overflow-hidden transition-all ${
                    unlocked ? 'glow-border-sakura' : 'opacity-60 grayscale'
                  }`}
                >
                  {unlocked && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-sakura" />
                  )}
                  <div className="flex items-start gap-3">
                    <div className={`text-3xl ${unlocked ? '' : 'opacity-50'}`}>
                      {a.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-sm tracking-wider truncate">{a.name}</h3>
                        {!unlocked && <Lock className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
                        {unlocked && <Trophy className="w-3 h-3 text-accent flex-shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground font-anime mt-0.5">{a.description}</p>
                      <div className="flex gap-2 mt-1.5 flex-wrap">
                        {a.coin_threshold > 0 && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/20 text-accent font-anime">
                            💰 {a.coin_threshold} coin
                          </span>
                        )}
                        {a.task_threshold > 0 && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-anime">
                            📋 {a.task_threshold} task
                          </span>
                        )}
                        {a.streak_threshold > 0 && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sakura/20 text-sakura font-anime">
                            🔥 {a.streak_threshold} ngày
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </UserLayout>
  );
}
