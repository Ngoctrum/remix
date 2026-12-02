import { ReactNode, useState } from 'react';
import { Link, useLocation } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import SakuraPetals from './SakuraPetals';
import {
  BarChart3, Users, ListTodo, Gift, Eye, Server, Shield, LogOut,
  Menu, X, Coins, Bell, CheckSquare, Settings, Zap, MessageSquare, Award, Link as LinkIcon, Bot, ShoppingBag, ShieldAlert, KeyRound, LifeBuoy
} from 'lucide-react';
import mascot from '@/assets/mascot.png';

const adminNavItems = [
  { to: '/admin', label: 'TỔNG QUAN', icon: BarChart3, exact: true },
  { to: '/admin/users', label: 'USERS', icon: Users },
  { to: '/admin/tasks', label: 'TASKS', icon: ListTodo },
  { to: '/admin/rewards', label: 'REWARDS', icon: Gift },
  { to: '/admin/approvals', label: 'PHÊ DUYỆT', icon: CheckSquare },
  { to: '/admin/logs', label: 'AUDIT LOG', icon: Eye },
  { to: '/admin/fraud', label: 'RÀ SOÁT AI', icon: ShieldAlert },
  { to: '/admin/analytics', label: 'ANALYTICS', icon: BarChart3 },
  { to: '/admin/bulk-message', label: 'GỬI THÔNG BÁO', icon: MessageSquare },
  { to: '/admin/achievements', label: 'THÀNH TỰU', icon: Award },
  { to: '/admin/system', label: 'HỆ THỐNG', icon: Server },
  { to: '/admin/link-tasks', label: 'VƯỢT LINK', icon: LinkIcon },
  { to: '/admin/automation', label: 'TỰ ĐỘNG', icon: Bot },
  { to: '/admin/shop', label: 'SHOP', icon: ShoppingBag },
  { to: '/admin/api-shop', label: 'API SHOP', icon: KeyRound },
  { to: '/admin/support', label: 'HỖ TRỢ', icon: LifeBuoy },
  { to: '/admin/settings', label: 'CÀI ĐẶT', icon: Settings },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Ohayou' : hour < 18 ? 'Konnichiwa' : 'Konbanwa';

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const renderNav = (size: 'sm' | 'lg' = 'sm') => (
    <nav className={`space-y-0.5 ${size === 'lg' ? 'space-y-1' : ''}`}>
      {adminNavItems.map(({ to, label, icon: Icon, exact }) => {
        const active = isActive(to, exact);
        const py = size === 'lg' ? 'py-3' : 'py-2';
        return (
          <Link
            key={to} to={to}
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-3 ${py} rounded-xl text-sm font-medium transition-all ${
              active
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="font-heading tracking-wider">{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <SakuraPetals />

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 glass border-r border-purple-500/20 flex-col z-50">
        {/* Admin branding */}
        <div className="p-5 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/10 to-sakura/10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img src={mascot} alt="mascot" className="w-10 h-10 animate-float" />
              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-gradient-to-r from-purple-500 to-sakura flex items-center justify-center">
                <Shield className="w-2.5 h-2.5 text-white" />
              </div>
            </div>
            <div>
              <h1 className="font-heading text-xl text-gradient-sakura tracking-wider">MoRa ADMIN</h1>
              <p className="text-[10px] text-purple-400 font-anime">⚡ Bảng điều khiển</p>
            </div>
          </div>
        </div>

        {/* Switch to user mode */}
        <div className="mx-3 mt-3">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-xs font-anime bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
          >
            👤 Chuyển sang User Mode
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex-1 p-3 mt-2 overflow-y-auto">
          {renderNav()}
        </div>

        {/* Admin info + logout */}
        <div className="p-3 border-t border-purple-500/20">
          <div className="flex items-center gap-2 mb-2 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-sakura flex items-center justify-center text-xs font-bold text-white">
              {profile?.username?.charAt(0).toUpperCase() ?? '?'}
            </div>
            <div className="truncate">
              <p className="text-xs font-medium truncate">{profile?.username}</p>
              <p className="text-[10px] text-purple-400 font-anime">System Admin</p>
            </div>
          </div>
          <button onClick={signOut} className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
            <LogOut className="w-3.5 h-3.5" />
            <span className="font-anime">Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Mobile header - admin styled */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-purple-500/30 px-4 py-3 flex items-center justify-between bg-gradient-to-r from-purple-500/5 to-sakura/5">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-purple-400" />
          <h1 className="font-heading text-xl text-gradient-sakura tracking-wider">ADMIN</h1>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg hover:bg-purple-500/10">
          {mobileMenuOpen ? <X className="w-5 h-5 text-purple-400" /> : <Menu className="w-5 h-5 text-purple-400" />}
        </button>
      </header>

      {/* Mobile overlay menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur-xl pt-16 overflow-y-auto" onClick={() => setMobileMenuOpen(false)}>
          <div className="p-6 space-y-4 pb-24" onClick={e => e.stopPropagation()}>
            {/* Admin greeting */}
            <div className="flex items-center gap-3 mb-2">
              <div className="relative">
                <img src={mascot} alt="mascot" className="w-14 h-14 animate-float" />
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-r from-purple-500 to-sakura flex items-center justify-center">
                  <Shield className="w-3 h-3 text-white" />
                </div>
              </div>
              <div>
                <p className="font-anime text-sm text-purple-400">{greeting}~ Admin-sama! 🌸</p>
                <p className="font-heading text-xl text-gradient-sakura">{profile?.username?.toUpperCase()}</p>
                <p className="text-[9px] font-anime text-purple-400">System Administrator</p>
              </div>
            </div>

            {/* Switch to user */}
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-center py-2 rounded-xl text-xs font-anime bg-muted/50 text-muted-foreground hover:text-foreground"
            >
              👤 Chuyển sang User Mode
            </Link>

            {renderNav('lg')}

            <div className="pt-4 border-t border-purple-500/20">
              <button onClick={signOut} className="flex items-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                <LogOut className="w-4 h-4" />
                <span className="font-anime">Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom nav - admin */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-purple-500/30">
        <div className="grid grid-cols-5 py-2 px-1">
          {[
            { to: '/admin', label: 'Tổng quan', icon: BarChart3, exact: true },
            { to: '/admin/users', label: 'Users', icon: Users },
            { to: '/admin/approvals', label: 'Duyệt', icon: CheckSquare },
            { to: '/admin/tasks', label: 'Tasks', icon: ListTodo },
            { to: '/admin/logs', label: 'Nhật ký', icon: Eye },
          ].map(({ to, label, icon: Icon, exact }) => {
            const active = isActive(to, exact);
            return (
              <Link key={to} to={to} className={`flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl transition-all ${
                active ? 'text-purple-400' : 'text-muted-foreground'
              }`}>
                <div className={`p-1.5 rounded-xl transition-all ${active ? 'bg-purple-500/15 border border-purple-500/30' : ''}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[9px] font-anime">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Main content */}
      <main className="lg:ml-64 p-4 pt-20 pb-24 lg:p-8 lg:pt-8 lg:pb-8 relative z-10">
        {children}
      </main>
    </div>
  );
}
