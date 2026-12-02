import { Link, useLocation } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard, ListTodo, Gift, History, Share2, LogOut, Coins, KeyRound,
  CalendarCheck, Trophy, User, Shield, Users, BarChart3, Eye, Settings,
  Zap, Server, Bell, Database, ShoppingBag
} from 'lucide-react';
import mascot from '@/assets/mascot.png';

/* ── User nav items ── */
const userNavItems = [
  { to: '/dashboard', label: 'DASHBOARD', icon: LayoutDashboard },
  { to: '/checkin', label: 'ĐIỂM DANH', icon: CalendarCheck },
  { to: '/tasks', label: 'NHIỆM VỤ', icon: ListTodo },
  { to: '/rewards', label: 'PHẦN THƯỞNG', icon: Gift },
  { to: '/shop', label: 'SHOP', icon: ShoppingBag },
  { to: '/leaderboard', label: 'XẾP HẠNG', icon: Trophy },
  { to: '/profile', label: 'CÁ NHÂN', icon: User },
  { to: '/history', label: 'LỊCH SỬ', icon: History },
  { to: '/share', label: 'CHIA SẺ', icon: Share2 },
  { to: '/change-password', label: 'ĐỔI MẬT KHẨU', icon: KeyRound },
];

/* ── Admin nav items ── */
const adminNavItems = [
  { to: '/admin', label: 'OVERVIEW', icon: BarChart3 },
  { to: '/admin/users', label: 'QUẢN LÝ USER', icon: Users },
  { to: '/admin/tasks', label: 'QUẢN LÝ TASK', icon: ListTodo },
  { to: '/admin/rewards', label: 'QUẢN LÝ REWARD', icon: Gift },
  { to: '/admin/logs', label: 'LỊCH SỬ HỆ THỐNG', icon: Eye },
  { to: '/admin/system', label: 'HỆ THỐNG', icon: Server },
];

