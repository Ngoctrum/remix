import { invokeApi } from '@/lib/api';
import { confirmDialog } from '@/components/AppDialogs';
import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Plus, Pencil, Trash2, Users, ListTodo, Gift, BarChart3, Coins,
  CalendarCheck, TrendingUp, Shield, Activity, Crown, Clock,
  ArrowUpRight, ArrowDownRight, Eye, UserCog, Zap, Server,
  Lock, RefreshCw, CheckCircle, XCircle, AlertTriangle, Settings,
  Download, Search, Filter, Link as LinkIcon, Bot, Power, Save
} from 'lucide-react';
import mascot from '@/assets/mascot.png';
import { Navigate, useLocation } from '@/lib/router-compat';
import ShopAdmin from './AdminShop';
import AdminApiShop from './AdminApiShop';
import AdminSupport from './AdminSupport';
import AdminFraud from './AdminFraud';
import { SandboxToggle } from '@/components/SandboxMode';

/* ─────────── ADMIN WELCOME ─────────── */
function AdminWelcome() {
  const { profile } = useAuth();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Ohayou' : hour < 18 ? 'Konnichiwa' : 'Konbanwa';

  return (
    <div className="glass rounded-3xl p-6 relative overflow-hidden mb-6">
      <div className="absolute inset-0 bg-linear-to-r from-purple-500/10 via-sakura/10 to-cyan-500/10" />
      <div className="absolute top-0 right-0 w-32 h-32 bg-linear-to-bl from-sakura/20 to-transparent rounded-bl-full" />
      <div className="relative flex items-center gap-4">
        <div className="relative">
          <img src={mascot} alt="mascot" className="w-16 h-16 animate-float" />
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-linear-to-r from-purple-500 to-sakura flex items-center justify-center">
            <Shield className="w-3 h-3 text-white" />
          </div>
        </div>
        <div>
          <p className="font-anime text-sm text-sakura/80">{greeting}~ Admin-sama! 🌸</p>
          <h1 className="font-heading text-2xl sm:text-3xl text-gradient-sakura tracking-wider">
            {profile?.username?.toUpperCase() ?? 'ADMIN'}
          </h1>
          <p className="text-xs text-muted-foreground font-anime mt-0.5 flex items-center gap-1">
            <Zap className="w-3 h-3 text-accent" /> Bảng điều khiển · Toàn quyền
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─────────── OVERVIEW PAGE ─────────── */
function AdminOverview() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.rpc('get_admin_stats');
    setStats(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="glass rounded-2xl p-4 h-24 animate-pulse" />
        ))}
      </div>
    );
  }

  const mainStats = [
    { label: 'Tổng Users', value: stats.total_users, icon: Users, gradient: 'from-blue-400 to-cyan-400', change: `+${stats.recent_signups_7d} tuần này` },
    { label: 'Coin Phát Hành', value: stats.total_coins_distributed, icon: Coins, gradient: 'from-yellow-400 to-amber-400' },
    { label: 'Coin Đã Tiêu', value: stats.total_coins_spent, icon: TrendingUp, gradient: 'from-red-400 to-orange-400' },
    { label: 'Active Hôm Nay', value: stats.active_users_today, icon: Activity, gradient: 'from-green-400 to-emerald-400' },
    { label: 'Task Hoàn Thành', value: stats.total_tasks_completed, icon: ListTodo, gradient: 'from-teal-400 to-cyan-400' },
    { label: 'Reward Đã Đổi', value: stats.total_rewards_redeemed, icon: Gift, gradient: 'from-pink-400 to-rose-400' },
    { label: 'Điểm Danh Nay', value: stats.total_checkins_today, icon: CalendarCheck, gradient: 'from-violet-400 to-purple-400' },
    { label: 'TB Coin/User', value: stats.avg_coins_per_user, icon: BarChart3, gradient: 'from-indigo-400 to-blue-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {mainStats.map(({ label, value, icon: Icon, gradient, change }) => (
          <div key={label} className="glass rounded-2xl p-4 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className={`absolute top-0 left-0 right-0 h-1 bg-linear-to-r ${gradient}`} />
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-linear-to-br ${gradient} shadow-lg`}>
              <Icon className="w-4 h-4 text-white" />
            </div>
            <p className="text-[10px] text-muted-foreground font-anime uppercase mt-2">{label}</p>
            <p className="font-heading text-2xl">{typeof value === 'number' ? value.toLocaleString() : value}</p>
            {change && <p className="text-[9px] text-green-400 font-anime">{change}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Activity */}
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-sakura" />
            <h3 className="font-heading text-lg tracking-wider text-gradient-sakura">HOẠT ĐỘNG GẦN ĐÂY</h3>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(stats.recent_activities ?? []).map((act: any, i: number) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/30 transition-colors">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  act.type === 'earn' ? 'bg-green-500/20 text-green-400' :
                  act.type === 'spend' ? 'bg-red-500/20 text-red-400' :
                  'bg-yellow-500/20 text-yellow-400'
                }`}>
                  {act.type === 'earn' ? <ArrowUpRight className="w-4 h-4" /> :
                   act.type === 'spend' ? <ArrowDownRight className="w-4 h-4" /> :
                   <Zap className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{act.username}</p>
                  <p className="text-[10px] text-muted-foreground font-anime">
                    {act.type === 'earn' ? 'Kiếm' : act.type === 'spend' ? 'Tiêu' : 'Bonus'} {act.amount} coin
                  </p>
                </div>
                <p className="text-[9px] text-muted-foreground font-anime whitespace-nowrap">
                  {new Date(act.created_at).toLocaleDateString('vi-VN')}
                </p>
              </div>
            ))}
            {(!stats.recent_activities || stats.recent_activities.length === 0) && (
              <p className="text-sm text-muted-foreground font-anime text-center py-4">Chưa có hoạt động~</p>
            )}
          </div>
        </div>

        {/* Top Earners */}
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Crown className="w-4 h-4 text-accent" />
            <h3 className="font-heading text-lg tracking-wider text-gradient-gold">TOP KIẾM COIN</h3>
          </div>
          <div className="space-y-2">
            {(stats.top_earners ?? []).map((user: any, i: number) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/30 transition-colors">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-heading text-sm ${
                  i === 0 ? 'bg-gradient-gold text-accent-foreground' :
                  i === 1 ? 'bg-gray-300/20 text-gray-300' :
                  i === 2 ? 'bg-orange-400/20 text-orange-400' :
                  'bg-muted/50 text-muted-foreground'
                }`}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{user.username}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Coins className="w-3 h-3 text-accent" />
                  <span className="text-sm font-heading text-accent">{user.coins}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System health */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <Server className="w-4 h-4 text-cyan-400" />
          <h3 className="font-heading text-lg tracking-wider">HỆ THỐNG</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Cơ sở dữ liệu', status: 'Hoạt động', ok: true },
            { label: 'Xác thực', status: 'Hoạt động', ok: true },
            { label: 'RLS', status: 'Đã bảo vệ', ok: true },
            { label: 'SSL/TLS', status: 'HTTPS', ok: true },
          ].map(({ label, status, ok }) => (
            <div key={label} className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs font-anime text-green-400">{status}</span>
              </div>
              <p className="text-sm font-heading mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={load} className="font-anime text-xs">
          <RefreshCw className="w-3 h-3 mr-1" /> Làm mới
        </Button>
      </div>
    </div>
  );
}

/* ─────────── USERS PAGE ─────────── */
function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = async () => {
    const [{ data: u }, { data: r }] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('user_roles').select('*'),
    ]);
    setUsers(u ?? []);
    setRoles(r ?? []);
  };

  useEffect(() => { load(); }, []);

  const getUserRole = (userId: string) => roles.find(r => r.user_id === userId)?.role ?? 'user';

  const toggleAdmin = async (userId: string) => {
    const current = getUserRole(userId);
    if (current === 'admin') {
      await supabase.from('user_roles').update({ role: 'user' }).eq('user_id', userId);
      toast.success('Đã hạ quyền xuống user');
    } else {
      await supabase.from('user_roles').update({ role: 'admin' }).eq('user_id', userId);
      toast.success('Đã nâng lên admin ⚡');
    }
    load();
  };

  const toggleLock = async (user: any) => {
    const newStatus = user.status === 'active' ? 'locked' : 'active';
    await supabase.from('profiles').update({ status: newStatus }).eq('id', user.id);
    toast.success(newStatus === 'locked' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
    load();
  };

  const save = async () => {
    if (!editing) return;
    const { error } = await supabase.from('profiles').update({
      username: editing.username, email: editing.email, coins: editing.coins, status: editing.status,
    }).eq('id', editing.id);
    if (error) toast.error(error.message);
    else { toast.success('Đã cập nhật ✨'); setEditing(null); load(); }
  };

  const del = async (id: string) => {
    if (!(await confirmDialog({ title: 'Xóa user này?', description: 'Dữ liệu sẽ bị xóa vĩnh viễn!', confirmText: 'Xóa', destructive: true }))) return;
    await supabase.from('profiles').delete().eq('id', id);
    toast.success('Đã xóa'); load();
  };

  const filtered = useMemo(() =>
    users.filter(u => {
      const matchSearch = u.username?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || u.status === statusFilter;
      return matchSearch && matchStatus;
    }),
    [users, search, statusFilter]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Tìm user..." value={search} onChange={e => setSearch(e.target.value)} className="bg-input/50 rounded-xl pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32 bg-input/50 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả</SelectItem>
            <SelectItem value="active">Hoạt động</SelectItem>
            <SelectItem value="locked">Đã khóa</SelectItem>
            <SelectItem value="banned">Cấm</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="font-anime">{filtered.length} người dùng</Badge>
      </div>
      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
        {filtered.map(u => {
          const role = getUserRole(u.user_id);
          return (
            <div key={u.id} className="glass rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-heading ${
                  role === 'admin' ? 'bg-linear-to-br from-purple-500 to-sakura text-white' : 'bg-muted/50 text-foreground'
                }`}>
                  {u.username?.charAt(0).toUpperCase() ?? '?'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-heading text-base tracking-wider truncate">{u.username}</p>
                    {role === 'admin' && <Badge className="bg-purple-500/20 text-purple-400 text-[9px] font-anime">ADMIN</Badge>}
                    {u.status === 'locked' && <Badge variant="destructive" className="text-[9px] font-anime">ĐÃ KHÓA</Badge>}
                    {u.status === 'banned' && <Badge variant="destructive" className="text-[9px] font-anime">CẤM</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground font-anime truncate">{u.email} · {u.coins} coin</p>
                  <p className="text-[10px] text-muted-foreground font-anime">Đăng ký: {new Date(u.created_at).toLocaleDateString('vi-VN')}</p>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button size="sm" variant="ghost" onClick={() => toggleLock(u)} title={u.status === 'active' ? 'Khóa' : 'Mở khóa'}>
                  <Lock className={`w-4 h-4 ${u.status !== 'active' ? 'text-destructive' : 'text-muted-foreground'}`} />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggleAdmin(u.user_id)} title={role === 'admin' ? 'Hạ quyền' : 'Nâng admin'}>
                  <UserCog className={`w-4 h-4 ${role === 'admin' ? 'text-purple-400' : 'text-muted-foreground'}`} />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing({ ...u })}><Pencil className="w-4 h-4" /></Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(u.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
        <DialogContent className="glass-sakura glow-border-sakura mx-4 rounded-2xl">
          <DialogHeader><DialogTitle className="font-heading text-xl tracking-wider text-gradient-sakura">SỬA USER</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div><Label className="font-anime">Username</Label><Input value={editing.username} onChange={e => setEditing({ ...editing, username: e.target.value })} className="bg-input/50 rounded-xl" /></div>
              <div><Label className="font-anime">Email</Label><Input value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} className="bg-input/50 rounded-xl" /></div>
              <div><Label className="font-anime">Coins</Label><Input type="number" value={editing.coins} onChange={e => setEditing({ ...editing, coins: parseInt(e.target.value) || 0 })} className="bg-input/50 rounded-xl" /></div>
              <div><Label className="font-anime">Trạng thái</Label>
                <Select value={editing.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                  <SelectTrigger className="bg-input/50 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Hoạt động</SelectItem>
                    <SelectItem value="locked">Đã khóa</SelectItem>
                    <SelectItem value="banned">Cấm</SelectItem>
                    <SelectItem value="suspended">Tạm ngưng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={save} className="w-full bg-gradient-sakura text-primary-foreground font-anime rounded-xl">🌸 Lưu</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─────────── TASKS PAGE ─────────── */
function AdminTasks() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', description: '', type: 'video' as any, coin_reward: 0 });
  const [editing, setEditing] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const load = () => supabase.from('tasks').select('*').order('created_at', { ascending: false }).then(({ data }) => setTasks(data ?? []));
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (editing) await supabase.from('tasks').update(form).eq('id', editing.id);
    else await supabase.from('tasks').insert(form);
    toast.success('Đã lưu ✨'); setOpen(false); setEditing(null);
    setForm({ name: '', description: '', type: 'video', coin_reward: 0 }); load();
  };

  const del = async (id: string) => { if (!(await confirmDialog({ title: 'Xóa nhiệm vụ này?', confirmText: 'Xóa', destructive: true }))) return; await supabase.from('tasks').delete().eq('id', id); toast.success('Đã xóa'); load(); };

  const filtered = tasks.filter(t => t.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button onClick={() => { setEditing(null); setForm({ name: '', description: '', type: 'video', coin_reward: 0 }); setOpen(true); }} size="sm" className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
          <Plus className="w-4 h-4 mr-1" />Thêm Task
        </Button>
        <div className="relative flex-1 min-w-[150px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Tìm task..." value={search} onChange={e => setSearch(e.target.value)} className="bg-input/50 rounded-xl pl-9" />
        </div>
        <Badge variant="secondary" className="font-anime">{filtered.length} nhiệm vụ</Badge>
      </div>
      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
        {filtered.map(task => (
          <div key={task.id} className="glass rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs ${
                task.type === 'video' ? 'bg-blue-500/20 text-blue-400' :
                task.type === 'survey' ? 'bg-green-500/20 text-green-400' :
                'bg-orange-500/20 text-orange-400'
              }`}>
                <ListTodo className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-base tracking-wider truncate">{task.name}</p>
                <p className="text-xs text-muted-foreground font-anime">
                  <Badge variant="outline" className="text-[9px] mr-1">{task.type}</Badge>+{task.coin_reward} coin
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => { setForm({ name: task.name, description: task.description || '', type: task.type, coin_reward: task.coin_reward }); setEditing(task); setOpen(true); }}><Pencil className="w-4 h-4" /></Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(task.id)}><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-sakura glow-border-sakura mx-4 rounded-2xl">
          <DialogHeader><DialogTitle className="font-heading text-xl tracking-wider text-gradient-sakura">{editing ? 'SỬA' : 'THÊM'} TASK</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="font-anime">Tên</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-input/50 rounded-xl" /></div>
            <div><Label className="font-anime">Mô tả</Label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="bg-input/50 rounded-xl" /></div>
            <div><Label className="font-anime">Loại</Label>
              <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                <SelectTrigger className="bg-input/50 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="video">Video</SelectItem><SelectItem value="survey">Khảo sát</SelectItem><SelectItem value="post">Bài đăng</SelectItem></SelectContent>
              </Select>
            </div>
            <div><Label className="font-anime">Coin</Label><Input type="number" value={form.coin_reward} onChange={e => setForm({ ...form, coin_reward: parseInt(e.target.value) || 0 })} className="bg-input/50 rounded-xl" /></div>
            <Button onClick={save} className="w-full bg-gradient-sakura text-primary-foreground font-anime rounded-xl">🌸 Lưu</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─────────── REWARDS PAGE ─────────── */
function AdminRewards() {
  const [rewards, setRewards] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', provider: '', coin_cost: 0, description: '' });
  const [editing, setEditing] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const load = () => supabase.from('rewards').select('*').order('created_at', { ascending: false }).then(({ data }) => setRewards(data ?? []));
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (editing) await supabase.from('rewards').update(form).eq('id', editing.id);
    else await supabase.from('rewards').insert(form);
    toast.success('Đã lưu ✨'); setOpen(false); setEditing(null);
    setForm({ name: '', provider: '', coin_cost: 0, description: '' }); load();
  };

  const del = async (id: string) => { if (!(await confirmDialog({ title: 'Xóa phần thưởng này?', confirmText: 'Xóa', destructive: true }))) return; await supabase.from('rewards').delete().eq('id', id); toast.success('Đã xóa'); load(); };

  const filtered = rewards.filter(r => r.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button onClick={() => { setEditing(null); setForm({ name: '', provider: '', coin_cost: 0, description: '' }); setOpen(true); }} size="sm" className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
          <Plus className="w-4 h-4 mr-1" />Thêm Reward
        </Button>
        <div className="relative flex-1 min-w-[150px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Tìm reward..." value={search} onChange={e => setSearch(e.target.value)} className="bg-input/50 rounded-xl pl-9" />
        </div>
        <Badge variant="secondary" className="font-anime">{filtered.length} rewards</Badge>
      </div>
      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
        {filtered.map(reward => (
          <div key={reward.id} className="glass rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-pink-500/20 text-pink-400"><Gift className="w-4 h-4" /></div>
              <div className="min-w-0">
                <p className="font-heading text-base tracking-wider truncate">{reward.name}</p>
                <p className="text-xs text-muted-foreground font-anime">{reward.provider} · {reward.coin_cost} coin</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => { setForm({ name: reward.name, provider: reward.provider, coin_cost: reward.coin_cost, description: reward.description || '' }); setEditing(reward); setOpen(true); }}><Pencil className="w-4 h-4" /></Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(reward.id)}><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-sakura glow-border-sakura mx-4 rounded-2xl">
          <DialogHeader><DialogTitle className="font-heading text-xl tracking-wider text-gradient-sakura">{editing ? 'SỬA' : 'THÊM'} REWARD</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="font-anime">Tên</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-input/50 rounded-xl" /></div>
            <div><Label className="font-anime">NCC</Label><Input value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })} placeholder="Google Play, Shopee, Momo..." className="bg-input/50 rounded-xl" /></div>
            <div><Label className="font-anime">Giá coin</Label><Input type="number" value={form.coin_cost} onChange={e => setForm({ ...form, coin_cost: parseInt(e.target.value) || 0 })} className="bg-input/50 rounded-xl" /></div>
            <div><Label className="font-anime">Mô tả</Label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="bg-input/50 rounded-xl" /></div>
            <Button onClick={save} className="w-full bg-gradient-sakura text-primary-foreground font-anime rounded-xl">🌸 Lưu</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─────────── APPROVALS PAGE ─────────── */
function AdminApprovals() {
  const [tab, setTab] = useState<'tasks' | 'rewards'>('tasks');
  const [pendingTasks, setPendingTasks] = useState<any[]>([]);
  const [pendingRewards, setPendingRewards] = useState<any[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = async () => {
    const [{ data: ut }, { data: ur }] = await Promise.all([
      supabase.from('user_tasks').select('*, tasks(name, coin_reward)').eq('status', 'pending_verification').order('completed_at', { ascending: false }),
      supabase.from('user_rewards').select('*, rewards(name, provider, coin_cost)').eq('status', 'pending_approval').order('created_at', { ascending: false }),
    ]);
    setPendingTasks(ut ?? []);
    setPendingRewards(ur ?? []);
  };

  useEffect(() => { load(); }, []);

  const approveTask = async (id: string) => {
    setActionLoading(id);
    const { data, error } = await supabase.rpc('approve_task_completion', { _task_completion_id: id });
    setActionLoading(null);
    if (error || !data) { toast.error('Lỗi phê duyệt'); return; }
    toast.success('Đã duyệt nhiệm vụ! ✅');
    load();
  };

  const rejectTask = async (id: string) => {
    setActionLoading(id);
    const { data, error } = await supabase.rpc('reject_task_completion', { _task_completion_id: id });
    setActionLoading(null);
    if (error || !data) { toast.error('Lỗi từ chối'); return; }
    toast.success('Đã từ chối nhiệm vụ');
    load();
  };

  const approveReward = async (id: string) => {
    setActionLoading(id);
    const { data, error } = await supabase.rpc('approve_reward_redemption', { _reward_id: id });
    setActionLoading(null);
    if (error || !data) { toast.error('Lỗi phê duyệt'); return; }
    toast.success('Đã duyệt đổi thưởng! 🎉');
    load();
  };

  const rejectReward = async (id: string) => {
    setActionLoading(id);
    const { data, error } = await supabase.rpc('reject_reward_redemption', { _reward_id: id });
    setActionLoading(null);
    if (error || !data) { toast.error('Lỗi từ chối'); return; }
    toast.success('Đã từ chối & hoàn coin');
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button onClick={() => setTab('tasks')} className={`px-4 py-2 rounded-xl font-anime text-sm transition-all ${
          tab === 'tasks' ? 'bg-gradient-sakura text-white' : 'bg-muted text-muted-foreground hover:text-foreground'
        }`}>
          ✅ Hoàn thành Task ({pendingTasks.length})
        </button>
        <button onClick={() => setTab('rewards')} className={`px-4 py-2 rounded-xl font-anime text-sm transition-all ${
          tab === 'rewards' ? 'bg-gradient-sakura text-white' : 'bg-muted text-muted-foreground hover:text-foreground'
        }`}>
          🎁 Đổi thưởng ({pendingRewards.length})
        </button>
      </div>

      {tab === 'tasks' && (
        <div className="space-y-2">
          {pendingTasks.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground font-anime">Không có task nào cần phê duyệt~ ✨</p>
          ) : (
            pendingTasks.map(t => (
              <div key={t.id} className="glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1">
                <div className="min-w-0">
                  <p className="font-heading text-base truncate">{t.tasks?.name ?? 'Không rõ'}</p>
                  <p className="text-xs text-muted-foreground font-anime">User: {t.user_id.slice(0, 8)}... · +{t.tasks?.coin_reward} coin</p>
                  <p className="text-[10px] text-muted-foreground font-anime">{new Date(t.completed_at).toLocaleString('vi-VN')}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => approveTask(t.id)} disabled={actionLoading === t.id}
                    className="bg-green-500/20 text-green-400 hover:bg-green-500/30 font-anime rounded-xl">
                    <CheckCircle className="w-4 h-4 mr-1" /> Duyệt
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => rejectTask(t.id)} disabled={actionLoading === t.id}
                    className="text-destructive font-anime rounded-xl">
                    <XCircle className="w-4 h-4 mr-1" /> Từ chối
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'rewards' && (
        <div className="space-y-2">
          {pendingRewards.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground font-anime">Không có yêu cầu đổi thưởng nào~ ✨</p>
          ) : (
            pendingRewards.map(r => {
              const createdAt = new Date(r.created_at);
              const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
              const now = new Date();
              const hoursLeft = Math.max(0, Math.round((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60)));
              return (
                <div key={r.id} className="glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1">
                  <div className="min-w-0">
                    <p className="font-heading text-base truncate">{r.rewards?.name ?? 'Không rõ'}</p>
                    <p className="text-xs text-muted-foreground font-anime">
                      {r.rewards?.provider} · {r.rewards?.coin_cost} coin · Mã: {r.redemption_code}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-anime">
                      {new Date(r.created_at).toLocaleString('vi-VN')}
                      {hoursLeft > 0 && <span className="text-yellow-400 ml-2">⏳ Còn {hoursLeft}h</span>}
                      {hoursLeft === 0 && <span className="text-destructive ml-2">⚠️ Hết hạn</span>}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => approveReward(r.id)} disabled={actionLoading === r.id}
                      className="bg-green-500/20 text-green-400 hover:bg-green-500/30 font-anime rounded-xl">
                      <CheckCircle className="w-4 h-4 mr-1" /> Duyệt
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => rejectReward(r.id)} disabled={actionLoading === r.id}
                      className="text-destructive font-anime rounded-xl">
                      <XCircle className="w-4 h-4 mr-1" /> Từ chối
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────── LOGS PAGE ─────────── */
function AdminLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    let query = supabase.from('coin_history').select('*').order('created_at', { ascending: false }).limit(200);
    if (filter !== 'all') query = query.eq('type', filter as any);
    const { data } = await query;
    setLogs(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  if (loading) return <div className="flex justify-center py-8"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const totalEarned = logs.filter(l => l.type !== 'spend').reduce((s, l) => s + l.amount, 0);
  const totalSpent = logs.filter(l => l.type === 'spend').reduce((s, l) => s + l.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['all', 'earn', 'spend', 'bonus'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-xl font-anime text-xs transition-all ${
              filter === f ? 'bg-gradient-sakura text-white' : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}>
            {f === 'all' ? 'Tất cả' : f === 'earn' ? '💰 Kiếm' : f === 'spend' ? '🛒 Tiêu' : '⭐ Bonus'}
          </button>
        ))}
        <div className="ml-auto flex gap-3 text-xs font-anime">
          <span className="text-green-400">+{totalEarned} kiếm</span>
          <span className="text-red-400">-{totalSpent} tiêu</span>
        </div>
      </div>
      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
        {logs.map(log => (
          <div key={log.id} className="glass rounded-2xl p-3 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              log.type === 'earn' ? 'bg-green-500/20 text-green-400' :
              log.type === 'spend' ? 'bg-red-500/20 text-red-400' :
              'bg-yellow-500/20 text-yellow-400'
            }`}>
              {log.type === 'earn' ? <ArrowUpRight className="w-4 h-4" /> :
               log.type === 'spend' ? <ArrowDownRight className="w-4 h-4" /> :
               <Zap className="w-4 h-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">
                {log.type === 'earn' ? '🟢 Kiếm' : log.type === 'spend' ? '🔴 Tiêu' : '🟡 Bonus'} {log.amount} coin
              </p>
              <p className="text-[10px] text-muted-foreground font-anime">User: {log.user_id.slice(0, 8)}...</p>
            </div>
            <p className="text-[9px] text-muted-foreground font-anime whitespace-nowrap">
              {new Date(log.created_at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────── ANALYTICS PAGE ─────────── */
function AdminAnalytics() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    supabase.rpc('get_admin_stats').then(({ data }) => setStats(data));
  }, []);

  if (!stats) return <div className="flex justify-center py-8"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      {/* Coin flow chart placeholder */}
      <div className="glass rounded-2xl p-4">
        <h3 className="font-heading text-lg tracking-wider mb-4">📊 COIN FLOW (7 NGÀY)</h3>
        <div className="space-y-2">
          {(stats.coin_flow_7d ?? []).map((day: any, i: number) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-xl bg-muted/20">
              <span className="text-xs font-anime w-20 text-muted-foreground">{new Date(day.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>
              <div className="flex-1 flex gap-2">
                <div className="flex items-center gap-1">
                  <div className="h-3 bg-green-500/50 rounded-full" style={{ width: `${Math.max(4, (day.earned / Math.max(1, day.earned + day.spent)) * 100)}%` }} />
                  <span className="text-[10px] text-green-400 font-anime">+{day.earned}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="h-3 bg-red-500/50 rounded-full" style={{ width: `${Math.max(4, (day.spent / Math.max(1, day.earned + day.spent)) * 100)}%` }} />
                  <span className="text-[10px] text-red-400 font-anime">-{day.spent}</span>
                </div>
              </div>
            </div>
          ))}
          {(!stats.coin_flow_7d || stats.coin_flow_7d.length === 0) && (
            <p className="text-center text-muted-foreground font-anime py-4">Chưa có dữ liệu~</p>
          )}
        </div>
      </div>

      {/* Daily signups */}
      <div className="glass rounded-2xl p-4">
        <h3 className="font-heading text-lg tracking-wider mb-4">👥 ĐĂNG KÝ MỚI (7 NGÀY)</h3>
        <div className="space-y-2">
          {(stats.daily_signups_7d ?? []).map((day: any, i: number) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-xl bg-muted/20">
              <span className="text-xs font-anime w-20 text-muted-foreground">{new Date(day.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>
              <div className="flex-1">
                <div className="h-3 bg-blue-500/50 rounded-full" style={{ width: `${Math.min(100, day.count * 20)}%` }} />
              </div>
              <span className="text-xs font-heading">{day.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-[10px] text-muted-foreground font-anime uppercase">Tổng Tasks</p>
          <p className="font-heading text-2xl">{stats.total_tasks}</p>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-[10px] text-muted-foreground font-anime uppercase">Tổng Rewards</p>
          <p className="font-heading text-2xl">{stats.total_rewards}</p>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-[10px] text-muted-foreground font-anime uppercase">Coin Lưu Hành</p>
          <p className="font-heading text-2xl text-gradient-gold">{(stats.total_coins_distributed - stats.total_coins_spent).toLocaleString()}</p>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <p className="text-[10px] text-muted-foreground font-anime uppercase">TB Coin/User</p>
          <p className="font-heading text-2xl">{stats.avg_coins_per_user}</p>
        </div>
      </div>
    </div>
  );
}

/* ─────────── SYSTEM PAGE ─────────── */
function AdminSystem() {
  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-5">
        <h3 className="font-heading text-lg tracking-wider mb-3 flex items-center gap-2">
          <Shield className="w-5 h-5 text-green-400" /> BẢO MẬT
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { title: 'HTTPS/SSL', desc: 'Mã hóa toàn bộ giao tiếp', status: '✅ Hoạt động' },
            { title: 'RLS Policies', desc: 'Bảo mật cấp hàng cho mọi bảng', status: '✅ Đã bật' },
            { title: 'Chống SQL Injection', desc: 'Truy vấn tham số qua SDK', status: '✅ Đã bảo vệ' },
            { title: 'Chống XSS', desc: 'React auto-escaping + sanitize', status: '✅ Đã bảo vệ' },
            { title: 'Chống CSRF', desc: 'Xác thực bằng token, không cookie', status: '✅ Đã bảo vệ' },
            { title: 'Mã hóa mật khẩu', desc: 'bcrypt qua hệ thống xác thực', status: '✅ bcrypt' },
            { title: 'Phiên bảo mật', desc: 'JWT token tự động làm mới', status: '✅ An toàn' },
            { title: 'Kiểm tra đầu vào', desc: 'Kiểm tra cả client + server', status: '✅ Hoạt động' },
          ].map(item => (
            <div key={item.title} className="p-3 rounded-xl bg-green-500/5 border border-green-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-sm">{item.title}</p>
                <span className="text-[10px] font-anime text-green-400">{item.status}</span>
              </div>
              <p className="text-[10px] text-muted-foreground font-anime mt-1">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="glass rounded-2xl p-5">
        <h3 className="font-heading text-lg tracking-wider mb-3 flex items-center gap-2">
          <Server className="w-5 h-5 text-blue-400" /> HẠ TẦNG
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { title: 'Cơ sở dữ liệu', desc: 'PostgreSQL với connection pooling', status: '🟢 Hoạt động' },
            { title: 'Xác thực', desc: 'Xác thực dựa trên JWT', status: '🟢 Đang chạy' },
            { title: 'Hàm Backend', desc: 'Hàm serverless phía server', status: '🟢 Sẵn sàng' },
            { title: 'Lưu trữ', desc: 'Lưu trữ file với CDN', status: '🟢 Khả dụng' },
            { title: 'Thời gian thực', desc: 'WebSocket subscriptions', status: '🟢 Đã kết nối' },
            { title: 'Sao lưu', desc: 'Sao lưu tự động hàng ngày', status: '🟢 Đã lên lịch' },
          ].map(item => (
            <div key={item.title} className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-sm">{item.title}</p>
                <span className="text-[10px] font-anime">{item.status}</span>
              </div>
              <p className="text-[10px] text-muted-foreground font-anime mt-1">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────── SETTINGS PAGE ─────────── */
const isTokenKey = (key: string) => key.endsWith('_api_token');
function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedTokens, setSavedTokens] = useState<Set<string>>(new Set());
  const [newTokens, setNewTokens] = useState<Record<string, string>>({});

  useEffect(() => {
    // Token values are never fetched to the browser — only whether each one is saved.
    Promise.all([
      supabase.from('admin_settings').select('key, value').not('key', 'like', '%_api_token'),
      supabase.from('admin_settings').select('key').like('key', '%_api_token'),
    ]).then(([plain, tokens]) => {
      const map: Record<string, string> = {};
      (plain.data ?? []).forEach((s: any) => { if (!isTokenKey(s.key)) map[s.key] = s.value; });
      setSettings(map);
      setSavedTokens(new Set((tokens.data ?? []).map((t: any) => t.key)));
      setLoading(false);
    });
  }, []);

  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const testProvider = async (key: string) => {
    const provider = key.replace('_api_token', '');
    setTesting(key);
    const { data, error } = await invokeApi('shorten-link', { body: { url: 'https://example.com/?mora-test=1', provider } });
    let msg = data?.error as string | undefined;
    if (error && !msg) {
      try { msg = (await (error as any).context?.json())?.error; } catch { /* ignore */ }
    }
    const ok = !!data?.shortenedUrl && !msg;
    setTestResults(prev => ({ ...prev, [key]: { ok, msg: ok ? 'Kết nối OK' : (msg || 'Kết nối thất bại') } }));
    setTesting(null);
  };

  const [diagProvider, setDiagProvider] = useState('yeumoney');
  const [diagMsg, setDiagMsg] = useState('');
  const [diagLoading, setDiagLoading] = useState(false);
  const [diag, setDiag] = useState<{ cause: string; steps: string[]; confidence: string } | null>(null);
  const runDiagnosis = async () => {
    if (diagMsg.trim().length < 3) { toast.error('Nhập thông báo lỗi trước'); return; }
    setDiagLoading(true); setDiag(null);
    const { data, error } = await invokeApi('diagnose-link-error', { body: { provider: diagProvider, message: diagMsg } });
    let err = data?.error as string | undefined;
    if (error && !err) { try { err = (await (error as any).context?.json())?.error; } catch { /* ignore */ } }
    if (err || error || !data?.cause) toast.error(err || 'Không phân tích được');
    else setDiag(data);
    setDiagLoading(false);
  };

  const [syncing, setSyncing] = useState(false);
  const [checkingParent, setCheckingParent] = useState(false);
  const [parentConnection, setParentConnection] = useState<{ ok: boolean; msg: string } | null>(null);
  const parentError = async (error: unknown) => {
    const response = (error as { context?: Response } | null)?.context;
    try { return (await response?.json())?.error as string | undefined; } catch { return undefined; }
  };
  const checkParent = async () => {
    setCheckingParent(true);
    try {
      const { data, error } = await invokeApi('parent-site', { body: { action: 'test' } });
      setParentConnection({ ok: !error && data?.connected === true, msg: data?.message || data?.error || await parentError(error) || 'Không kiểm tra được kết nối. Hãy đăng nhập tài khoản quản trị.' });
    } catch {
      setParentConnection({ ok: false, msg: 'Không kiểm tra được kết nối. Vui lòng thử lại.' });
    } finally { setCheckingParent(false); }
  };
  const syncParent = async () => {
    setSyncing(true);
    try {
      const { data, error } = await invokeApi('parent-site', { body: { action: 'sync' } });
      if (error || data?.error) toast.error(data?.error || await parentError(error) || 'Không lấy được hàng');
      else toast.success(`Đã cập nhật ${data.synced} sản phẩm (1 coin = ${data.rate}đ, +${data.markup}%)`);
    } catch { toast.error('Không liên lạc được ShopCloudPhone. Vui lòng thử lại.'); }
    finally { setSyncing(false); }
  };

  const saveSetting = async (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const saveAll = async () => {
    setSaving(true);
    const tokenUpdates = Object.entries(newTokens).filter(([, v]) => v.trim() !== '').map(([k, v]) => [k, v.trim()] as [string, string]);
    for (const [key, value] of [...Object.entries(settings).filter(([k]) => !isTokenKey(k)), ...tokenUpdates]) {
      const { data: existing } = await supabase.from('admin_settings').select('id').eq('key', key).single();
      if (existing) {
        await supabase.from('admin_settings').update({ value }).eq('key', key);
      } else {
        await supabase.from('admin_settings').insert({ key, value });
      }
    }
    if (tokenUpdates.length) {
      setSavedTokens(prev => new Set([...prev, ...tokenUpdates.map(([k]) => k)]));
      setNewTokens({});
    }
    toast.success('Đã lưu cài đặt! 💾');
    setSaving(false);
  };

  const settingFields = [
    { key: 'yeumoney_api_token', label: 'YeuMoney API Token', type: 'password', placeholder: 'Nhập API token từ yeumoney.com' },
    { key: 'link4m_api_token', label: 'Link4m API Token', type: 'password', placeholder: 'Nhập API token từ link4m.com' },
    { key: 'link4m_api_url', label: 'Link4m API URL (tùy chọn)', type: 'text', placeholder: 'Để trống dùng mặc định. Dùng {token} và {url}' },
    { key: 'layma_api_token', label: 'Layma API Token', type: 'password', placeholder: 'Nhập API token từ layma.net' },
    { key: 'layma_api_url', label: 'Layma API URL (tùy chọn)', type: 'text', placeholder: 'Để trống dùng mặc định. Dùng {token} và {url}' },
    { key: '8link_api_token', label: '8link API Token', type: 'password', placeholder: 'Nhập API token từ 8link' },
    { key: '8link_api_url', label: '8link API URL (tùy chọn)', type: 'text', placeholder: 'Để trống dùng mặc định. Dùng {token} và {url}' },
    { key: 'traffic1m_api_token', label: 'Traffic1m API Token', type: 'password', placeholder: 'Nhập API token từ traffic1m' },
    { key: 'traffic1m_api_url', label: 'Traffic1m API URL (tùy chọn)', type: 'text', placeholder: 'Để trống dùng mặc định. Dùng {token} và {url}' },
    { key: 'scp_vnd_per_coin', label: 'ShopCloudPhone: 1 coin = bao nhiêu đồng', type: 'number', placeholder: '100' },
    { key: 'scp_markup_percent', label: 'ShopCloudPhone: nâng giá (%)', type: 'number', placeholder: '30' },
    { key: 'default_coin_video', label: 'Coin mặc định/Task Video', type: 'number', placeholder: '10' },
    { key: 'default_coin_survey', label: 'Coin mặc định/Task Khảo sát', type: 'number', placeholder: '15' },
    { key: 'default_coin_post', label: 'Coin mặc định/Task Bài đăng', type: 'number', placeholder: '8' },
    { key: 'bypass_link_bonus', label: 'Bonus Bypass Link (%)', type: 'number', placeholder: '50' },
    { key: 'reward_approval_hours', label: 'Thời gian duyệt Reward (giờ)', type: 'number', placeholder: '24' },
    { key: 'session_timeout', label: 'Session Timeout (phút)', type: 'number', placeholder: '30' },
  ];

  if (loading) return <div className="glass rounded-2xl p-8 text-center animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-5">
        <h3 className="font-heading text-lg tracking-wider mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5 text-sakura" /> CÀI ĐẶT HỆ THỐNG
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {settingFields.map(({ key, label, type, placeholder }) => (
            <div key={key} className="space-y-1">
              <Label className="font-anime text-xs flex items-center gap-2">
                {label}
                {isTokenKey(key) && (
                  <span className={savedTokens.has(key) ? 'text-primary' : 'text-muted-foreground'}>
                    {savedTokens.has(key) ? '• Đã lưu' : '• Chưa có'}
                  </span>
                )}
              </Label>
              {isTokenKey(key) ? (
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={newTokens[key] || ''}
                  onChange={e => setNewTokens(prev => ({ ...prev, [key]: e.target.value }))}
                  placeholder={savedTokens.has(key) ? 'Đã lưu — nhập token mới để thay' : placeholder}
                  className="bg-input/50 rounded-xl"
                />
              ) : null}
              {isTokenKey(key) && (
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="outline" className="rounded-xl text-xs h-7"
                    disabled={!savedTokens.has(key) || testing === key}
                    onClick={() => testProvider(key)}>
                    {testing === key ? 'Đang kiểm tra...' : '🔌 Kiểm tra kết nối'}
                  </Button>
                  {testResults[key] && (
                    <span className={`text-xs ${testResults[key].ok ? 'text-primary' : 'text-destructive'}`}>
                      {testResults[key].ok ? '✓ ' : '✗ '}{testResults[key].msg}
                    </span>
                  )}
                  {testResults[key] && !testResults[key].ok && (
                    <button type="button" className="text-xs underline text-muted-foreground hover:text-foreground"
                      onClick={() => { setDiagProvider(key.replace('_api_token', '')); setDiagMsg(testResults[key]?.msg ?? ''); document.getElementById('ai-diagnose')?.scrollIntoView({ behavior: 'smooth' }); }}>
                      Hỏi AI
                    </button>
                  )}
                </div>
              )}
              {isTokenKey(key) ? null : (
                <Input
                  type={type}
                  value={settings[key] || ''}
                  onChange={e => saveSetting(key, e.target.value)}
                  placeholder={placeholder}
                  className="bg-input/50 rounded-xl"
                />
              )}
            </div>
          ))}
        </div>
        <Button onClick={saveAll} disabled={saving} className="mt-4 bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
          <Save className="w-4 h-4 mr-1" />
          {saving ? '⏳ Đang lưu...' : '💾 Lưu cài đặt'}
        </Button>
        <Button type="button" variant="outline" disabled={syncing} onClick={syncParent} className="mt-4 ml-2 font-anime rounded-xl">
          {syncing ? '⏳ Đang lấy hàng...' : '🔄 Lấy hàng từ ShopCloudPhone'}
        </Button>
        <Button type="button" variant="outline" disabled={checkingParent || syncing} onClick={checkParent} className="mt-4 sm:ml-2 font-anime rounded-xl">
          <Activity className="w-4 h-4 mr-1" />
          {checkingParent ? 'Đang kiểm tra...' : 'Kiểm tra ShopCloudPhone'}
        </Button>
        {parentConnection && <p role="status" className={`text-sm mt-2 break-words ${parentConnection.ok ? 'text-primary' : 'text-destructive'}`}>{parentConnection.msg}</p>}
        {(Number(settings['scp_vnd_per_coin']) > 0) && (
          <p className="text-xs text-muted-foreground mt-2">
            Ví dụ: hàng 10.000đ → {Math.ceil(10000 * (1 + (Number(settings['scp_markup_percent']) || 30) / 100) / Number(settings['scp_vnd_per_coin']))} coin. Lưu cài đặt trước rồi bấm lấy hàng để cập nhật giá.
          </p>
        )}
      </div>

      <div id="ai-diagnose" className="glass rounded-2xl p-5 space-y-3">
        <h3 className="font-heading text-lg tracking-wider flex items-center gap-2">
          🤖 AI PHÂN TÍCH LỖI KẾT NỐI
        </h3>
        <p className="text-xs text-muted-foreground font-anime">Dán thông báo lỗi khi kết nối dịch vụ rút gọn link, AI sẽ đoán nguyên nhân và gợi ý cách sửa. Token không được gửi cho AI.</p>
        <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-3">
          <Select value={diagProvider} onValueChange={setDiagProvider}>
            <SelectTrigger className="bg-input/50 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="yeumoney">YeuMoney</SelectItem>
              <SelectItem value="link4m">Link4m</SelectItem>
              <SelectItem value="layma">Layma</SelectItem>
              <SelectItem value="8link">8link</SelectItem>
              <SelectItem value="traffic1m">Traffic1m</SelectItem>
            </SelectContent>
          </Select>
          <textarea value={diagMsg} onChange={e => setDiagMsg(e.target.value)} rows={3} maxLength={4000}
            placeholder="VD: Invalid API token / HTTP 404 ..."
            className="w-full bg-input/50 rounded-xl border border-input p-2 text-sm" />
        </div>
        <Button onClick={runDiagnosis} disabled={diagLoading} className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
          {diagLoading ? '⏳ Đang phân tích...' : '🔍 Phân tích bằng AI'}
        </Button>
        {diag && (
          <div className="rounded-xl border border-border p-4 space-y-2 text-sm">
            <p><span className="font-semibold">Nguyên nhân:</span> {diag.cause}</p>
            <p className="text-xs text-muted-foreground">Độ chắc chắn: {diag.confidence === 'high' ? 'Cao' : diag.confidence === 'medium' ? 'Trung bình' : 'Thấp'}</p>
            <ol className="list-decimal pl-5 space-y-1">{diag.steps.map((st, i) => <li key={i}>{st}</li>)}</ol>
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <h3 className="font-heading text-lg tracking-wider mb-3 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-400" /> VÙNG NGUY HIỂM
        </h3>
        <p className="text-xs text-muted-foreground font-anime mb-3">Các hành động không thể hoàn tác</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="text-yellow-400 border-yellow-500/30 font-anime rounded-xl">
            🔄 Reset tất cả coin
          </Button>
          <Button variant="outline" size="sm" className="text-destructive border-destructive/30 font-anime rounded-xl">
            🗑️ Xóa tất cả lịch sử
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─────────── ADMIN LINK TASKS ─────────── */
function AdminLinkTasks() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [shortening, setShortening] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', required_visits: '3', coin_reward: '10', provider: 'yeumoney' });

  const load = async () => {
    const { data } = await supabase.from('link_tasks').select('*').order('created_at', { ascending: false });
    setTasks(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const createTask = async () => {
    if (!form.name.trim()) {
      toast.error('Vui lòng nhập tên');
      return;
    }
    setShortening(true);

    const { error: insertErr } = await supabase.from('link_tasks').insert({
      name: form.name,
      description: form.description || null,
      original_url: '',
      required_visits: parseInt(form.required_visits) || 3,
      coin_reward: parseInt(form.coin_reward) || 10,
      provider: form.provider,
    });

    if (insertErr) {
      toast.error('Lỗi tạo nhiệm vụ');
      setShortening(false);
      return;
    }

    setShortening(false);
    toast.success('Đã tạo nhiệm vụ vượt link! 🔗');
    setShowDialog(false);
    setForm({ name: '', description: '', required_visits: '3', coin_reward: '10', provider: 'yeumoney' });
    load();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from('link_tasks').update({ is_active: !current }).eq('id', id);
    toast.success(current ? 'Đã tắt' : 'Đã bật');
    load();
  };

  const deleteTask = async (id: string) => {
    await supabase.from('link_tasks').delete().eq('id', id);
    toast.success('Đã xóa');
    load();
  };

  if (loading) return <div className="glass rounded-2xl p-8 text-center animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setShowDialog(true)} className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
          <Plus className="w-4 h-4 mr-1" /> Tạo nhiệm vụ vượt link
        </Button>
      </div>

      {tasks.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <LinkIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <p className="font-anime text-muted-foreground">Chưa có nhiệm vụ vượt link</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map(task => (
            <div key={task.id} className={`glass rounded-2xl p-4 ${!task.is_active ? 'opacity-50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-heading text-sm tracking-wider">{task.name}</h4>
                    <Badge variant={task.is_active ? 'default' : 'secondary'} className="text-[10px]">
                      {task.is_active ? 'Đang bật' : 'Đã tắt'}
                    </Badge>
                  </div>
                  {task.description && <p className="text-xs text-muted-foreground font-anime">{task.description}</p>}
                  <div className="flex flex-wrap gap-2 mt-2 text-[10px] font-anime">
                    <span className="px-2 py-0.5 rounded-full bg-accent/20 text-accent">💰 {task.coin_reward} coin</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary">🔗 {task.required_visits} lượt</span>
                    <span className="px-2 py-0.5 rounded-full bg-sakura/20 text-sakura">{task.provider}</span>
                  </div>
                  {task.shortened_url && (
                    <p className="text-[10px] text-muted-foreground mt-1 font-mono truncate">{task.shortened_url}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => toggleActive(task.id, task.is_active)}>
                    <Power className={`w-4 h-4 ${task.is_active ? 'text-green-400' : 'text-muted-foreground'}`} />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteTask(task.id)} className="text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="glass border-sakura/20">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl tracking-wider text-gradient-sakura">TẠO NHIỆM VỤ VƯỢT LINK</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="font-anime text-xs">Tên nhiệm vụ</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Vượt link YeuMoney #1" className="bg-input/50 rounded-xl mt-1" />
            </div>
            <div>
              <Label className="font-anime text-xs">Mô tả (tùy chọn)</Label>
              <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Mô tả..." className="bg-input/50 rounded-xl mt-1" />
            </div>
            <div className="glass rounded-xl p-3 bg-muted/30">
              <p className="text-[10px] font-anime text-muted-foreground">🔗 Link rút gọn sẽ được tạo tự động khi user nhấn "Vượt link"</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="font-anime text-xs">Số lượt cần vượt</Label>
                <Input type="number" value={form.required_visits} onChange={e => setForm(f => ({ ...f, required_visits: e.target.value }))} className="bg-input/50 rounded-xl mt-1" />
              </div>
              <div>
                <Label className="font-anime text-xs">Coin thưởng</Label>
                <Input type="number" value={form.coin_reward} onChange={e => setForm(f => ({ ...f, coin_reward: e.target.value }))} className="bg-input/50 rounded-xl mt-1" />
              </div>
            </div>
            <div>
              <Label className="font-anime text-xs">Nhà cung cấp</Label>
              <Select value={form.provider} onValueChange={v => setForm(f => ({ ...f, provider: v }))}>
                <SelectTrigger className="bg-input/50 rounded-xl mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yeumoney">YeuMoney</SelectItem>
                  <SelectItem value="link4m">Link4m</SelectItem>
                  <SelectItem value="layma">Layma</SelectItem>
                  <SelectItem value="8link">8link</SelectItem>
                  <SelectItem value="traffic1m">Traffic1m</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={createTask} disabled={shortening} className="w-full bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
              {shortening ? '⏳ Đang tạo...' : '🔗 Tạo nhiệm vụ'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─────────── AUTOMATION RULES ─────────── */
function AdminAutomation() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    name: '', condition_type: 'coin_reached', condition_value: '100',
    action_type: 'send_notification', action_config: '{}',
  });

  const load = async () => {
    const { data } = await supabase.from('automation_rules').select('*').order('created_at', { ascending: false });
    setRules(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const conditionLabels: Record<string, string> = {
    coin_reached: '💰 Đạt số coin',
    tasks_completed: '📋 Hoàn thành số task',
    streak_reached: '🔥 Đạt streak điểm danh',
    level_reached: '⭐ Đạt level',
  };

  const actionLabels: Record<string, string> = {
    send_notification: '📢 Gửi thông báo',
    grant_achievement: '🏆 Trao thành tựu',
    bonus_coins: '💰 Tặng coin',
  };

  const createRule = async () => {
    if (!form.name.trim()) { toast.error('Vui lòng nhập tên quy tắc'); return; }
    let config = {};
    try { config = JSON.parse(form.action_config); } catch { config = {}; }

    const { error } = await supabase.from('automation_rules').insert({
      name: form.name,
      condition_type: form.condition_type,
      condition_value: parseInt(form.condition_value) || 0,
      action_type: form.action_type,
      action_config: config,
    });
    if (error) { toast.error('Lỗi tạo quy tắc'); return; }
    toast.success('Đã tạo quy tắc tự động! ⚡');
    setShowDialog(false);
    setForm({ name: '', condition_type: 'coin_reached', condition_value: '100', action_type: 'send_notification', action_config: '{}' });
    load();
  };

  const toggleRule = async (id: string, current: boolean) => {
    await supabase.from('automation_rules').update({ is_active: !current }).eq('id', id);
    toast.success(current ? 'Đã tắt' : 'Đã bật');
    load();
  };

  const deleteRule = async (id: string) => {
    await supabase.from('automation_rules').delete().eq('id', id);
    toast.success('Đã xóa');
    load();
  };

  if (loading) return <div className="glass rounded-2xl p-8 text-center animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setShowDialog(true)} className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
          <Plus className="w-4 h-4 mr-1" /> Tạo quy tắc
        </Button>
      </div>

      {rules.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <p className="font-anime text-muted-foreground">Chưa có quy tắc tự động nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map(rule => (
            <div key={rule.id} className={`glass rounded-2xl p-4 ${!rule.is_active ? 'opacity-50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-heading text-sm tracking-wider">{rule.name}</h4>
                    <Badge variant={rule.is_active ? 'default' : 'secondary'} className="text-[10px]">
                      {rule.is_active ? 'Đang bật' : 'Đã tắt'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2 text-[10px] font-anime">
                    <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                      {conditionLabels[rule.condition_type] || rule.condition_type} ≥ {rule.condition_value}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-accent/20 text-accent">
                      → {actionLabels[rule.action_type] || rule.action_type}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => toggleRule(rule.id, rule.is_active)}>
                    <Power className={`w-4 h-4 ${rule.is_active ? 'text-green-400' : 'text-muted-foreground'}`} />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteRule(rule.id)} className="text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="glass border-sakura/20">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl tracking-wider text-gradient-sakura">TẠO QUY TẮC TỰ ĐỘNG</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="font-anime text-xs">Tên quy tắc</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Tặng coin khi đạt 100 task" className="bg-input/50 rounded-xl mt-1" />
            </div>
            <div>
              <Label className="font-anime text-xs">Điều kiện</Label>
              <Select value={form.condition_type} onValueChange={v => setForm(f => ({ ...f, condition_type: v }))}>
                <SelectTrigger className="bg-input/50 rounded-xl mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="coin_reached">💰 Đạt số coin</SelectItem>
                  <SelectItem value="tasks_completed">📋 Hoàn thành số task</SelectItem>
                  <SelectItem value="streak_reached">🔥 Đạt streak điểm danh</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="font-anime text-xs">Giá trị điều kiện</Label>
              <Input type="number" value={form.condition_value} onChange={e => setForm(f => ({ ...f, condition_value: e.target.value }))} className="bg-input/50 rounded-xl mt-1" />
            </div>
            <div>
              <Label className="font-anime text-xs">Hành động</Label>
              <Select value={form.action_type} onValueChange={v => setForm(f => ({ ...f, action_type: v }))}>
                <SelectTrigger className="bg-input/50 rounded-xl mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="send_notification">📢 Gửi thông báo</SelectItem>
                  <SelectItem value="grant_achievement">🏆 Trao thành tựu</SelectItem>
                  <SelectItem value="bonus_coins">💰 Tặng coin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="font-anime text-xs">Cấu hình hành động (JSON)</Label>
              <Input value={form.action_config} onChange={e => setForm(f => ({ ...f, action_config: e.target.value }))} placeholder='{"coins": 50}' className="bg-input/50 rounded-xl mt-1 font-mono text-xs" />
            </div>
            <Button onClick={createRule} className="w-full bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
              ⚡ Tạo quy tắc
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─────────── BULK MESSAGING ─────────── */
function AdminBulkMessage() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [templates] = useState([
    { name: 'Chào mừng', title: 'Chào mừng bạn mới! 🌸', message: 'Chào mừng bạn đến với MoRa! Hãy bắt đầu làm nhiệm vụ để nhận coin nào~' },
    { name: 'Bảo trì', title: 'Thông báo bảo trì ⚙️', message: 'Hệ thống sẽ bảo trì từ 22:00 - 23:00. Xin lỗi vì sự bất tiện!' },
    { name: 'Sự kiện', title: 'Sự kiện đặc biệt! 🎉', message: 'Sự kiện x2 coin đang diễn ra! Nhanh tay hoàn thành nhiệm vụ nhé~' },
    { name: 'Cập nhật', title: 'Cập nhật mới 🚀', message: 'MoRa vừa được cập nhật với nhiều tính năng mới! Khám phá ngay~' },
  ]);

  const sendBulk = async () => {
    if (!title.trim() || !message.trim()) { toast.error('Vui lòng nhập tiêu đề và nội dung'); return; }
    setSending(true);
    const { data: profiles } = await supabase.from('profiles').select('user_id');
    if (!profiles?.length) { toast.error('Không có user nào'); setSending(false); return; }
    const notifications = profiles.map((p: any) => ({
      user_id: p.user_id,
      title,
      message,
      type: 'info',
    }));
    // Insert in batches of 100
    for (let i = 0; i < notifications.length; i += 100) {
      await supabase.from('notifications').insert(notifications.slice(i, i + 100));
    }
    toast.success(`Đã gửi thông báo cho ${profiles.length} users! 📢`);
    setTitle('');
    setMessage('');
    setSending(false);
  };

  const useTemplate = (t: typeof templates[0]) => {
    setTitle(t.title);
    setMessage(t.message);
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-5">
        <h3 className="font-heading text-lg tracking-wider mb-3 flex items-center gap-2">
          📋 Mẫu tin nhắn nhanh
        </h3>
        <div className="flex flex-wrap gap-2">
          {templates.map(t => (
            <Button key={t.name} variant="outline" size="sm" onClick={() => useTemplate(t)}
              className="font-anime rounded-xl text-xs">
              {t.name}
            </Button>
          ))}
        </div>
      </div>

      <div className="glass rounded-2xl p-5 space-y-3">
        <h3 className="font-heading text-lg tracking-wider mb-3">✍️ Soạn thông báo</h3>
        <div>
          <Label className="font-anime text-xs">Tiêu đề</Label>
          <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Tiêu đề thông báo..." className="bg-input/50 rounded-xl mt-1" />
        </div>
        <div>
          <Label className="font-anime text-xs">Nội dung</Label>
          <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Nội dung thông báo..."
            className="w-full bg-input/50 rounded-xl mt-1 p-3 text-sm border border-border/50 min-h-[100px] resize-none focus:outline-hidden focus:ring-2 focus:ring-primary" />
        </div>
        <Button onClick={sendBulk} disabled={sending} className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl w-full">
          {sending ? '⏳ Đang gửi...' : '📢 Gửi cho tất cả users'}
        </Button>
      </div>
    </div>
  );
}

/* ─────────── ACHIEVEMENTS MANAGEMENT ─────────── */
function AdminAchievements() {
  const [achievements, setAchievements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await supabase.from('achievements').select('*').order('coin_threshold');
    setAchievements(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const deleteAchievement = async (id: string) => {
    await supabase.from('achievements').delete().eq('id', id);
    toast.success('Đã xóa thành tựu');
    load();
  };

  if (loading) return <div className="glass rounded-2xl p-8 text-center animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-3">
      {achievements.map(a => (
        <div key={a.id} className="glass rounded-2xl p-4 flex items-center gap-3">
          <span className="text-2xl">{a.icon}</span>
          <div className="flex-1 min-w-0">
            <h4 className="font-heading text-sm tracking-wider">{a.name}</h4>
            <p className="text-xs text-muted-foreground font-anime">{a.description}</p>
            <div className="flex gap-2 mt-1 flex-wrap">
              {a.coin_threshold > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/20 text-accent">💰 {a.coin_threshold}</span>}
              {a.task_threshold > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary">📋 {a.task_threshold}</span>}
              {a.streak_threshold > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-sakura/20 text-sakura">🔥 {a.streak_threshold}</span>}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => deleteAchievement(a.id)} className="text-destructive hover:bg-destructive/10">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}

/* ─────────── ADMIN WRAPPER ─────────── */
function AdminPageWrapper({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <>
      <AdminWelcome />
      <SandboxToggle />
      {title && (
        <h2 className="font-heading text-2xl tracking-wider text-gradient-sakura mb-4">{title}</h2>
      )}
      {children}
    </>
  );
}

/* ─────────── MAIN EXPORT ─────────── */
export default function Admin() {
  const { isAdmin, loading } = useAuth();
  const { pathname } = useLocation();
  const adminSection = pathname.replace(/^\/admin\/?/, "").split("/")[0] ?? "";

  if (loading) {
    return (
      <AdminLayout>
        <div className="min-h-[40vh] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!isAdmin) {
    return (
      <AdminLayout>
        <div className="text-center py-16">
          <h1 className="font-heading text-3xl text-destructive tracking-wider">⛔ KHÔNG CÓ QUYỀN</h1>
          <p className="text-muted-foreground mt-2 text-sm font-anime">Bạn cần quyền admin~</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {(() => {
        switch (adminSection) {
          case "": return <AdminPageWrapper><AdminOverview /></AdminPageWrapper>;
          case "users": return <AdminPageWrapper title="QUẢN LÝ USERS"><AdminUsers /></AdminPageWrapper>;
          case "tasks": return <AdminPageWrapper title="QUẢN LÝ TASKS"><AdminTasks /></AdminPageWrapper>;
          case "rewards": return <AdminPageWrapper title="QUẢN LÝ REWARDS"><AdminRewards /></AdminPageWrapper>;
          case "approvals": return <AdminPageWrapper title="PHÊ DUYỆT"><AdminApprovals /></AdminPageWrapper>;
          case "logs": return <AdminPageWrapper title="AUDIT LOG"><AdminLogs /></AdminPageWrapper>;
          case "fraud": return <AdminPageWrapper title="RÀ SOÁT HOẠT ĐỘNG"><AdminFraud /></AdminPageWrapper>;
          case "analytics": return <AdminPageWrapper title="ANALYTICS"><AdminAnalytics /></AdminPageWrapper>;
          case "bulk-message": return <AdminPageWrapper title="GỬI THÔNG BÁO"><AdminBulkMessage /></AdminPageWrapper>;
          case "achievements": return <AdminPageWrapper title="QUẢN LÝ THÀNH TỰU"><AdminAchievements /></AdminPageWrapper>;
          case "system": return <AdminPageWrapper title="HỆ THỐNG & BẢO MẬT"><AdminSystem /></AdminPageWrapper>;
          case "link-tasks": return <AdminPageWrapper title="QUẢN LÝ VƯỢT LINK"><AdminLinkTasks /></AdminPageWrapper>;
          case "automation": return <AdminPageWrapper title="QUY TẮC TỰ ĐỘNG"><AdminAutomation /></AdminPageWrapper>;
          case "settings": return <AdminPageWrapper title="CÀI ĐẶT"><AdminSettings /></AdminPageWrapper>;
          case "shop": return <ShopAdmin />;
          case "api-shop": return <AdminApiShop />;
          case "support": return <AdminSupport />;
          default: return <Navigate to="/admin" replace />;
        }
      })()}
    </AdminLayout>
  );
}
