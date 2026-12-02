import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Camera, Coins, ListTodo, Gift, CalendarCheck, TrendingUp, Save, Sparkles, Award } from 'lucide-react';
import mascot from '@/assets/mascot.png';
import { Link } from '@/lib/router-compat';
import GDPRActions from '@/components/GDPRActions';

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ tasksDone: 0, rewardsRedeemed: 0, totalEarned: 0, checkins: 0 });
  const [badges, setBadges] = useState<{ icon: string; name: string }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setAvatarUrl((profile as any).avatar_url ?? null);
      loadStats();
      loadBadges();
    }
  }, [profile]);

  const loadStats = async () => {
    if (!user) return;
    const [tasks, rewards, coins, checkins] = await Promise.all([
      supabase.from('user_tasks').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('user_rewards').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('coin_history').select('amount').eq('user_id', user.id).in('type', ['earn', 'bonus']),
      supabase.from('daily_checkins').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
    ]);
    const totalEarned = (coins.data ?? []).reduce((sum: number, r: any) => sum + r.amount, 0);
    setStats({
      tasksDone: tasks.count ?? 0,
      rewardsRedeemed: rewards.count ?? 0,
      totalEarned,
      checkins: checkins.count ?? 0,
    });
  };

  const loadBadges = async () => {
    if (!user) return;
    // Check for new achievements first
    await supabase.rpc('check_achievements', { _user_id: user.id });
    const { data } = await supabase
      .from('user_achievements')
      .select('achievement_id, achievements(icon, name)')
      .eq('user_id', user.id);
    setBadges((data ?? []).map((d: any) => ({ icon: d.achievements?.icon ?? '🏆', name: d.achievements?.name ?? '' })));
  };

  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (error) { toast.error('Upload thất bại'); setUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    const url = `${publicUrl}?t=${Date.now()}`;
    await supabase.from('profiles').update({ avatar_url: url } as any).eq('user_id', user.id);
    setAvatarUrl(url);
    setUploading(false);
    toast.success('Đã cập nhật avatar! 🌸');
    refreshProfile();
  };

  const saveUsername = async () => {
    if (!user || !username.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ username: username.trim() }).eq('user_id', user.id);
    setSaving(false);
    if (error) { toast.error('Lỗi cập nhật'); return; }
    toast.success('Đã đổi username! ✨');
    refreshProfile();
  };

  const getLevelInfo = (coins: number) => {
    if (coins >= 1000) return { name: '🏆 HUYỀN THOẠI', gradient: 'from-yellow-400 to-amber-500' };
    if (coins >= 500) return { name: '💎 KIM CƯƠNG', gradient: 'from-violet-400 to-purple-500' };
    if (coins >= 200) return { name: '🥇 VÀNG', gradient: 'from-yellow-300 to-yellow-500' };
    if (coins >= 100) return { name: '🥈 BẠC', gradient: 'from-gray-300 to-gray-400' };
    return { name: '🥉 ĐỒNG', gradient: 'from-amber-600 to-amber-700' };
  };

  const level = getLevelInfo(profile?.coins ?? 0);

  const statCards = [
    { label: 'Tổng kiếm được', value: stats.totalEarned, icon: TrendingUp, gradient: 'from-cyan-400 to-blue-500' },
    { label: 'Task hoàn thành', value: stats.tasksDone, icon: ListTodo, gradient: 'from-green-400 to-emerald-500' },
    { label: 'Reward đã đổi', value: stats.rewardsRedeemed, icon: Gift, gradient: 'from-pink-400 to-rose-500' },
    { label: 'Ngày điểm danh', value: stats.checkins, icon: CalendarCheck, gradient: 'from-violet-400 to-purple-500' },
  ];

  return (
    <UserLayout>
      <div className="max-w-2xl mx-auto">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider text-center mb-6">TRANG CÁ NHÂN</h1>

        {/* Avatar & Username */}
        <div className="glass-sakura rounded-3xl p-6 glow-border-sakura relative overflow-hidden mb-6">
          <div className="absolute top-2 right-2 opacity-15">
            <Sparkles className="w-16 h-16 text-sakura" />
          </div>

          <div className="flex flex-col items-center gap-4 relative">
            {/* Avatar */}
            <div className="relative group cursor-pointer" onClick={() => fileRef.current?.click()}>
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden ring-4 ring-sakura/30 transition-all group-hover:ring-sakura/60">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-sakura flex items-center justify-center">
                    <span className="font-heading text-4xl text-primary-foreground">{profile?.username?.charAt(0).toUpperCase()}</span>
                  </div>
                )}
              </div>
              <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              {uploading && (
                <div className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
            </div>

            {/* Level badge */}
            <div className={`px-4 py-1.5 rounded-full bg-gradient-to-r ${level.gradient} text-white text-sm font-anime`}>
              {level.name}
            </div>

            {/* Coin display */}
            <div className="flex items-center gap-2">
              <Coins className="w-6 h-6 text-accent" />
              <span className="font-heading text-4xl text-gradient-gold">{profile?.coins ?? 0}</span>
              <span className="font-anime text-sm text-muted-foreground">coin</span>
            </div>

            {/* Username edit */}
            <div className="flex gap-2 w-full max-w-xs">
              <Input
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="bg-muted/50 border-border/50 rounded-xl font-anime text-center"
                placeholder="Username"
              />
              <Button onClick={saveUsername} disabled={saving || username === profile?.username} size="icon"
                className="bg-gradient-sakura text-primary-foreground rounded-xl hover:opacity-90 flex-shrink-0">
                <Save className="w-4 h-4" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground font-anime">{profile?.email}</p>
          </div>
        </div>

        {/* Badges */}
        {badges.length > 0 && (
          <div className="glass rounded-2xl p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading text-sm tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-accent" /> THÀNH TỰU
              </h3>
              <Link to="/achievements" className="text-[10px] text-sakura font-anime hover:underline">Xem tất cả →</Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <div key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-full glass-sakura text-xs font-anime" title={b.name}>
                  <span>{b.icon}</span>
                  <span className="text-[10px]">{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          {statCards.map(({ label, value, icon: Icon, gradient }) => (
            <div key={label} className="glass rounded-2xl p-4 hover:scale-105 transition-transform relative overflow-hidden">
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${gradient}`} />
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${gradient} mb-2`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-anime">{label}</p>
              <p className="font-heading text-2xl">{value}</p>
            </div>
          ))}
        </div>

        {/* GDPR Actions */}
        <div className="glass rounded-2xl p-4 mt-6">
          <GDPRActions />
        </div>
      </div>
    </UserLayout>
  );
}
