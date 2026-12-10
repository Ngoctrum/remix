import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { sandboxEnabled, sandboxRental } from './_shared/sandbox.ts';
import { corsHeaders } from "@supabase/supabase-js/cors";
import { z } from "zod";
import { getShopSetting } from './_shared/shop-settings.ts';
import { XCLOUD_API, XCLOUD_APP, cookieHeader, isShareUrl, providerCode, rentErrorMessage, shareUrl, freeHoursError } from './_shared/xcloud.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('rent'), plan_id: z.string().uuid() }),
  z.object({ action: z.literal('availability') }),
  z.object({ action: z.literal('rent_hours'), hours: z.number().int().min(1).max(720) }),
  z.object({ action: z.literal('extend'), rental_id: z.string().uuid(), hours: z.number().int().min(1).max(720) }),
  z.object({ action: z.literal('retry_share'), rental_id: z.string().uuid() }),
  z.object({ action: z.literal('admin_overview') }),
  z.object({ action: z.literal('admin_test_login') }),
  z.object({ action: z.literal('admin_set_link'), rental_id: z.string().uuid(), share_url: z.string().trim().max(300) }),
  z.object({ action: z.literal('admin_refund'), rental_id: z.string().uuid() }),
]);

async function api(token: string, method: string, path: string, body?: unknown) {
  const r = await fetch(XCLOUD_API + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(30000),
  });
  const data = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data };
}

