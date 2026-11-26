import { useState } from 'react';
import UserLayout from '@/components/UserLayout';
import { Settings, Volume2, VolumeX, Bell, BellOff, Moon, Sun } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export default function UserSettings() {
  const [notifSound, setNotifSound] = useState(
    localStorage.getItem('mora_notif_sound') !== 'false'
  );

  const toggleNotifSound = (val: boolean) => {
    setNotifSound(val);
    localStorage.setItem('mora_notif_sound', val ? 'true' : 'false');
  };

  return (
    <UserLayout>
      <div className="space-y-6 max-w-lg mx-auto">
        <div className="text-center space-y-2">
          <h1 className="font-heading text-3xl text-gradient-sakura">CÀI ĐẶT</h1>
          <p className="text-muted-foreground text-sm font-anime">Tùy chỉnh trải nghiệm của bạn</p>
        </div>

        <div className="space-y-4">
          {/* Sound */}
          <div className="p-4 rounded-2xl glass border border-border/50 space-y-4">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-sakura" />
              <h2 className="font-heading text-sm">ÂM THANH</h2>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {notifSound ? <Bell className="w-4 h-4 text-primary" /> : <BellOff className="w-4 h-4 text-muted-foreground" />}
                <Label htmlFor="notif" className="font-anime text-sm cursor-pointer">Âm thanh thông báo</Label>
              </div>
              <Switch id="notif" checked={notifSound} onCheckedChange={toggleNotifSound} />
            </div>
          </div>

          {/* Info */}
          <div className="p-4 rounded-2xl glass border border-border/50 space-y-3">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-sakura" />
              <h2 className="font-heading text-sm">THÔNG TIN</h2>
            </div>
            <div className="text-xs text-muted-foreground font-anime space-y-1">
              <p>🌸 MoRa - Hệ thống nhận thưởng</p>
              <p>Phiên bản: 2.0</p>
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  );
}
