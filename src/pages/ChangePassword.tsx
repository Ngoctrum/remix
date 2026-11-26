import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';

export default function ChangePassword() {
  const { changePassword } = useAuth();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) { toast.error('Mật khẩu mới tối thiểu 8 ký tự'); return; }
    setLoading(true);
    const { error } = await changePassword(oldPw, newPw);
    setLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Đổi mật khẩu thành công! ✨');
    setOldPw(''); setNewPw('');
  };

  return (
    <UserLayout>
      <div className="max-w-md mx-auto">
        <h1 className="font-heading text-3xl sm:text-4xl text-gradient-sakura tracking-wider mb-6">ĐỔI MẬT KHẨU</h1>
        <form onSubmit={handleSubmit} className="glass-sakura rounded-2xl p-6 sm:p-8 space-y-5 glow-border-sakura">
          <div className="space-y-2">
            <Label className="font-anime">Mật khẩu cũ</Label>
            <Input type="password" value={oldPw} onChange={e => setOldPw(e.target.value)} required className="bg-input/50 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label className="font-anime">Mật khẩu mới (tối thiểu 8 ký tự)</Label>
            <Input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} required minLength={8} className="bg-input/50 rounded-xl" />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-gradient-sakura text-primary-foreground font-anime tracking-wider hover:opacity-90 rounded-xl">
            <KeyRound className="w-4 h-4 mr-2" />
            {loading ? 'Đang xử lý...' : '🌸 Đổi mật khẩu'}
          </Button>
        </form>
      </div>
    </UserLayout>
  );
}
