import { ReactNode, useState } from 'react';
import { Link, useLocation } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import SakuraPetals from './SakuraPetals';
import {
  LayoutDashboard, ListTodo, Gift, History, Share2, LogOut, Coins, KeyRound,
  CalendarCheck, Trophy, User, Shield, Menu, X, Bell, Award, Lock, Link as LinkIcon,
  ShoppingBag, ShoppingCart, Settings, Smartphone, Cloud, Volume2, VolumeX, Wallet, LifeBuoy
} from 'lucide-react';
import mascot from '@/assets/mascot.png';

const userNavItems = [
  { to: '/dashboard', label: 'DASHBOARD', icon: LayoutDashboard },
  { to: '/checkin', label: 'ĐIỂM DANH', icon: CalendarCheck },
  { to: '/tasks', label: 'NHIỆM VỤ', icon: ListTodo },
  { to: '/topup', label: 'NẠP COIN', icon: Wallet },
  { to: '/support', label: 'HỖ TRỢ', icon: LifeBuoy },
  { to: '/shop', label: 'SHOP', icon: ShoppingBag },
  { to: '/shop/orders', label: 'ĐƠN HÀNG', icon: ShoppingCart },
  { to: '/ugphone', label: 'KÍCH HOẠT UGPHONE', icon: Smartphone },
  { to: '/xcloud', label: 'THUÊ XCLOUD PHONE', icon: Cloud },
  { to: '/rewards', label: 'PHẦN THƯỞNG', icon: Gift },
  { to: '/leaderboard', label: 'XẾP HẠNG', icon: Trophy },
  { to: '/achievements', label: 'THÀNH TỰU', icon: Award },
  { to: '/notifications', label: 'THÔNG BÁO', icon: Bell },
  { to: '/profile', label: 'CÁ NHÂN', icon: User },
  { to: '/history', label: 'LỊCH SỬ COIN', icon: History },
  { to: '/share', label: 'CHIA SẺ', icon: Share2 },
  { to: '/settings', label: 'CÀI ĐẶT', icon: Settings },
  { to: '/change-password', label: 'ĐỔI MẬT KHẨU', icon: KeyRound },
];

function getAnimeGreeting(isAdmin: boolean, username?: string) {
  if (isAdmin) return `Okaeri, ${username ?? 'Admin'}-sama~ ✨`;
  const greetings = ['Okaeri~', 'Yokoso~', 'Irasshaimase~', 'Konnichiwa~', 'Ohayo~'];
  return `${greetings[Math.floor(Math.random() * greetings.length)]} ${username ?? ''}`;
}

