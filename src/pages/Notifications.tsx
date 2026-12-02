import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Bell, CheckCheck, Trash2, Info, CheckCircle, AlertTriangle, Gift, X } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';

const typeIcons: Record<string, any> = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  reward: Gift,
};

const typeColors: Record<string, string> = {
  info: 'from-blue-400 to-cyan-400',
  success: 'from-green-400 to-emerald-400',
  warning: 'from-yellow-400 to-orange-400',
  reward: 'from-pink-400 to-rose-400',
};

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setNotifications(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const markAsRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true } as any).eq('id', id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true } as any).eq('user_id', user.id).eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    toast.success('Đã đánh dấu tất cả đã đọc ✨');
  };

  const deleteNotif = async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <UserLayout>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider">THÔNG BÁO</h1>
            <p className="text-muted-foreground mt-1 text-sm font-anime">
              🔔 {unreadCount > 0 ? `Bạn có ${unreadCount} thông báo chưa đọc` : 'Không có thông báo mới~'}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button onClick={markAllRead} size="sm" variant="outline" className="font-anime rounded-xl border-sakura/30 text-sakura hover:bg-sakura/10">
              <CheckCheck className="w-4 h-4 mr-1" /> Đọc tất cả
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {notifications.map(notif => {
          const Icon = typeIcons[notif.type] || Info;
          const gradient = typeColors[notif.type] || typeColors['info'];
          return (
            <div
              key={notif.id}
              onClick={() => {
                if (!notif.is_read) markAsRead(notif.id);
                if (notif.link) navigate(notif.link);
              }}
              className={`glass rounded-2xl p-4 flex items-start gap-3 transition-all cursor-pointer relative overflow-hidden ${
                !notif.is_read ? 'glow-border-sakura' : 'opacity-70'
              } hover:opacity-100`}
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${gradient}`} />
              <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center bg-gradient-to-br ${gradient}`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0 pl-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-heading text-sm tracking-wider truncate">{notif.title}</h3>
                  {!notif.is_read && <div className="w-2 h-2 rounded-full bg-sakura flex-shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground font-anime mt-0.5">{notif.message}</p>
                <p className="text-[10px] text-muted-foreground font-anime mt-1">
                  {new Date(notif.created_at).toLocaleString('vi-VN')}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="flex-shrink-0 text-muted-foreground hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); deleteNotif(notif.id); }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          );
        })}

        {!loading && notifications.length === 0 && (
          <div className="text-center py-16 text-muted-foreground font-anime">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg">Chưa có thông báo nào~ 🌸</p>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </UserLayout>
  );
}
