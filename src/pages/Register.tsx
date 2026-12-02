import { useState } from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Coins, UserPlus, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';

export default function Register() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      toast.error('Vui lòng chấp nhận điều khoản sử dụng');
      return;
    }
    if (password.length < 8) {
      toast.error('Mật khẩu tối thiểu 8 ký tự');
      return;
    }
    if (username.length < 3) {
      toast.error('Username tối thiểu 3 ký tự');
      return;
    }
    setLoading(true);
    const { error } = await signUp(email, password, username);
    setLoading(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Đăng ký thành công! Vui lòng kiểm tra email để xác nhận.');
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-mint flex items-center justify-center mx-auto mb-4 animate-pulse-glow">
            <Coins className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="font-heading text-5xl text-gradient-mint tracking-wider">ĐĂNG KÝ</h1>
          <p className="text-muted-foreground mt-2">Tạo tài khoản mới</p>
        </div>

        <form onSubmit={handleSubmit} className="glass rounded-xl p-8 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required className="bg-input/50" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="username">Tên người dùng</Label>
            <Input id="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="Tên người dùng" required className="bg-input/50" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu (tối thiểu 8 ký tự)</Label>
            <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={8} className="bg-input/50" />
          </div>
          <div className="flex items-start gap-2">
            <Checkbox id="terms" checked={acceptedTerms} onCheckedChange={(v) => setAcceptedTerms(v === true)} className="mt-0.5" />
            <label htmlFor="terms" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
              Tôi đồng ý với{' '}
              <Link to="/terms" className="text-primary hover:underline" target="_blank">Điều khoản sử dụng</Link>
              {' '}và{' '}
              <Link to="/privacy" className="text-primary hover:underline" target="_blank">Chính sách bảo mật</Link>
            </label>
          </div>
          <Button type="submit" disabled={loading || !acceptedTerms} className="w-full bg-gradient-mint text-primary-foreground font-heading text-lg tracking-wider hover:opacity-90 transition-opacity">
            <UserPlus className="w-4 h-4 mr-2" />
            {loading ? 'ĐANG TẠO...' : 'TẠO TÀI KHOẢN'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Đã có tài khoản?{' '}
            <Link to="/login" className="text-primary hover:underline">Đăng nhập</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
