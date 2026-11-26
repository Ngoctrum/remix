import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Trophy, Crown, Medal, Award } from 'lucide-react';

interface LeaderboardEntry {
  user_id: string;
  username: string;
  total_earned: number;
  current_coins: number;
}

const getLevelInfo = (coins: number) => {
  if (coins >= 1000) return { name: '🏆 HUYỀN THOẠI', color: 'text-gradient-gold' };
  if (coins >= 500) return { name: '💎 KIM CƯƠNG', color: 'text-gradient-aurora' };
  if (coins >= 200) return { name: '🥇 VÀNG', color: 'text-accent' };
  if (coins >= 100) return { name: '🥈 BẠC', color: 'text-foreground' };
  return { name: '🥉 ĐỒNG', color: 'text-muted-foreground' };
};

const rankIcons = [
  <Crown className="w-6 h-6 text-yellow-400" />,
  <Medal className="w-6 h-6 text-gray-300" />,
  <Award className="w-6 h-6 text-amber-600" />,
];

const rankGradients = [
  'from-yellow-400/20 to-amber-500/10 glow-border-sakura',
  'from-gray-300/10 to-gray-400/5',
  'from-amber-600/10 to-orange-500/5',
];

export default function Leaderboard() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    supabase.rpc('get_leaderboard').then(({ data }) => {
      setEntries((data as LeaderboardEntry[]) ?? []);
    });
  }, []);

  return (
    <UserLayout>
      <div className="mb-6 text-center">
        <Trophy className="w-10 h-10 text-accent mx-auto mb-2" />
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-gold tracking-wider">BẢNG XẾP HẠNG</h1>
        <p className="text-muted-foreground text-sm font-anime mt-1">🌟 Top người chơi kiếm được nhiều coin nhất</p>
      </div>

      <div className="max-w-2xl mx-auto space-y-2 sm:space-y-3">
        {entries.map((entry, i) => {
          const level = getLevelInfo(entry.current_coins);
          const isMe = entry.user_id === user?.id;
          return (
            <div key={entry.user_id} className={`rounded-2xl p-3 sm:p-4 flex items-center gap-3 sm:gap-4 transition-all relative overflow-hidden ${
              i < 3 ? `glass bg-gradient-to-r ${rankGradients[i]}` : 'glass'
            } ${isMe ? 'ring-2 ring-sakura/50' : ''}`}>
              {/* Rank number */}
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center bg-muted/50 flex-shrink-0">
                {i < 3 ? rankIcons[i] : <span className="font-heading text-lg text-muted-foreground">{i + 1}</span>}
              </div>

              {/* User info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-base sm:text-lg tracking-wider truncate">
                    {entry.username}
                    {isMe && <span className="text-sakura ml-1 text-xs font-anime">(bạn)</span>}
                  </span>
                </div>
                <span className={`text-[10px] sm:text-xs font-anime ${level.color}`}>{level.name}</span>
              </div>

              {/* Score */}
              <div className="text-right flex-shrink-0">
                <p className="font-heading text-xl sm:text-2xl text-gradient-gold">{entry.total_earned}</p>
                <p className="text-[10px] text-muted-foreground font-anime">tổng coin</p>
              </div>
            </div>
          );
        })}

        {entries.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <p className="font-anime text-lg">Chưa có ai trên bảng xếp hạng~ 🌸</p>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
