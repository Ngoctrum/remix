import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import UserLayout from '@/components/UserLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Gift, Coins, ShoppingBag, Smartphone, CreditCard } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { fireConfetti } from '@/lib/confetti';

const providerIcons: Record<string, any> = { 'Google Play': Smartphone, 'Shopee': ShoppingBag, 'Momo': CreditCard };
const providerGradients: Record<string, string> = { 'Google Play': 'from-green-400 to-emerald-500', 'Shopee': 'from-orange-400 to-red-500', 'Momo': 'from-pink-400 to-purple-500' };

export default function Rewards() {
  const { user, profile, refreshProfile } = useAuth();
  const [rewards, setRewards] = useState<any[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('rewards').select('*').order('coin_cost').then(({ data }) => setRewards(data ?? []));
  }, []);

  const redeem = async (rewardId: string) => {
    if (!user) return;
    setLoading(rewardId);
    const { data, error } = await supabase.rpc('redeem_reward', { _user_id: user.id, _reward_id: rewardId });
    setLoading(null);
    if (error || !data) { toast.error('Không đủ coin hoặc có lỗi'); return; }
    fireConfetti();
    setCode(data as string);
    refreshProfile();
  };

  return (
    <UserLayout>
      <div className="mb-6">
        <h1 className="font-heading text-2xl sm:text-4xl text-gradient-gold tracking-wider">PHẦN THƯỞNG</h1>
        <p className="text-muted-foreground mt-1 text-sm font-anime">✨ Đổi coin lấy phần thưởng hấp dẫn~</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {rewards.map(reward => {
          const canAfford = (profile?.coins ?? 0) >= reward.coin_cost;
          const ProviderIcon = providerIcons[reward.provider] || Gift;
          const gradient = providerGradients[reward.provider] || 'from-sakura to-purple';
          return (
            <div key={reward.id} className="glass rounded-2xl overflow-hidden flex flex-col justify-between hover:glow-border-sakura transition-all group">
              <div className={`h-1.5 bg-linear-to-r ${gradient}`} />
              <div className="p-4 sm:p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center bg-linear-to-br ${gradient} group-hover:scale-110 group-hover:animate-wiggle transition-transform`}>
                    <ProviderIcon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-[10px] bg-muted px-2.5 py-1 rounded-full text-muted-foreground font-anime">{reward.provider}</span>
                </div>
                <h3 className="font-heading text-lg tracking-wider mb-1 break-words">{reward.name}</h3>
                <p className="text-xs text-muted-foreground mb-4 flex-1 font-anime">{reward.description}</p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Coins className="w-4 h-4 text-accent" />
                    <span className="font-heading text-xl text-gradient-gold">{reward.coin_cost}</span>
                  </div>
                  <Button onClick={() => redeem(reward.id)} disabled={!canAfford || loading === reward.id} size="sm"
                    className={canAfford ? `bg-linear-to-r ${gradient} text-white font-anime rounded-xl hover:opacity-90 border-0` : 'font-anime rounded-xl'}
                    variant={canAfford ? 'default' : 'secondary'}>
                    {loading === reward.id ? '...' : canAfford ? '🌸 Đổi ngay' : 'Thiếu coin'}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
        {rewards.length === 0 && (
          <div className="col-span-full text-center py-16 text-muted-foreground font-anime">
            <p className="text-lg">Chưa có phần thưởng nào~ 🌸</p>
          </div>
        )}
      </div>

      <Dialog open={!!code} onOpenChange={() => setCode(null)}>
        <DialogContent className="glass-sakura glow-border-sakura mx-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl text-gradient-sakura tracking-wider">ĐỔI THÀNH CÔNG! 🎉🌸</DialogTitle>
          </DialogHeader>
          <div className="text-center py-4">
            <p className="text-muted-foreground mb-3 text-sm font-anime">Mã đổi thưởng của bạn:</p>
            <p className="font-heading text-2xl sm:text-3xl text-gradient-gold bg-muted px-4 py-3 rounded-2xl inline-block tracking-widest break-all">{code}</p>
          </div>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}