/** Web-session login: share links are not available to API tokens. */
async function webLogin(service: any): Promise<{ cookie: string; bearer: string | null } | { error: string }> {
  const username = await getShopSetting(service, 'XCLOUDPHONE_USERNAME');
  const password = await getShopSetting(service, 'XCLOUDPHONE_PASSWORD');
  if (!username || !password) return { error: 'MISSING_LOGIN' };
  const r = await fetch(`${XCLOUD_API}/auth/renters/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: XCLOUD_APP, Referer: `${XCLOUD_APP}/` },
    body: JSON.stringify({ username, password }),
    signal: AbortSignal.timeout(20000),
  });
  const data: any = await r.json().catch(() => null);
  if (!r.ok) return { error: providerCode(data) ?? `LOGIN_${r.status}` };
  const cookie = cookieHeader(r.headers.getSetCookie?.() ?? []);
  const bearer = data?.accessToken ?? data?.access_token ?? data?.token ?? null;
  if (!cookie && !bearer) return { error: data?.requireOtp || data?.twoFactorRequired ? 'LOGIN_NEEDS_2FA' : 'LOGIN_NO_SESSION' };
  return { cookie, bearer: typeof bearer === 'string' ? bearer : null };
}

async function createShare(service: any, sessionId: string): Promise<{ url: string } | { error: string }> {
  const login = await webLogin(service);
  if ('error' in login) return login;
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Origin: XCLOUD_APP, Referer: `${XCLOUD_APP}/` };
  if (login.cookie) headers['Cookie'] = login.cookie;
  if (login.bearer) headers['Authorization'] = `Bearer ${login.bearer}`;
  const r = await fetch(`${XCLOUD_API}/renters/session-shares`, {
    method: 'POST', headers, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ sessionId, mode: 'public', permission: 'control' }),
  });
  const data: any = await r.json().catch(() => null);
  const token = data?.shareToken ?? data?.share?.shareToken;
  if (r.ok && typeof token === 'string' && token) return { url: shareUrl(token) };
  return { error: providerCode(data) ?? `SHARE_${r.status}` };
}

export const handle = (async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return json({ error: 'Chưa đăng nhập' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: { user } } = await client.auth.getUser();
    if (!user) return json({ error: 'Chưa đăng nhập' }, 401);
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'Dữ liệu không hợp lệ' }, 400);
    const body = parsed.data;
    const isAdmin = async () => (await client.rpc('has_role', { _user_id: user.id, _role: 'admin' })).data === true;
    const update = (id: string, patch: Record<string, unknown>) =>
      service.from('xcloud_rentals').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).select().single();

    const freeHoursLeft = async (token: string) => {
      const me = await api(token, 'GET', '/auth/renters/me');
      return me.ok ? (me.data?.user?.freeHoursBalance ?? 0) : null;
    };

    if (body.action === 'availability') {
      const token = await getShopSetting(service, 'XCLOUDPHONE_API_TOKEN');
      const left = token ? await freeHoursLeft(token) : null;
      return json({ hours_left: left === null ? null : Math.floor(Number(left) || 0) });
    }

    if ((body.action === 'extend' || body.action === 'rent' || body.action === 'rent_hours') && await sandboxEnabled(service, user.id)) {
      // Staff test mode: no coins, no promo hours and no rental rows are touched.
      const hours = 'hours' in body && typeof body.hours === 'number' ? body.hours : 1;
      return json({ sandbox: true, rental: sandboxRental(hours), message: body.action === 'extend' ? `[Thử nghiệm] Đã giả lập gia hạn ${hours} giờ, không trừ coin.` : '[Thử nghiệm] Đã giả lập thuê máy, không trừ coin và không thuê máy thật.' });
    }

    if (body.action === 'extend') {
      const { data: lockRow } = await service.from('xcloud_rentals').select('locked_at').eq('id', body.rental_id).maybeSingle();
      if (lockRow?.locked_at) return json({ error: 'Máy này đang tạm khóa để kiểm tra theo vé hỗ trợ.' }, 423);
      const token = await getShopSetting(service, 'XCLOUDPHONE_API_TOKEN');
      if (!token) return json({ error: 'Dịch vụ thuê máy chưa được cấu hình.' }, 503);
      const left = await freeHoursLeft(token);
      if (left === null) return json({ error: 'Không kiểm tra được giờ còn lại, vui lòng thử lại.' }, 502);
      const short = freeHoursError(left, body.hours);
      if (short) return json({ error: short }, 409);
      const { data: charged, error } = await client.rpc('xcloud_charge_extend', { _rental_id: body.rental_id, _hours: body.hours });
      if (error) return json({ error: 'Không gia hạn được.' }, 500);
      const ch = charged as any;
      if (!ch?.success) return json({ error: ch?.message ?? 'Không gia hạn được.' }, 400);
      const { data: rental } = await service.from('xcloud_rentals').select('*').eq('id', body.rental_id).single();
      // autoRenew stays off: only the hours the customer paid for are added.
      let ext = await api(token, 'POST', '/rentals/extend', { rentalHours: body.hours, listSessionId: [rental.session_id], paymentMethod: 'free_hours' });
      for (let i = 0; i < 3 && ext.status === 409 && providerCode(ext.data) === 'WALLET_BUSY'; i++) {
        await sleep(1500);
        ext = await api(token, 'POST', '/rentals/extend', { rentalHours: body.hours, listSessionId: [rental.session_id], paymentMethod: 'free_hours' });
      }
      if (!ext.ok || !(ext.data?.extended > 0)) {
        await service.rpc('xcloud_refund_extend', { _user_id: user.id, _amount: ch.cost });
        const code = providerCode(ext.data) ?? (ext.ok ? 'NOT_EXTENDED' : `EXTEND_${ext.status}`);
        return json({ error: `${rentErrorMessage(code)} Đã hoàn coin.` }, 409);
      }
      const base = Math.max(Date.now(), rental.end_time ? new Date(rental.end_time).getTime() : Date.now());
      const { data: final } = await update(rental.id, {
        end_time: new Date(base + body.hours * 3600_000).toISOString(),
        extended_hours: (rental.extended_hours ?? 0) + body.hours,
        coins_paid: rental.coins_paid + ch.cost,
      });
      // Keep the customer able to control the device: create the link if it is still missing.
      if (final && !final.share_url && final.session_id) {
        const share = await createShare(service, final.session_id);
        const { data: linked } = 'url' in share
          ? await update(final.id, { status: 'ready', share_url: share.url, last_error: null })
          : await update(final.id, { last_error: share.error });
        return json({ rental: linked ?? final });
      }
      return json({ rental: final });
    }

    if (body.action === 'rent' || body.action === 'rent_hours') {
      if (body.action === 'rent_hours') {
        const tk = await getShopSetting(service, 'XCLOUDPHONE_API_TOKEN');
        if (!tk) return json({ error: 'Dịch vụ thuê máy chưa được cấu hình.' }, 503);
        const left = await freeHoursLeft(tk);
        if (left === null) return json({ error: 'Không kiểm tra được giờ còn lại, vui lòng thử lại.' }, 502);
        const short = freeHoursError(left, body.hours);
        if (short) return json({ error: short }, 409);
      }
      const { data: reserved, error } = body.action === 'rent'
        ? await client.rpc('xcloud_reserve', { _plan_id: body.plan_id })
        : await client.rpc('xcloud_reserve_hours', { _hours: body.hours });
      if (error) return json({ error: 'Không tạo được lượt thuê.' }, 500);
      const res = reserved as any;
      if (!res?.success) return json({ error: res?.message ?? 'Không tạo được lượt thuê.' }, 400);
      const rentalId = res.rental_id as string;
      const { data: rental } = await service.from('xcloud_rentals').select('*').eq('id', rentalId).single();

      const token = await getShopSetting(service, 'XCLOUDPHONE_API_TOKEN');
      if (!token) {
        await service.rpc('xcloud_refund', { _rental_id: rentalId, _reason: 'MISSING_API_TOKEN' });
        return json({ error: 'Dịch vụ thuê máy chưa được cấu hình. Đã hoàn coin.' }, 503);
      }
      let rent = await api(token, 'POST', '/rentals/rent', {
        packageCode: rental.package_code, rentalHours: rental.rental_hours, quantity: 1, paymentMethod: 'free_hours',
      });
      for (let i = 0; i < 3 && rent.status === 409 && providerCode(rent.data) === 'WALLET_BUSY'; i++) {
        await sleep(1500);
        rent = await api(token, 'POST', '/rentals/rent', {
          packageCode: rental.package_code, rentalHours: rental.rental_hours, quantity: 1, paymentMethod: 'free_hours',
        });
      }
      const session = rent.data?.sessions?.[0];
      if (!rent.ok || !session?.sessionId) {
        const code = providerCode(rent.data) ?? `RENT_${rent.status}`;
        await service.rpc('xcloud_refund', { _rental_id: rentalId, _reason: code });
        return json({ error: `${rentErrorMessage(code)} Đã hoàn coin.` }, 409);
      }
      const device = rent.data?.devices?.[0];
      await update(rentalId, {
        status: 'awaiting_link', session_id: session.sessionId, device_id: session.deviceId ?? null,
        device_model: device?.model ?? device?.deviceModel ?? null,
        end_time: new Date(Date.now() + rental.rental_hours * 3600_000).toISOString(),
      });
      const share = await createShare(service, session.sessionId);
      const { data: final } = 'url' in share
        ? await update(rentalId, { status: 'ready', share_url: share.url, last_error: null })
        : await update(rentalId, { last_error: share.error });
      return json({ rental: final });
    }

    if (body.action === 'retry_share') {
      const { data: rental } = await service.from('xcloud_rentals').select('*').eq('id', body.rental_id).maybeSingle();
      if (!rental || (rental.user_id !== user.id && !(await isAdmin()))) return json({ error: 'Không tìm thấy lượt thuê.' }, 404);
      if (rental.status !== 'awaiting_link' || !rental.session_id) return json({ rental });
      const share = await createShare(service, rental.session_id);
      const { data: final } = 'url' in share
        ? await update(rental.id, { status: 'ready', share_url: share.url, last_error: null })
        : await update(rental.id, { last_error: share.error });
      return json({ rental: final, error: 'url' in share ? undefined : 'Chưa tạo được link, quản trị viên sẽ xử lý sớm.' });
    }

    if (!(await isAdmin())) return json({ error: 'Chỉ quản trị viên.' }, 403);

    if (body.action === 'admin_overview') {
      const token = await getShopSetting(service, 'XCLOUDPHONE_API_TOKEN');
      if (!token) return json({ configured: false });
      const [me, pk] = await Promise.all([api(token, 'GET', '/auth/renters/me'), api(token, 'GET', '/renters/packages')]);
      if (!me.ok) return json({ configured: true, error: providerCode(me.data) ?? `HTTP_${me.status}` });
      const packages = Array.isArray(pk.data) ? pk.data.map((p: any) => ({
        code: p.packageCode, name: p.packageName, free_hours: !!p.canUseFreeHour, available: p.availableCount ?? null,
        min_hours: p.minimumRentalHours, max_hours: p.maximumRentalHours, android: p.deviceAndroid, ram: p.deviceRam,
      })) : [];
      return json({
        configured: true,
        account: { username: me.data?.user?.username, free_hours: me.data?.user?.freeHoursBalance ?? 0, balance: me.data?.user?.balance ?? 0, currency: me.data?.user?.walletCurrency },
        packages,
      });
    }

    if (body.action === 'admin_test_login') {
      const login = await webLogin(service);
      return json('error' in login ? { ok: false, code: login.error } : { ok: true });
    }

    if (body.action === 'admin_set_link') {
      if (!isShareUrl(body.share_url)) return json({ error: 'Link phải có dạng https://app.xcloudphone.net/share/...' }, 400);
      const { data } = await update(body.rental_id, { status: 'ready', share_url: body.share_url.trim(), last_error: null });
      return json({ rental: data });
    }

    if (body.action === 'admin_refund') {
      const { data: rental } = await service.from('xcloud_rentals').select('status').eq('id', body.rental_id).maybeSingle();
      if (!rental || !['pending', 'awaiting_link', 'failed'].includes(rental.status)) return json({ error: 'Lượt thuê này không hoàn được.' }, 400);
      await update(body.rental_id, { status: 'failed' });
      await service.rpc('xcloud_refund', { _rental_id: body.rental_id, _reason: 'ADMIN_REFUND' });
      return json({ ok: true });
    }
    return json({ error: 'Thao tác không hợp lệ' }, 400);
  } catch {
    return json({ error: 'Hệ thống đang gặp sự cố, vui lòng thử lại.' }, 500);
  }
});
