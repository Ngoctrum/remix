import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { CalendarCheck, Flame, Coins, Sparkles } from 'lucide-react';
import mascot from '@/assets/mascot.png';
import { fireSakuraConfetti } from '@/lib/confetti';

export default function DailyCheckin() {
  const { user, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [todayDone, setTodayDone] = useState(false);
  const [streak, setStreak] = useState(0);
  const [lastResult, setLastResult] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from('daily_checkins').select('*').eq('user_id', user.id)
      .order('checked_in_at', { ascending: false }).limit(1)
      .then(({ data }) => {
        const last = data?.[0];
        if (last) {
          const today = new Date().toISOString().split('T')[0];
          if (last.checked_in_at === today) {
            setTodayDone(true);
            setStreak(last.streak);
          } else {
            // Check if yesterday to show current streak
            const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
            if (last.checked_in_at === yesterday) {
              setStreak(last.streak);
            }
          }
        }
      });
  }, [user]);

  const doCheckin = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.rpc('daily_checkin', { _user_id: user.id });
    setLoading(false);
    if (error) { toast.error('Lỗi điểm danh'); return; }
    const result = data as any;
    if (!result.success) { toast.info(result.message); setTodayDone(true); return; }
    setLastResult(result);
    setTodayDone(true);
    setStreak(result.streak);
    fireSakuraConfetti();
    toast.success(`Điểm danh thành công! +${result.coins_earned} coin 🌸`);
    refreshProfile();
  };

  return (
    <UserLayout>
      <div className="max-w-lg mx-auto text-center">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider mb-2">ĐIỂM DANH</h1>
        <p className="text-muted-foreground text-sm font-anime mb-8">🌸 Điểm danh mỗi ngày để nhận coin bonus~</p>

        <div className="glass-sakura rounded-3xl p-6 sm:p-8 glow-border-sakura relative overflow-hidden">
          <div className="absolute top-2 right-2 opacity-20">
            <Sparkles className="w-20 h-20 text-sakura" />
          </div>

          <img src={mascot} alt="Coin-chan" className="w-24 h-24 sm:w-32 sm:h-32 mx-auto animate-float mb-4" />

          {/* Streak display */}
          <div className="flex items-center justify-center gap-2 mb-4">
            <Flame className="w-6 h-6 text-orange-400" />
            <span className="font-heading text-4xl text-gradient-gold">{streak}</span>
            <span className="text-sm font-anime text-muted-foreground">ngày liên tiếp</span>
          </div>

          {/* Streak bonus info */}
          <div className="grid grid-cols-5 gap-1 mb-6">
            {[1, 2, 3, 4, 5].map(day => (
              <div key={day} className={`rounded-xl p-2 text-center ${
                streak >= day ? 'bg-gradient-sakura' : 'bg-muted/50'
              }`}>
                <p className="text-[10px] font-anime text-primary-foreground">Ngày {day}</p>
                <p className="text-xs font-heading">{5 + (day - 1) * 2}</p>
              </div>
            ))}
          </div>

          {todayDone ? (
            <div className="text-center">
              <div className="inline-flex items-center gap-2 bg-primary/15 text-primary px-6 py-3 rounded-2xl">
                <CalendarCheck className="w-5 h-5" />
                <span className="font-anime">Đã điểm danh hôm nay! ✅</span>
              </div>
              {lastResult && (
                <div className="mt-4 flex items-center justify-center gap-2 text-accent">
                  <Coins className="w-5 h-5" />
                  <span className="font-heading text-2xl">+{lastResult.coins_earned}</span>
                  <span className="font-anime text-sm">coin</span>
                </div>
              )}
            </div>
          ) : (
            <Button
              onClick={doCheckin}
              disabled={loading}
              className="w-full sm:w-auto bg-gradient-sakura text-primary-foreground font-heading text-xl tracking-wider hover:opacity-90 rounded-2xl py-6 px-10 animate-pulse-sakura"
            >
              {loading ? '...' : '🌸 ĐIỂM DANH NGAY'}
            </Button>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
