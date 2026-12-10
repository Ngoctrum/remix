import { FlaskConical } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useUserPreference } from '@/hooks/use-user-preference';

export const SANDBOX_PREF_KEY = 'sandbox_mode';

/** Staff switch for their own account; the server ignores it for non-staff accounts. */
export function SandboxToggle() {
  const [saved, , loaded] = useUserPreference<boolean>(SANDBOX_PREF_KEY, false);
  const [override, setOverride] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const on = override ?? saved === true;
  // Saved right away (not debounced) so the next page already runs in the chosen mode.
  const change = async (next: boolean) => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = user
      ? await supabase.from('user_preferences').upsert({ user_id: user.id, key: SANDBOX_PREF_KEY, value: next, updated_at: new Date().toISOString() })
      : { error: new Error('signed out') };
    setSaving(false);
    if (error) { toast.error('Chưa lưu được chế độ thử nghiệm, vui lòng thử lại.'); return; }
    setOverride(next);
    toast.success(next ? 'Đã bật chế độ thử nghiệm' : 'Đã tắt chế độ thử nghiệm');
  };
  return (
    <div className="glass rounded-2xl p-4 mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0">
        <p className="font-heading text-sm flex items-center gap-2"><FlaskConical className="w-4 h-4 text-accent shrink-0" />CHẾ ĐỘ THỬ NGHIỆM</p>
        <p className="text-xs text-muted-foreground font-anime">Chỉ cho tài khoản của bạn: nạp coin, mua và kích hoạt UGPhone, thuê và gia hạn XCloud đều được giả lập, không mất tiền, không trừ coin.</p>
      </div>
      <Switch aria-label="Chế độ thử nghiệm" checked={on} disabled={!loaded || saving} onCheckedChange={v => void change(v)} />
    </div>
  );
}

/** True while this account has test mode switched on (the server still checks staff). */
export function useSandboxMode() {
  const [on] = useUserPreference<boolean>(SANDBOX_PREF_KEY, false);
  return on === true;
}

/** Banner on money pages while test mode is on. */
export function SandboxNotice() {
  const [on] = useUserPreference<boolean>(SANDBOX_PREF_KEY, false);
  if (on !== true) return null;
  return (
    <div role="status" className="rounded-xl border border-accent/50 bg-accent/10 px-4 py-3 text-sm font-anime grid grid-cols-[auto_minmax(0,1fr)] gap-2 items-start">
      <FlaskConical className="w-4 h-4 text-accent mt-0.5" />
      <span className="min-w-0">Đang bật <strong>chế độ thử nghiệm</strong>: thao tác ở đây chỉ là giả lập, không mất tiền và không trừ coin.</span>
    </div>
  );
}