export default function UserLayout({ children }: { children: ReactNode }) {
  const { profile, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [greeting] = useState(() => getAnimeGreeting(isAdmin, profile?.username));

  const getLevelInfo = (coins: number) => {
    if (coins >= 1000) return { name: '🏆 HUYỀN THOẠI', color: 'text-gradient-gold' };
    if (coins >= 500) return { name: '💎 KIM CƯƠNG', color: 'text-gradient-aurora' };
    if (coins >= 200) return { name: '🥇 VÀNG', color: 'text-accent' };
    if (coins >= 100) return { name: '🥈 BẠC', color: 'text-foreground' };
    return { name: '🥉 ĐỒNG', color: 'text-muted-foreground' };
  };

  const level = getLevelInfo(profile?.coins ?? 0);
  const isActive = (to: string) => {
    if (to === '/dashboard') return location.pathname === '/dashboard';
    if (to === '/shop') return location.pathname === '/shop' || location.pathname.startsWith('/shop/product');
    if (to === '/shop/orders') return location.pathname === '/shop/orders';
    return location.pathname.startsWith(to);
  };

  const renderNav = (size: 'sm' | 'lg' = 'sm') => (
    <nav className={`space-y-0.5 ${size === 'lg' ? 'space-y-1' : ''}`}>
      {userNavItems.map(({ to, label, icon: Icon }) => {
        const active = isActive(to);
        const py = size === 'lg' ? 'py-3' : 'py-2.5';
        return (
          <Link
            key={to} to={to}
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-3 ${py} rounded-xl text-sm font-medium transition-all ${
              active
                ? 'glass-sakura glow-border-sakura text-sakura'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Icon className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
            <span className={`font-heading tracking-wider ${size === 'lg' ? 'text-lg' : 'text-sm'}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <SakuraPetals />

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 glass border-r border-border/50 flex-col z-50">
        <div className="p-5 border-b border-border/50">
          <div className="flex items-center gap-3">
            <img src={mascot} alt="mascot" className="w-10 h-10 animate-float" />
            <div>
              <h1 className="font-heading text-2xl text-gradient-sakura tracking-wider">MoRa</h1>
              <p className="text-muted-foreground text-xs font-anime">✨ Hệ thống nhận thưởng</p>
            </div>
          </div>
        </div>

        {isAdmin && (
          <div className="mx-3 mt-3">
            <Link
              to="/admin"
              className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-xs font-anime bg-gradient-to-r from-purple-500/20 to-sakura/20 text-purple-300 hover:from-purple-500/30 hover:to-sakura/30 transition-all border border-purple-500/20"
            >
              <Shield className="w-4 h-4" /> ⚡ Admin Panel
            </Link>
          </div>
        )}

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

        <div className="flex-1 p-3 mt-2 overflow-y-auto">
          {renderNav()}
        </div>

        <div className="p-3 border-t border-border/50">
          <div className="flex items-center gap-2 mb-2 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-sakura flex items-center justify-center text-xs font-bold text-primary-foreground">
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

      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-border/50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🌸</span>
          <h1 className="font-heading text-2xl text-gradient-sakura tracking-wider">MoRa</h1>
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg hover:bg-muted/50">
            {mobileMenuOpen ? <X className="w-5 h-5 text-sakura" /> : <Menu className="w-5 h-5 text-sakura" />}
          </button>
        </div>
      </header>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur-xl pt-16 overflow-y-auto" onClick={() => setMobileMenuOpen(false)}>
          <div className="p-6 space-y-2 pb-24" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <img src={mascot} alt="mascot" className="w-14 h-14 animate-float" />
              <div>
                <p className="font-anime text-sm text-sakura">{greeting}</p>
                <p className="font-heading text-xl text-gradient-mint">{profile?.username?.toUpperCase()}</p>
              </div>
            </div>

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

            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 w-full px-4 py-3 rounded-xl text-sm font-anime bg-gradient-to-r from-purple-500/20 to-sakura/20 text-purple-300 border border-purple-500/20 mb-2"
              >
                <Shield className="w-5 h-5" /> ⚡ Admin Panel
              </Link>
            )}

            {renderNav('lg')}

            <div className="pt-4 border-t border-border/50 mt-4">
              <button onClick={signOut} className="flex items-center gap-2 w-full px-4 py-2.5 rounded-2xl text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                <LogOut className="w-4 h-4" />
                <span className="font-anime">Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="lg:ml-64 p-4 pt-20 pb-24 lg:p-8 lg:pt-8 lg:pb-8 relative z-10">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-border/50">
        <div className="grid grid-cols-5 py-2 px-1">
          {[
            { to: '/dashboard', label: 'Trang chủ', icon: LayoutDashboard },
            { to: '/tasks', label: 'Nhiệm vụ', icon: ListTodo },
            { to: '/shop', label: 'Shop', icon: ShoppingBag },
            { to: '/leaderboard', label: 'Xếp hạng', icon: Trophy },
            { to: '/profile', label: 'Cá nhân', icon: User },
          ].map(({ to, label, icon: Icon }) => {
            const active = isActive(to);
            return (
              <Link key={to} to={to} className={`flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl transition-all ${
                active ? 'text-sakura' : 'text-muted-foreground'
              }`}>
                <div className={`p-1.5 rounded-xl transition-all ${active ? 'glass-sakura glow-border-sakura' : ''}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[9px] font-anime">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
