import { useState } from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn } from 'lucide-react';
import { toast } from 'sonner';
import mascot from '@/assets/mascot.png';
import SakuraPetals from '@/components/SakuraPetals';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) { toast.error(error); } else { navigate('/dashboard'); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <SakuraPetals />
      <div className="absolute top-0 left-0 w-80 h-80 bg-sakura/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple/5 rounded-full blur-3xl" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <img src={mascot} alt="Coin-chan" className="w-24 h-24 mx-auto animate-float" width={512} height={512} />
          <h1 className="font-heading text-4xl sm:text-5xl text-gradient-sakura tracking-wider mt-2">MoRa</h1>
          <p className="text-muted-foreground mt-1 text-sm font-anime">✨ Đăng nhập để tiếp tục nè~</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-sakura rounded-2xl p-6 sm:p-8 space-y-5 glow-border-sakura">
          <div className="space-y-2">
            <Label htmlFor="email" className="font-anime">Email</Label>
            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required className="bg-input/50 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="font-anime">Mật khẩu</Label>
            <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required className="bg-input/50 rounded-xl" />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-gradient-sakura text-primary-foreground font-heading text-lg tracking-wider hover:opacity-90 rounded-xl">
            <LogIn className="w-4 h-4 mr-2" />
            {loading ? 'ĐANG ĐĂNG NHẬP...' : 'ĐĂNG NHẬP'}
          </Button>
          <p className="text-center text-sm text-muted-foreground font-anime">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="text-sakura hover:underline">Đăng ký ngay ♡</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
