import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "@supabase/supabase-js/cors";
import { z } from "zod";
import { sandboxEnabled } from './_shared/sandbox.ts';
import { callPayOS, hmacSHA256, payOSConfig, paymentRequestSignatureData } from './_shared/payos.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
const httpUrl = z.string().url().max(500).refine((value) => /^https?:\/\//.test(value));
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('info') }),
  z.object({
    action: z.literal('create'),
    amount: z.number().int().min(5000).max(50_000_000),
    returnUrl: httpUrl,
    cancelUrl: httpUrl,
  }),
  z.object({ action: z.literal('confirm_webhook'), webhookUrl: httpUrl }),
]);
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => 'NAP' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => ALPHA[byte % ALPHA.length]).join('');
const newOrderCode = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

export const handle = (async (request: Request): Promise<Response> => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = request.headers.get('Authorization');
    if (!auth) return json({ error: 'Chưa đăng nhập' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await client.auth.getUser();
    if (!user) return json({ error: 'Chưa đăng nhập' }, 401);

    const parsed = Body.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Thông tin nạp coin không hợp lệ (tối thiểu 5.000đ).' }, 400);
    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: setting } = await service.from('admin_settings').select('value').eq('key', 'scp_vnd_per_coin').maybeSingle();
    const rate = Number(setting?.value) || 100;
    const config = payOSConfig();
    const sandbox = await sandboxEnabled(service, user.id);
    if (parsed.data.action === 'info') return json({ ready: config.ready || sandbox, rate, provider: 'payos', sandbox });
    if (parsed.data.action === 'create' && sandbox) {
      // Staff test mode: no PayOS link, no top-up row and no coins.
      return json({ sandbox: true, coins: Math.floor(parsed.data.amount / rate), amount: parsed.data.amount });
    }
    if (!config.ready) return json({ error: 'Nạp coin đang tạm đóng, bạn quay lại sau nhé.' }, 400);
    if (parsed.data.action === 'confirm_webhook') {
      const { data: isAdmin } = await client.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      if (isAdmin !== true) return json({ error: 'Chỉ quản trị viên mới được cài đặt Webhook.' }, 403);
      await callPayOS('/confirm-webhook', { webhookUrl: parsed.data.webhookUrl });
      return json({ success: true });
    }

    const { amount, returnUrl, cancelUrl } = parsed.data;
    const coins = Math.floor(amount / rate);
    let topup: any = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const orderCode = newOrderCode();
      const { data, error } = await service.from('topups').insert({
        user_id: user.id,
        code: newCode(),
        amount_vnd: amount,
        coins,
        payos_order_code: orderCode,
      }).select().single();
      if (!error) { topup = data; break; }
      if (error.code !== '23505') throw error;
    }
    if (!topup) return json({ error: 'Không tạo được đơn nạp, vui lòng thử lại.' }, 500);

    const payment = {
      orderCode: Number(topup.payos_order_code),
      amount,
      description: topup.code,
      returnUrl,
      cancelUrl,
      expiredAt: Math.floor(Date.now() / 1000) + 15 * 60,
    };
    const signature = await hmacSHA256(paymentRequestSignatureData(payment), config.checksumKey);
    const result = await callPayOS('/v2/payment-requests', { ...payment, signature });
    const checkoutUrl = result.data?.checkoutUrl;
    const paymentLinkId = result.data?.paymentLinkId;
    if (typeof checkoutUrl !== 'string' || !checkoutUrl.startsWith('https://pay.payos.vn/')) {
      throw new Error('PayOS không trả về địa chỉ thanh toán hợp lệ.');
    }
    const { data: updated, error: updateError } = await service.from('topups').update({
      checkout_url: checkoutUrl,
      payos_payment_link_id: typeof paymentLinkId === 'string' ? paymentLinkId : null,
    }).eq('id', topup.id).select().single();
    if (updateError) throw updateError;
    return json({ topup: updated, checkoutUrl });
  } catch (error) {
    console.error('PayOS top-up failed', error);
    return json({ error: 'Chưa tạo được mã nạp, bạn thử lại sau ít phút nhé.' }, 500);
  }
});
