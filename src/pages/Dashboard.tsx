import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Wallet, Coins, ListTodo, Gift, TrendingUp, Sparkles, CalendarCheck, Trophy } from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import mascot from '@/assets/mascot.png';

export default function Dashboard() {
  const { profile } = useAuth();
  const [tasksDone, setTasksDone] = useState(0);
  const [rewardsRedeemed, setRewardsRedeemed] = useState(0);

  useEffect(() => {
    if (!profile) return;
    supabase.from('user_tasks').select('id', { count: 'exact', head: true }).eq('user_id', profile.user_id)
      .then(({ count }) => setTasksDone(count ?? 0));
    supabase.from('user_rewards').select('id', { count: 'exact', head: true }).eq('user_id', profile.user_id)
      .then(({ count }) => setRewardsRedeemed(count ?? 0));
  }, [profile]);

  const getLevelInfo = (coins: number) => {
    if (coins >= 1000) return { name: '🏆 HUYỀN THOẠI', progress: 100 };
    if (coins >= 500) return { name: '💎 KIM CƯƠNG', progress: (coins / 1000) * 100 };
    if (coins >= 200) return { name: '🥇 VÀNG', progress: (coins / 500) * 100 };
    if (coins >= 100) return { name: '🥈 BẠC', progress: (coins / 200) * 100 };
    return { name: '🥉 ĐỒNG', progress: (coins / 100) * 100 };
  };

  const level = getLevelInfo(profile?.coins ?? 0);

  const stats = [
    { label: 'COIN HIỆN TẠI', value: profile?.coins ?? 0, icon: Coins, gradient: 'from-yellow-400 to-amber-500', glow: true },
    { label: 'TASK ĐÃ LÀM', value: tasksDone, icon: ListTodo, gradient: 'from-cyan-400 to-blue-500' },
    { label: 'REWARD ĐÃ ĐỔI', value: rewardsRedeemed, icon: Gift, gradient: 'from-pink-400 to-rose-500' },
    { label: 'TỔNG KIẾM ĐƯỢC', value: (profile?.coins ?? 0) + rewardsRedeemed * 50, icon: TrendingUp, gradient: 'from-violet-400 to-purple-500' },
  ];

  return (
    <UserLayout>
      {/* Anime welcome banner */}
      <div className="mb-6 rounded-2xl glass-sakura glow-border-sakura p-5 relative overflow-hidden">
        <div className="absolute -right-4 -bottom-4 opacity-30">
          <img src={mascot} alt="" className="w-32 h-32" />
        </div>
        <div className="relative flex items-start gap-4">
          <img src={mascot} alt="Coin-chan" className="w-16 h-16 sm:w-20 sm:h-20 animate-float shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-sakura" />
              <span className="text-xs text-sakura font-anime">おかえりなさい~ Chào mừng trở lại!</span>
            </div>
            <h1 className="font-heading text-xl sm:text-3xl text-gradient-sakura tracking-wider break-words">
              XIN CHÀO, {profile?.username?.toUpperCase()}!
            </h1>
            <p className="text-muted-foreground mt-1 text-xs sm:text-sm font-anime">
              Hãy hoàn thành nhiệm vụ để kiếm thêm coin nhé~ ✨🌸
            </p>
            {/* Level progress */}
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-anime text-accent">{level.name}</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden max-w-[200px]">
                <div className="h-full bg-gradient-sakura rounded-full transition-all" style={{ width: `${level.progress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        <Link to="/topup">
          <Button size="sm" className="bg-linear-to-r from-yellow-400 to-amber-500 text-white font-anime rounded-xl whitespace-nowrap hover:opacity-90 border-0">
            <Wallet className="w-4 h-4 mr-1" /> Nạp coin
          </Button>
        </Link>
        <Link to="/checkin">
          <Button size="sm" className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl whitespace-nowrap hover:opacity-90">
            <CalendarCheck className="w-4 h-4 mr-1" /> Điểm danh
          </Button>
        </Link>
        <Link to="/leaderboard">
          <Button size="sm" variant="outline" className="font-anime rounded-xl whitespace-nowrap border-sakura/30 text-sakura hover:bg-sakura/10">
            <Trophy className="w-4 h-4 mr-1" /> Xếp hạng
          </Button>
        </Link>
        <Link to="/tasks">
          <Button size="sm" variant="outline" className="font-anime rounded-xl whitespace-nowrap border-primary/30 text-primary hover:bg-primary/10">
            <ListTodo className="w-4 h-4 mr-1" /> Làm nhiệm vụ
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map(({ label, value, icon: Icon, gradient, glow }) => (
          <div key={label} className={`rounded-2xl p-4 sm:p-5 transition-all duration-300 sm:hover:scale-105 relative min-w-0 overflow-hidden glass ${
            glow ? 'glow-border-sakura' : ''
          }`}>
            <div className={`absolute top-0 left-0 right-0 h-1 bg-linear-to-r ${gradient}`} />
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center bg-linear-to-br ${gradient} mb-3 ${
              glow ? 'animate-pulse-sakura' : ''
            }`}>
              <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wider font-anime">{label}</p>
            <p className={`text-xl sm:text-3xl font-heading mt-0.5 truncate ${glow ? 'text-gradient-gold' : 'text-foreground'}`}>{value}</p>
          </div>
        ))}
      </div>
    </UserLayout>
  );
}
