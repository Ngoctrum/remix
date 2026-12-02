import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Coins, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BypassCoin() {
  const [params] = useSearchParams();
  const code = params.get('code');
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!code) { setStatus('error'); setMessage('Link không hợp lệ'); return; }
    if (!user) { setStatus('error'); setMessage('Vui lòng đăng nhập trước'); return; }

    supabase.rpc('complete_bypass_link', { _user_id: user.id, _code: code }).then(({ data, error }) => {
      if (error || !data) {
        setStatus('error');
        setMessage('Link đã sử dụng hoặc không hợp lệ');
      } else {
        setStatus('success');
        setMessage('Bạn đã nhận coin thành công! 🎉');
        refreshProfile();
      }
    });
  }, [code, user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="glass rounded-xl p-8 text-center max-w-md w-full">
        <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
          status === 'success' ? 'bg-primary/20' : status === 'error' ? 'bg-destructive/20' : 'bg-muted animate-pulse'
        }`}>
          {status === 'success' ? <CheckCircle className="w-8 h-8 text-primary" /> :
           status === 'error' ? <XCircle className="w-8 h-8 text-destructive" /> :
           <Coins className="w-8 h-8 text-muted-foreground" />}
        </div>
        <h1 className="font-heading text-3xl tracking-wider mb-2">
          {status === 'loading' ? 'ĐANG XỬ LÝ...' : status === 'success' ? 'THÀNH CÔNG!' : 'LỖI'}
        </h1>
        <p className="text-muted-foreground mb-6">{message}</p>
        <Button onClick={() => navigate('/dashboard')} className="bg-gradient-mint text-primary-foreground font-heading tracking-wider">
          VỀ TRANG CHỦ
        </Button>
      </div>
    </div>
  );
}
