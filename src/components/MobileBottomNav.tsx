import { Link, useLocation } from '@/lib/router-compat';
import { LayoutDashboard, ListTodo, Gift, Trophy, User, Shield, Users, BarChart3, Eye, Server, ShoppingBag } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const userItems = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/shop', label: 'Shop', icon: ShoppingBag },
  { to: '/leaderboard', label: 'Rank', icon: Trophy },
  { to: '/profile', label: 'Profile', icon: User },
];

const adminItems = [
  { to: '/admin', label: 'Overview', icon: BarChart3 },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/admin/rewards', label: 'Rewards', icon: Gift },
  { to: '/admin/logs', label: 'Logs', icon: Eye },
];

export default function MobileBottomNav() {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const isOnAdminPage = location.pathname.startsWith('/admin');
  const items = isAdmin && isOnAdminPage ? adminItems : userItems;

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-border/50">
      <div className="grid py-2 px-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map(({ to, label, icon: Icon }) => {
          const active = to === '/admin'
            ? location.pathname === '/admin'
            : location.pathname.startsWith(to);
          return (
            <Link key={to} to={to} className={`flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl transition-all min-w-0 ${
              active ? (isOnAdminPage ? 'text-purple-400' : 'text-sakura') : 'text-muted-foreground'
            }`}>
              <div className={`p-1.5 rounded-xl transition-all ${active ? (isOnAdminPage ? 'bg-purple-500/15 glow-border-sakura' : 'glass-sakura glow-border-sakura') : ''}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[9px] font-anime truncate max-w-full">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
