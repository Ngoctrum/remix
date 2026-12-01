import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { getShopSetting } from '../_shared/shop-settings.ts';

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('info') }),
  z.object({ action: z.literal('create'), amount: z.number().int().min(10000).max(50_000_000) }),
]);
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => 'NAP' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHA[b % ALPHA.length]).join('');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return json({ error: 'Chưa đăng nhập' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await client.auth.getUser();
    if (!user) return json({ error: 'Chưa đăng nhập' }, 401);
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Số tiền không hợp lệ (tối thiểu 10.000đ).' }, 400);
    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const [bank, account, name] = await Promise.all([
      getShopSetting(service, 'SEPAY_BANK_CODE'), getShopSetting(service, 'SEPAY_ACCOUNT_NUMBER'), getShopSetting(service, 'SEPAY_ACCOUNT_NAME'),
    ]);
    const { data: rs } = await service.from('admin_settings').select('value').eq('key', 'scp_vnd_per_coin').maybeSingle();
    const rate = Number(rs?.value) || 100;
    const ready = !!(bank && account);
    if (parsed.data.action === 'info') return json({ ready, rate, bank, account, name });
    if (!ready) return json({ error: 'Nạp tự động chưa được cài đặt, vui lòng quay lại sau.' }, 400);
    const amount = parsed.data.amount;
    const coins = Math.floor(amount / rate);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const { data, error } = await service.from('topups').insert({ user_id: user.id, code, amount_vnd: amount, coins }).select().single();
      if (!error) return json({ topup: data, bank, account, name, rate });
      if (error.code !== '23505') throw error;
    }
    return json({ error: 'Không tạo được mã nạp, thử lại.' }, 500);
  } catch (e) {
    console.error(e);
    return json({ error: 'Lỗi máy chủ, thử lại sau.' }, 500);
  }
});
