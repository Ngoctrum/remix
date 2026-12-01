import { createClient } from 'npm:@supabase/supabase-js@2';
import { getShopSetting } from '../_shared/shop-settings.ts';

// Public endpoint called by SePay. Verified by "Authorization: Apikey <key>"; returns no private data.
const ok = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return ok({ success: false }, 405);
  const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const key = await getShopSetting(service, 'SEPAY_API_KEY');
  const got = (req.headers.get('Authorization') ?? '').replace(/^Apikey\s+/i, '').trim();
  if (!key || !safeEqual(got, key)) return ok({ success: false }, 401);
  const p = await req.json().catch(() => null);
  if (!p || typeof p.id !== 'number') return ok({ success: false }, 400);
  if (p.transferType !== 'in') return ok({ success: true, result: 'ignored' });
  const content = `${p.code ?? ''} ${p.content ?? ''} ${p.description ?? ''}`;
  const { data, error } = await service.rpc('sepay_credit', {
    _tx_id: p.id, _content: content, _amount: Math.floor(Number(p.transferAmount) || 0), _payload: p,
  });
  if (error) { console.error(error); return ok({ success: false }, 500); }
  return ok({ success: true, result: data });
});
