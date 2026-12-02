import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { CheckCircle, Loader2, XCircle, ArrowLeft, Coins } from 'lucide-react';
import { fireConfetti } from '@/lib/confetti';

export default function LinkVerify() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const taskId = searchParams.get('task');
  const [status, setStatus] = useState<'loading' | 'countdown' | 'verifying' | 'success' | 'progress' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [countdown, setCountdown] = useState(3);
  const [visits, setVisits] = useState(0);
  const [required, setRequired] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [taskInfo, setTaskInfo] = useState<any>(null);

  useEffect(() => {
    if (!taskId || !user) return;
    // Load task info
    supabase.from('link_tasks').select('*').eq('id', taskId).single()
      .then(({ data }) => {
        if (data) {
          setTaskInfo(data);
          setRequired(data.required_visits);
          setStatus('countdown');
        } else {
          setStatus('error');
          setMessage('Nhiệm vụ không tồn tại');
        }
      });
  }, [taskId, user]);

  // Countdown
  useEffect(() => {
    if (status !== 'countdown') return;
    if (countdown <= 0) {
      verifyCompletion();
      return;
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [status, countdown]);

  const verifyCompletion = async () => {
    if (!user || !taskId) return;
    setStatus('verifying');

    try {
      // Get user IP (approximate)
      let ip = 'unknown';
      try {
        const ipRes = await fetch('https://api.ipify.org?format=json');
        const ipData = await ipRes.json();
        ip = ipData.ip;
      } catch {}

      const { data, error } = await supabase.rpc('verify_link_completion', {
        _user_id: user.id,
        _link_task_id: taskId,
        _ip: ip,
      });

      if (error) throw error;

      const result = data as any;
      setMessage(result.message);
      setVisits(result.visits || 0);
      setRequired(result.required || required);

      if (result.completed && result.coins_earned) {
        setCoinsEarned(result.coins_earned);
        setStatus('success');
        fireConfetti();
      } else if (result.completed) {
        setStatus('success');
      } else if (result.success) {
        setStatus('progress');
      } else {
        setStatus('error');
      }
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Có lỗi xảy ra');
    }
  };

  if (!user) {
    return (
      <UserLayout>
        <div className="text-center py-16">
          <p className="font-anime text-muted-foreground">Vui lòng đăng nhập để nhận coin</p>
          <Button onClick={() => navigate('/login')} className="mt-4 bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
            Đăng nhập
          </Button>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <div className="max-w-md mx-auto">
        <div className="glass rounded-3xl p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-sakura" />

          {status === 'loading' && (
            <div className="py-8">
              <Loader2 className="w-12 h-12 text-sakura animate-spin mx-auto mb-4" />
              <p className="font-anime text-muted-foreground">Đang tải...</p>
            </div>
          )}

          {status === 'countdown' && (
            <div className="py-8">
              <div className="w-24 h-24 rounded-full bg-gradient-sakura flex items-center justify-center mx-auto mb-4 animate-pulse">
                <span className="text-4xl font-heading text-white">{countdown}</span>
              </div>
              <h2 className="font-heading text-xl tracking-wider text-gradient-sakura mb-2">ĐANG XÁC NHẬN</h2>
              <p className="font-anime text-sm text-muted-foreground">
                {taskInfo?.name && <>Nhiệm vụ: <strong>{taskInfo.name}</strong><br /></>}
                Hệ thống đang kiểm tra lượt vượt link...
              </p>
            </div>
          )}

          {status === 'verifying' && (
            <div className="py-8">
              <Loader2 className="w-12 h-12 text-sakura animate-spin mx-auto mb-4" />
              <p className="font-anime text-muted-foreground">Đang xác minh...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="py-8">
              <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h2 className="font-heading text-2xl tracking-wider text-gradient-sakura mb-2">HOÀN THÀNH! 🎉</h2>
              {coinsEarned > 0 && (
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Coins className="w-6 h-6 text-accent" />
                  <span className="text-2xl font-heading text-accent">+{coinsEarned}</span>
                </div>
              )}
              <p className="font-anime text-sm text-muted-foreground mb-4">{message}</p>
              <Button onClick={() => navigate('/dashboard')} className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl">
                <ArrowLeft className="w-4 h-4 mr-1" /> Về trang chủ
              </Button>
            </div>
          )}

          {status === 'progress' && (
            <div className="py-8">
              <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-heading text-accent">{visits}/{required}</span>
              </div>
              <h2 className="font-heading text-xl tracking-wider mb-2">ĐÃ GHI NHẬN!</h2>
              <p className="font-anime text-sm text-muted-foreground mb-2">{message}</p>
              <div className="w-full bg-muted rounded-full h-3 mb-4">
                <div className="h-3 rounded-full bg-gradient-sakura transition-all" style={{ width: `${(visits / required) * 100}%` }} />
              </div>
              <p className="text-xs font-anime text-muted-foreground mb-4">
                Còn {required - visits} lượt nữa để nhận coin
              </p>
              <Button onClick={() => navigate('/tasks')} variant="outline" className="font-anime rounded-xl border-sakura/30 text-sakura">
                Tiếp tục vượt link
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="py-8">
              <XCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
              <h2 className="font-heading text-xl tracking-wider text-destructive mb-2">LỖI</h2>
              <p className="font-anime text-sm text-muted-foreground mb-4">{message}</p>
              <Button onClick={() => navigate('/tasks')} variant="outline" className="font-anime rounded-xl">
                <ArrowLeft className="w-4 h-4 mr-1" /> Quay lại
              </Button>
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
