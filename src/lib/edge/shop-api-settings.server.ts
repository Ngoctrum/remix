import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "@supabase/supabase-js/cors";
import { z } from "zod";
import { SHOP_SETTING_KEYS } from './_shared/shop-settings.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list') }),
  z.object({ action: z.literal('save'), key: z.enum(SHOP_SETTING_KEYS), value: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal('clear'), key: z.enum(SHOP_SETTING_KEYS) }),
]);

export const handle = (async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return json({ error: 'Chưa đăng nhập' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await client.auth.getUser();
    if (!user) return json({ error: 'Chưa đăng nhập' }, 401);
    const { data: isAdmin } = await client.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    if (isAdmin !== true) return json({ error: 'Chỉ quản trị viên được dùng API Shop.' }, 403);

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Dữ liệu không hợp lệ', fields: parsed.error.flatten().fieldErrors }, 400);
    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const body = parsed.data;

    if (body.action === 'save') {
      const { error } = await service.from('shop_api_settings')
        .upsert({ key: body.key, value: body.value, updated_by: user.id, updated_at: new Date().toISOString() });
      if (error) return json({ error: 'Không lưu được.' }, 500);
    } else if (body.action === 'clear') {
      const { error } = await service.from('shop_api_settings').delete().eq('key', body.key);
      if (error) return json({ error: 'Không xoá được.' }, 500);
    }

    // Never return stored values — only whether each key is set.
    const { data } = await service.from('shop_api_settings').select('key,updated_at');
    const saved = new Map((data ?? []).map((r: any) => [r.key, r.updated_at]));
    return json({
      settings: SHOP_SETTING_KEYS.map((key) => ({
        key,
        saved: saved.has(key),
        updated_at: saved.get(key) ?? null,
        from_secret: !saved.has(key) && !!Deno.env.get(key),
      })),
    });
  } catch {
    return json({ error: 'Hệ thống đang gặp sự cố.' }, 500);
  }
});