/* ── Quick switch items for admin (switch to user view) ── */
const adminQuickLinks = [
  { to: '/dashboard', label: 'User Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'User Tasks', icon: ListTodo },
];

interface Props {
  mobile?: boolean;
  onNavigate?: () => void;
}

export default function AppSidebar({ mobile, onNavigate }: Props) {
  const { profile, isAdmin, signOut } = useAuth();
  const location = useLocation();

  const getLevelInfo = (coins: number) => {
    if (coins >= 1000) return { name: '🏆 HUYỀN THOẠI', color: 'text-gradient-gold' };
    if (coins >= 500) return { name: '💎 KIM CƯƠNG', color: 'text-gradient-aurora' };
    if (coins >= 200) return { name: '🥇 VÀNG', color: 'text-accent' };
    if (coins >= 100) return { name: '🥈 BẠC', color: 'text-foreground' };
    return { name: '🥉 ĐỒNG', color: 'text-muted-foreground' };
  };

  const level = getLevelInfo(profile?.coins ?? 0);
  const isOnAdminPage = location.pathname.startsWith('/admin');
  const navItems = isAdmin && isOnAdminPage ? adminNavItems : userNavItems;

  const isActive = (to: string) => {
    if (to === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(to);
  };

  /* ── Render nav link ── */
  const renderLink = (
    { to, label, icon: Icon }: { to: string; label: string; icon: any },
    size: 'sm' | 'lg' = 'sm'
  ) => {
    const active = isActive(to);
    const py = size === 'lg' ? 'py-3.5' : 'py-2.5';
    const px = size === 'lg' ? 'px-4' : 'px-3';
    const textSize = size === 'lg' ? 'text-lg' : 'text-sm';
    const iconSize = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
    const rounded = size === 'lg' ? 'rounded-2xl' : 'rounded-xl';

    return (
      <Link
        key={to}
        to={to}
        onClick={onNavigate}
        className={`flex items-center gap-3 ${px} ${py} ${rounded} text-sm font-medium transition-all duration-200 ${
          active
            ? 'glass-sakura glow-border-sakura text-sakura'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
        }`}
      >
        <Icon className={iconSize} />
        <span className={`font-heading tracking-wider ${textSize}`}>{label}</span>
      </Link>
    );
  };

  /* ── MOBILE SIDEBAR ── */
  if (mobile) {
    return (
      <div className="p-6 space-y-2" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative">
            <img src={mascot} alt="mascot" className="w-14 h-14 animate-float" />
            {isAdmin && (
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-r from-purple-500 to-sakura flex items-center justify-center">
                <Shield className="w-3 h-3 text-white" />
              </div>
            )}
          </div>
          <div>
            <p className="font-anime text-sm text-sakura">
              {isAdmin && isOnAdminPage ? 'Okaeri, Admin-sama~' : isAdmin ? 'Okaeri~' : 'Yokoso~'}
            </p>
            <p className={`font-heading text-xl ${isAdmin ? 'text-gradient-sakura' : 'text-gradient-mint'}`}>
              {profile?.username?.toUpperCase()}
            </p>
            {isAdmin && <p className="text-[9px] font-anime text-purple-400">System Administrator</p>}
          </div>
        </div>

        {/* Coin balance */}
        <div className="p-4 rounded-2xl glow-border-sakura glass-sakura mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center animate-pulse-glow">
              <Coins className="w-6 h-6 text-accent-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-anime">Số dư</p>
              <p className="text-3xl font-heading text-gradient-gold">{profile?.coins ?? 0}</p>
              <p className={`text-xs font-anime ${level.color}`}>{level.name}</p>
            </div>
          </div>
        </div>

        {/* Mode switch for admin */}
        {isAdmin && (
          <div className="flex gap-2 mb-3">
            <Link
              to="/dashboard"
              onClick={onNavigate}
              className={`flex-1 text-center py-2 rounded-xl text-xs font-anime transition-all ${
                !isOnAdminPage
                  ? 'bg-gradient-sakura text-white'
                  : 'bg-muted/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              👤 User Mode
            </Link>
            <Link
              to="/admin"
              onClick={onNavigate}
              className={`flex-1 text-center py-2 rounded-xl text-xs font-anime transition-all ${
                isOnAdminPage
                  ? 'bg-gradient-to-r from-purple-500 to-sakura text-white'
                  : 'bg-muted/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              ⚡ Admin Mode
            </Link>
          </div>
        )}

        {/* Nav items */}
        {navItems.map(item => renderLink(item, 'lg'))}

        {/* Logout */}
        <div className="pt-4 border-t border-border/50 mt-4">
          <button onClick={signOut} className="flex items-center gap-2 w-full px-4 py-2.5 rounded-2xl text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
            <LogOut className="w-4 h-4" />
            <span className="font-anime">Đăng xuất</span>
          </button>
        </div>
      </div>
    );
  }

  /* ── DESKTOP SIDEBAR ── */
  return (
    <aside className="fixed left-0 top-0 h-full w-64 glass border-r border-border/50 flex flex-col z-50">
      {/* Brand header */}
      <div className={`p-5 border-b border-border/50 flex items-center gap-3 ${isAdmin && isOnAdminPage ? 'bg-gradient-to-r from-purple-500/10 to-sakura/10' : ''}`}>
        <div className="relative">
          <img src={mascot} alt="mascot" className="w-10 h-10 animate-float" />
          {isAdmin && isOnAdminPage && (
            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-gradient-to-r from-purple-500 to-sakura flex items-center justify-center">
              <Shield className="w-2.5 h-2.5 text-white" />
            </div>
          )}
        </div>
        <div>
          <h1 className="font-heading text-2xl text-gradient-sakura tracking-wider">MoRa</h1>
          <p className="text-muted-foreground text-xs font-anime">
            {isAdmin && isOnAdminPage ? '⚡ Admin Control Panel' : '✨ Hệ thống nhận thưởng'}
          </p>
        </div>
      </div>

      {/* Mode switch for admin */}
      {isAdmin && (
        <div className="flex gap-1 mx-3 mt-3 p-1 bg-muted/30 rounded-xl">
          <Link
            to="/dashboard"
            className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-anime transition-all ${
              !isOnAdminPage
                ? 'bg-gradient-sakura text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            👤 User
          </Link>
          <Link
            to="/admin"
            className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-anime transition-all ${
              isOnAdminPage
                ? 'bg-gradient-to-r from-purple-500 to-sakura text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            ⚡ Admin
          </Link>
        </div>
      )}

      {/* Coin balance */}
      <div className="p-3 mx-3 mt-3 rounded-2xl glow-border-sakura glass-sakura">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-gold flex items-center justify-center animate-pulse-glow">
            <Coins className="w-5 h-5 text-accent-foreground" />
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-anime">Số dư</p>
            <p className="text-2xl font-heading text-gradient-gold">{profile?.coins ?? 0}</p>
            <p className={`text-[10px] font-anime ${level.color}`}>{level.name}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 mt-2 overflow-y-auto">
        {navItems.map(item => renderLink(item))}
      </nav>

      {/* User info + logout */}
      <div className="p-3 border-t border-border/50">
        <div className="flex items-center gap-2 mb-2 px-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-primary-foreground ${
            isAdmin ? 'bg-gradient-to-r from-purple-500 to-sakura' : 'bg-gradient-sakura'
          }`}>
            {profile?.username?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <div className="truncate">
            <p className="text-xs font-medium truncate">{profile?.username}</p>
            <p className="text-[10px] text-muted-foreground truncate">{profile?.email}</p>
          </div>
        </div>
        <button onClick={signOut} className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
          <LogOut className="w-3.5 h-3.5" />
          <span className="font-anime">Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
