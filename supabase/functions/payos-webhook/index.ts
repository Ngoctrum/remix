import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { payOSConfig, verifyPayOSSignature } from '../_shared/payos.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json' },
});

const WebhookBody = z.object({
  code: z.string(),
  desc: z.string().optional(),
  success: z.boolean(),
  data: z.record(z.unknown()),
  signature: z.string(),
});

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ success: false }, 405);
  try {
    const { checksumKey } = payOSConfig();
    if (!checksumKey) return json({ success: false, error: 'PayOS chưa được cài đặt.' }, 503);
    const parsed = WebhookBody.safeParse(await request.json());
    if (!parsed.success) return json({ success: false }, 400);

    const { data, signature, code, success } = parsed.data;
    if (!(await verifyPayOSSignature(data, signature, checksumKey))) {
      return json({ success: false, error: 'Chữ ký PayOS không hợp lệ.' }, 401);
    }
    if (!success || code !== '00' || data.code !== '00') return json({ success: true, result: 'ignored' });

    const orderCode = Number(data.orderCode);
    const amount = Number(data.amount);
    if (!Number.isSafeInteger(orderCode) || orderCode <= 0 || !Number.isInteger(amount) || amount <= 0) {
      return json({ success: false }, 400);
    }

    const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: result, error } = await service.rpc('payos_credit', {
      _order_code: orderCode,
      _reference: typeof data.reference === 'string' ? data.reference : null,
      _amount: amount,
      _payload: parsed.data,
    });
    if (error) {
      console.error('payos_credit failed', error);
      return json({ success: false }, 500);
    }
    return json({ success: true, result });
  } catch (error) {
    console.error('PayOS webhook failed', error);
    return json({ success: false }, 400);
  }
});
