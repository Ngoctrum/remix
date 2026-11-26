import { ReactNode, useState } from 'react';
import AppSidebar from './AppSidebar';
import MobileBottomNav from './MobileBottomNav';
import SakuraPetals from './SakuraPetals';
import { Menu, X } from 'lucide-react';

export default function AppLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <SakuraPetals />
      
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <AppSidebar />
      </div>

      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-border/50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🌸</span>
          <h1 className="font-heading text-2xl text-gradient-sakura tracking-wider">MoRa</h1>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg hover:bg-muted/50">
          {mobileMenuOpen ? <X className="w-5 h-5 text-sakura" /> : <Menu className="w-5 h-5 text-sakura" />}
        </button>
      </header>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur-xl pt-16" onClick={() => setMobileMenuOpen(false)}>
          <AppSidebar mobile onNavigate={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main content */}
      <main className="lg:ml-64 p-4 pt-20 pb-24 lg:p-8 lg:pt-8 lg:pb-8 relative z-10">
        {children}
      </main>

      <MobileBottomNav />
    </div>
  );
}
