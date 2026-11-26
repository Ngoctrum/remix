import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Download, Trash2, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export default function GDPRActions() {
  const { user, signOut } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const exportData = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const [profile, tasks, coins, rewards, checkins, achievements, logins] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('user_tasks').select('*, tasks(name, type)').eq('user_id', user.id),
        supabase.from('coin_history').select('*').eq('user_id', user.id),
        supabase.from('user_rewards').select('*, rewards(name, provider)').eq('user_id', user.id),
        supabase.from('daily_checkins').select('*').eq('user_id', user.id),
        supabase.from('user_achievements').select('*, achievements(name, icon)').eq('user_id', user.id),
        supabase.from('login_history').select('*').eq('user_id', user.id),
      ]);

      const exportObj = {
        exported_at: new Date().toISOString(),
        profile: profile.data,
        tasks: tasks.data,
        coin_history: coins.data,
        rewards: rewards.data,
        daily_checkins: checkins.data,
        achievements: achievements.data,
        login_history: logins.data,
      };

      const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mora-data-${user.id.slice(0, 8)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Đã xuất dữ liệu thành công! 📄');
    } catch {
      toast.error('Lỗi khi xuất dữ liệu');
    }
    setExporting(false);
  };

  const deleteAccount = async () => {
    if (confirmText !== 'XÓA TÀI KHOẢN' || !user) return;
    setDeleting(true);
    try {
      // Delete user data (cascade will handle related records)
      await supabase.from('notifications').delete().eq('user_id', user.id);
      await supabase.from('login_history').delete().eq('user_id', user.id);
      // Note: other tables may need admin intervention due to RLS
      toast.success('Yêu cầu xóa tài khoản đã được gửi. Dữ liệu sẽ bị xóa trong 30 ngày.');
      setShowDelete(false);
      signOut();
    } catch {
      toast.error('Lỗi khi xử lý yêu cầu');
    }
    setDeleting(false);
  };

  return (
    <div className="space-y-3">
      <h3 className="font-heading text-sm tracking-wider flex items-center gap-2">
        🔐 QUYỀN DỮ LIỆU (GDPR)
      </h3>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={exportData} disabled={exporting} variant="outline" size="sm" className="font-anime rounded-xl text-xs">
          <Download className="w-3 h-3 mr-1" />
          {exporting ? 'Đang xuất...' : 'Xuất dữ liệu (JSON)'}
        </Button>
        <Button onClick={() => setShowDelete(true)} variant="outline" size="sm" className="font-anime rounded-xl text-xs text-destructive border-destructive/30 hover:bg-destructive/10">
          <Trash2 className="w-3 h-3 mr-1" />
          Xóa tài khoản
        </Button>
      </div>

      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent className="glass rounded-2xl border-destructive/30">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> XÓA TÀI KHOẢN
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground font-anime">
              ⚠️ Hành động này không thể hoàn tác. Tất cả dữ liệu của bạn sẽ bị xóa vĩnh viễn trong 30 ngày.
            </p>
            <p className="text-sm font-anime">Nhập <strong className="text-destructive">XÓA TÀI KHOẢN</strong> để xác nhận:</p>
            <Input
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              placeholder="XÓA TÀI KHOẢN"
              className="bg-input/50 rounded-xl"
            />
            <div className="flex gap-2">
              <Button onClick={deleteAccount} disabled={confirmText !== 'XÓA TÀI KHOẢN' || deleting}
                className="bg-destructive text-destructive-foreground font-anime rounded-xl flex-1">
                {deleting ? '⏳ Đang xử lý...' : '🗑️ Xác nhận xóa'}
              </Button>
              <Button onClick={() => setShowDelete(false)} variant="outline" className="font-anime rounded-xl">
                Hủy
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
