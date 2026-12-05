import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { ArrowUpCircle, ArrowDownCircle, Star } from 'lucide-react';

const typeConfig: Record<string, { label: string; icon: any; color: string; gradient: string }> = {
  earn: { label: 'Kiếm', icon: ArrowUpCircle, color: 'text-primary', gradient: 'from-primary to-mint-glow' },
  spend: { label: 'Tiêu', icon: ArrowDownCircle, color: 'text-destructive', gradient: 'from-red-400 to-orange-400' },
  bonus: { label: 'Bonus', icon: Star, color: 'text-accent', gradient: 'from-yellow-400 to-amber-400' },
};

export default function CoinHistory() {
  const { user } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (!user) return;
    let query = supabase.from('coin_history').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (filter !== 'all') query = query.eq('type', filter as 'earn' | 'spend' | 'bonus');
    query.then(({ data }) => setHistory(data ?? []));
  }, [user, filter]);

  const filters = [
    { key: 'all', label: 'Tất cả' },
    { key: 'earn', label: '💰 Kiếm' },
    { key: 'spend', label: '🛒 Tiêu' },
    { key: 'bonus', label: '⭐ Bonus' },
  ];

  return (
    <UserLayout>
      <div className="mb-6">
        <h1 className="font-heading text-2xl sm:text-4xl text-gradient-aurora tracking-wider">LỊCH SỬ COIN</h1>
        <p className="text-muted-foreground mt-1 text-sm font-anime">📜 Theo dõi giao dịch coin của bạn~</p>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {filters.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`px-3 sm:px-4 py-2 rounded-2xl font-anime text-xs sm:text-sm transition-all whitespace-nowrap ${
              filter === f.key ? 'bg-gradient-sakura text-white shadow-sakura' : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {history.map(item => {
          const config = typeConfig[item.type] ?? typeConfig['earn']!;
          const Icon = config.icon;
          return (
            <div key={item.id} className="glass rounded-2xl p-3 sm:p-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1 bg-linear-to-b ${config.gradient}`} />
              <div className="flex items-center gap-3 pl-2 min-w-0">
                <div className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center bg-linear-to-br ${config.gradient}`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <span className={`font-anime text-xs sm:text-sm ${config.color}`}>{config.label}</span>
                  <p className="text-[10px] sm:text-xs text-muted-foreground font-anime">
                    {new Date(item.created_at).toLocaleString('vi-VN')}
                  </p>
                </div>
              </div>
              <p className={`font-heading text-lg sm:text-2xl shrink-0 ${item.type === 'spend' ? 'text-destructive' : 'text-gradient-gold'}`}>
                {item.type === 'spend' ? '-' : '+'}{item.amount}
              </p>
            </div>
          );
        })}
        {history.length === 0 && (
          <div className="text-center py-16 text-muted-foreground font-anime">
            <p className="text-lg">Chưa có giao dịch nào~ 🌸</p>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
