import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Shield, Monitor, Clock, MapPin } from 'lucide-react';

interface LoginEntry {
  id: string;
  ip_address: string | null;
  user_agent: string | null;
  login_at: string;
  success: boolean;
}

export default function LoginHistory() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LoginEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('login_history')
      .select('*')
      .eq('user_id', user.id)
      .order('login_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setEntries((data as LoginEntry[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const parseUA = (ua: string | null) => {
    if (!ua) return 'Không rõ';
    if (ua.includes('Mobile')) return '📱 Di động';
    if (ua.includes('Chrome')) return '💻 Chrome';
    if (ua.includes('Firefox')) return '💻 Firefox';
    if (ua.includes('Safari')) return '💻 Safari';
    return '💻 Trình duyệt khác';
  };

  const formatTime = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString('vi-VN') + ' ' + date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider">BẢO MẬT</h1>
          <p className="text-muted-foreground text-sm font-anime mt-1">
            <Shield className="w-4 h-4 inline" /> Lịch sử đăng nhập gần đây
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="glass rounded-2xl p-4 h-16 animate-pulse" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-12 glass rounded-2xl">
            <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
            <p className="text-muted-foreground font-anime">Chưa có lịch sử đăng nhập</p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry, i) => (
              <div key={entry.id} className={`glass rounded-2xl p-4 relative overflow-hidden ${i === 0 ? 'glow-border-sakura' : ''}`}>
                {i === 0 && <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-sakura" />}
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    entry.success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {entry.success ? '✅' : '❌'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{entry.success ? 'Đăng nhập thành công' : 'Đăng nhập thất bại'}</span>
                      {i === 0 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-sakura/20 text-sakura font-anime">Mới nhất</span>}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground font-anime flex-wrap">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatTime(entry.login_at)}</span>
                      <span className="flex items-center gap-1"><Monitor className="w-3 h-3" />{parseUA(entry.user_agent)}</span>
                      {entry.ip_address && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{entry.ip_address}</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}
