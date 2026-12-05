import { Deno } from "./_shared/deno-env";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "@supabase/supabase-js/cors";
import { z } from "zod";
import { getPayOSPayment } from './_shared/payos.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const files = z.array(z.string().max(300).regex(/^[0-9a-f-]{36}\/[\w.-]+$/)).max(5).default([]);
const Category = z.enum(['cloudphone', 'xcloud', 'ugphone', 'no_connection', 'account', 'order', 'topup', 'other']);
const Status = z.enum(['open', 'auto_checking', 'waiting_admin', 'need_info', 'done', 'closed']);
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create_ticket'), category: Category, title: z.string().trim().min(3).max(150), body: z.string().trim().min(5).max(4000), related_ref: z.string().trim().max(100).optional(), attachments: files }),
  z.object({ action: z.literal('reply'), ticket_id: z.string().uuid(), body: z.string().trim().min(1).max(4000), attachments: files }),
  z.object({ action: z.literal('report_topup'), topup_id: z.string().uuid(), note: z.string().max(1000).optional() }),
  z.object({ action: z.literal('staff_overview') }),
  z.object({ action: z.literal('staff_reply'), ticket_id: z.string().uuid(), body: z.string().trim().min(1).max(4000), status: Status.optional() }),
  z.object({ action: z.literal('staff_status'), ticket_id: z.string().uuid(), status: Status }),
  z.object({ action: z.literal('lock'), kind: z.enum(['ugphone', 'xcloud']), ref: z.string().trim().min(3).max(100), reason: z.string().max(300).default('Đang kiểm tra'), ticket_id: z.string().uuid().optional() }),
  z.object({ action: z.literal('unlock'), kind: z.enum(['ugphone', 'xcloud']), id: z.string().uuid() }),
  z.object({ action: z.literal('topup_admin'), topup_id: z.string().uuid(), op: z.enum(['credit', 'cancel', 'edit', 'revoke']), amount_vnd: z.number().int().min(5000).max(50_000_000).optional(), coins: z.number().int().min(1).max(5_000_000).optional(), note: z.string().max(500).default('') }),
  z.object({ action: z.literal('resolve_review'), review_id: z.string().uuid(), decision: z.enum(['credit', 'reject', 'recheck']), note: z.string().max(500).default('') }),
]);
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ticketCode = () => 'TK' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHA[b % ALPHA.length]).join('');

const STATUS_TEXT: Record<string, string> = {
  pending: 'Đang chờ xử lý', processing: 'Đang xử lý', queued: 'Đang xếp hàng', ready: 'Sẵn sàng dùng', active: 'Đang hoạt động',
  completed: 'Đã hoàn tất', success: 'Thành công', failed: 'Bị lỗi', error: 'Bị lỗi', expired: 'Đã hết hạn', cancelled: 'Đã hủy',
  refunded: 'Đã hoàn coin', awaiting_link: 'Đang tạo link điều khiển', creating: 'Đang tạo máy', offline: 'Máy đang tắt', online: 'Máy đang bật',
};
const statusText = (s: string | null | undefined) => (s && STATUS_TEXT[s]) || 'Đang xử lý';

async function notify(service: SupabaseClient, userId: string, title: string, message: string, link: string) {
  await service.from('notifications').insert({ user_id: userId, type: 'system', title, message, link });
}

// Ask PayOS for the real state of a top-up; credit when paid, otherwise report.
async function recheckTopup(service: SupabaseClient, topup: any) {
  if (topup.status === 'refunded') return { ok: false, state: 'closed', message: 'Đơn này đã đóng, cần hỏi thêm thì gửi vé hỗ trợ.' };
  if (topup.status === 'paid') return { ok: true, state: 'paid', message: 'Giao dịch đã được cộng coin trước đó.' };
  if (!topup.payos_order_code) return { ok: false, state: 'unknown', message: 'Đơn này cần admin kiểm tra giúp bạn.' };
  await service.from('topups').update({ last_checked_at: new Date().toISOString(), check_count: (topup.check_count ?? 0) + 1 }).eq('id', topup.id);
  let payment;
  try { payment = await getPayOSPayment(Number(topup.payos_order_code)); }
  catch { return { ok: false, state: 'api_error', message: 'Chưa kiểm tra được lúc này, admin sẽ xem giúp bạn.' }; }
  if (payment.status === 'PAID') {
    const ref = payment.transactions?.[0]?.reference ?? 'recheck';
    const { data } = await service.rpc('payos_credit', { _order_code: Number(topup.payos_order_code), _reference: ref, _amount: Number(payment.amountPaid || payment.amount), _payload: payment as any });
    if (data === 'credited' || data === 'duplicate' || data === 'already_paid') return { ok: true, state: 'paid', message: 'Tiền đã về, coin đã vào ví của bạn.' };
    return { ok: false, state: String(data), message: data === 'underpaid' ? 'Số tiền nhận được thiếu, admin sẽ kiểm tra giúp bạn.' : 'Admin sẽ kiểm tra giúp bạn.' };
  }
  if (payment.status === 'CANCELLED' || topup.status === 'cancelled') return { ok: false, state: 'cancelled', message: 'Đơn này đã bị hủy, chưa có tiền về.' };
  if (payment.status === 'EXPIRED' || new Date(topup.expires_at) < new Date()) return { ok: false, state: 'expired', message: 'Đơn đã hết hạn và chưa thấy tiền về.' };
  return { ok: false, state: 'pending', message: 'Chưa thấy tiền về.' };
}

async function autoCheck(service: SupabaseClient, userId: string, category: string, ref?: string) {
  const out: { check: string; result: string; ok: boolean }[] = [];
  let solved = false;
  const r = (ref ?? '').toUpperCase();
  if (category === 'topup' || r.startsWith('NAP')) {
    const q = service.from('topups').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1);
    const { data } = r.startsWith('NAP') ? await service.from('topups').select('*').eq('user_id', userId).eq('code', r).limit(1) : await q;
    const t = data?.[0];
    if (!t) out.push({ check: 'Nạp coin', result: 'Không tìm thấy giao dịch nạp.', ok: false });
    else { const c = await recheckTopup(service, t); out.push({ check: `Nạp ${t.code}`, result: c.message, ok: c.ok }); if (c.ok && t.status !== 'paid') solved = true; }
  }
  if (category === 'ugphone' || category === 'cloudphone' || /^MR-\d{3}-\d{3}$/.test(r)) {
    const { data } = /^MR-/.test(r)
      ? await service.from('ugphone_activations').select('*').eq('user_id', userId).eq('public_code', r).limit(1)
      : await service.from('ugphone_activations').select('*').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1);
    const a = data?.[0];
    out.push(a ? { check: `UGPhone ${a.public_code}`, result: `${statusText(a.status)}${a.device_status ? ', máy: ' + statusText(a.device_status) : ''}${a.last_error ? ', có lỗi khi kích hoạt' : ''}`, ok: a.device_status === 'ready' }
      : { check: 'UGPhone', result: 'Chưa có lần kích hoạt nào.', ok: false });
  }
  if (category === 'xcloud' || category === 'no_connection') {
    const { data } = await service.from('xcloud_rentals').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1);
    const x = data?.[0];
    if (!x) out.push({ check: 'XCloud Phone', result: 'Chưa thuê máy nào.', ok: false });
    else {
      const expired = x.end_time && new Date(x.end_time) < new Date();
      out.push({ check: `XCloud ${x.device_model ?? x.id.slice(0, 8)}`, result: expired ? 'Máy đã hết hạn thuê.' : `${statusText(x.status)}${x.share_url ? ', đã có link điều khiển' : ', chưa có link điều khiển'}`, ok: !expired && x.status === 'ready' });
    }
  }
  if (category === 'order') {
    const { data } = await service.from('shop_orders').select('id,status,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(1);
    out.push(data?.[0] ? { check: 'Đơn hàng gần nhất', result: statusText(data[0].status), ok: data[0].status === 'completed' } : { check: 'Đơn hàng', result: 'Chưa có đơn hàng.', ok: false });
  }
  if (!out.length) out.push({ check: 'Tự kiểm tra', result: 'Loại yêu cầu này cần nhân viên xem.', ok: false });
  return { out, solved };
}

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
    if (!parsed.success) return json({ error: 'Thông tin không hợp lệ', fields: parsed.error.flatten().fieldErrors }, 400);
    const b = parsed.data;
    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: isStaff } = await service.rpc('is_staff', { _user_id: user.id });
    const log = (action: string, target: string, details: Record<string, unknown> = {}) => service.from('admin_action_log').insert({ actor_id: user.id, action, target, details });
    const ownFiles = (list: string[]) => list.every((f) => f.startsWith(user.id + '/'));

    if (b.action === 'create_ticket') {
      if (!ownFiles(b.attachments)) return json({ error: 'Ảnh đính kèm không hợp lệ' }, 400);
      const since = new Date(Date.now() - 86400000).toISOString();
      const { count } = await service.from('support_tickets').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', since);
      if ((count ?? 0) >= 5) return json({ error: 'Bạn đã tạo 5 vé trong 24 giờ. Vui lòng trả lời trong vé đang mở.' }, 429);
      const check = await autoCheck(service, user.id, b.category, b.related_ref);
      const status = check.solved ? 'done' : 'waiting_admin';
      let ticket: any = null;
      for (let i = 0; i < 5 && !ticket; i++) {
        const { data, error } = await service.from('support_tickets').insert({ code: ticketCode(), user_id: user.id, category: b.category, title: b.title, body: b.body, related_ref: b.related_ref || null, attachments: b.attachments, status, auto_check: check.out, resolved_at: check.solved ? new Date().toISOString() : null }).select().single();
        if (data) ticket = data; else if (error?.code !== '23505') throw error;
      }
      await service.from('ticket_messages').insert({ ticket_id: ticket.id, sender_role: 'system', body: check.solved ? 'Hệ thống đã tự kiểm tra và xử lý xong: ' + check.out.map((c) => c.result).join(' ') : 'Hệ thống đã tự kiểm tra:\n' + check.out.map((c) => `• ${c.check}: ${c.result}`).join('\n') + '\nVé đã chuyển cho nhân viên.' });
      return json({ ticket });
    }

    if (b.action === 'reply') {
      if (!ownFiles(b.attachments)) return json({ error: 'Ảnh đính kèm không hợp lệ' }, 400);
      const { data: t } = await service.from('support_tickets').select('id,user_id,status').eq('id', b.ticket_id).maybeSingle();
      if (!t || t.user_id !== user.id) return json({ error: 'Không tìm thấy vé' }, 404);
      if (t.status === 'closed') return json({ error: 'Vé đã đóng, hãy tạo vé mới.' }, 400);
      const { count } = await service.from('ticket_messages').select('id', { count: 'exact', head: true }).eq('ticket_id', t.id).eq('sender_role', 'user').gte('created_at', new Date(Date.now() - 3600000).toISOString());
      if ((count ?? 0) >= 20) return json({ error: 'Bạn gửi quá nhiều tin nhắn, thử lại sau.' }, 429);
      await service.from('ticket_messages').insert({ ticket_id: t.id, sender_id: user.id, sender_role: 'user', body: b.body, attachments: b.attachments });
      await service.from('support_tickets').update({ status: 'waiting_admin', updated_at: new Date().toISOString() }).eq('id', t.id);
      return json({ success: true });
    }

    if (b.action === 'report_topup') {
      const { data: t } = await service.from('topups').select('*').eq('id', b.topup_id).maybeSingle();
      if (!t || t.user_id !== user.id) return json({ error: 'Không tìm thấy giao dịch' }, 404);
      if ((t.check_count ?? 0) >= 10) return json({ error: 'Giao dịch đã kiểm tra nhiều lần, admin sẽ xử lý.' }, 429);
      const c = await recheckTopup(service, t);
      if (!c.ok && c.state !== 'cancelled') {
        const { data: open } = await service.from('payment_reviews').select('id').eq('topup_id', t.id).eq('status', 'open').maybeSingle();
        if (!open) await service.from('payment_reviews').insert({ topup_id: t.id, user_id: user.id, reason: c.message, details: { state: c.state, note: b.note ?? '' } });
        return json({ ...c, review: true, message: c.message + ' Admin sẽ kiểm tra và báo lại bạn.' });
      }
      return json(c);
    }

    if (isStaff !== true) return json({ error: 'Chỉ nhân viên mới được làm việc này' }, 403);

    if (b.action === 'staff_overview') {
      const [tickets, reviews, topups, ugLocks, xLocks, logs] = await Promise.all([
        service.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(200),
        service.from('payment_reviews').select('*, topups(code,amount_vnd,coins,status,payos_order_code,created_at)').order('created_at', { ascending: false }).limit(100),
        service.from('topups').select('id,user_id,code,amount_vnd,coins,status,payos_order_code,created_at,paid_at,expires_at').order('created_at', { ascending: false }).limit(200),
        service.from('shop_stock_items').select('id,locked_at,lock_reason,lock_ticket_id,ugphone_code_mappings(public_code)').not('locked_at', 'is', null),
        service.from('xcloud_rentals').select('id,device_model,locked_at,lock_reason,lock_ticket_id').not('locked_at', 'is', null),
        service.from('admin_action_log').select('*').order('created_at', { ascending: false }).limit(100),
      ]);
      const ids = [...new Set([...(tickets.data ?? []), ...(topups.data ?? [])].map((x: any) => x.user_id))];
      const { data: profiles } = ids.length ? await service.from('profiles').select('user_id,username,email').in('user_id', ids) : { data: [] };
      return json({ tickets: tickets.data ?? [], reviews: reviews.data ?? [], topups: topups.data ?? [], logs: logs.data ?? [], profiles: profiles ?? [],
        locks: [...(ugLocks.data ?? []).map((s: any) => ({ kind: 'ugphone', id: s.id, ref: s.ugphone_code_mappings?.[0]?.public_code ?? s.ugphone_code_mappings?.public_code ?? s.id, reason: s.lock_reason, locked_at: s.locked_at, ticket_id: s.lock_ticket_id })),
          ...(xLocks.data ?? []).map((x: any) => ({ kind: 'xcloud', id: x.id, ref: x.device_model ?? x.id, reason: x.lock_reason, locked_at: x.locked_at, ticket_id: x.lock_ticket_id }))] });
    }

    if (b.action === 'staff_reply' || b.action === 'staff_status') {
      const { data: t } = await service.from('support_tickets').select('*').eq('id', b.ticket_id).maybeSingle();
      if (!t) return json({ error: 'Không tìm thấy vé' }, 404);
      const now = new Date().toISOString();
      const patch: Record<string, unknown> = { updated_at: now };
      if (b.action === 'staff_reply') {
        await service.from('ticket_messages').insert({ ticket_id: t.id, sender_id: user.id, sender_role: 'staff', body: b.body });
        if (!t.first_response_at) patch['first_response_at'] = now;
      }
      const status = b.status ?? (b.action === 'staff_reply' ? 'need_info' : undefined);
      if (status) { patch['status'] = status; if (status === 'done' || status === 'closed') patch['resolved_at'] = now; }
      await service.from('support_tickets').update(patch).eq('id', t.id);
      await notify(service, t.user_id, `Vé ${t.code} có cập nhật`, b.action === 'staff_reply' ? b.body.slice(0, 200) : `Trạng thái mới: ${status}`, '/support?ticket=' + t.id);
      await log(b.action, t.code, { status });
      return json({ success: true });
    }

    if (b.action === 'lock') {
      const now = new Date().toISOString();
      if (b.kind === 'ugphone') {
        const { data: m } = await service.from('ugphone_code_mappings').select('stock_item_id').eq('public_code', b.ref.toUpperCase()).maybeSingle();
        if (!m) return json({ error: 'Không tìm thấy mã MR này' }, 404);
        await service.from('shop_stock_items').update({ locked_at: now, lock_reason: b.reason, lock_ticket_id: b.ticket_id ?? null }).eq('id', m.stock_item_id);
      } else {
        const { error } = await service.from('xcloud_rentals').update({ locked_at: now, lock_reason: b.reason, lock_ticket_id: b.ticket_id ?? null }).eq('id', b.ref);
        if (error) return json({ error: 'Không tìm thấy máy XCloud này' }, 404);
      }
      await log('lock', `${b.kind}:${b.ref}`, { reason: b.reason });
      return json({ success: true });
    }
    if (b.action === 'unlock') {
      const table = b.kind === 'ugphone' ? 'shop_stock_items' : 'xcloud_rentals';
      await service.from(table).update({ locked_at: null, lock_reason: null, lock_ticket_id: null }).eq('id', b.id);
      await log('unlock', `${b.kind}:${b.id}`);
      return json({ success: true });
    }

    if (b.action === 'topup_admin') {
      const { data: t } = await service.from('topups').select('id,code,user_id,coins').eq('id', b.topup_id).maybeSingle();
      if (!t) return json({ error: 'Không tìm thấy đơn nạp' }, 404);
      const { data: res, error } = await service.rpc('admin_topup_adjust', { _topup_id: t.id, _op: b.op, _amount: b.amount_vnd ?? null, _coins: b.coins ?? null } as any);
      if (error) { console.error('topup_admin', error); return json({ error: 'Không lưu được, thử lại sau.' }, 500); }
      const msg: Record<string, string> = { credited: 'Đã cộng coin cho khách.', cancelled: 'Đã hủy đơn.', edited: 'Đã sửa đơn.', revoked: 'Đã thu hồi coin.',
        not_pending: 'Đơn này đã thanh toán, không làm được việc này.', not_paid: 'Đơn này chưa được cộng coin.', insufficient: 'Khách không còn đủ coin để thu hồi.', invalid: 'Số tiền hoặc số coin không hợp lệ.', not_found: 'Không tìm thấy đơn nạp' };
      const okRes = ['credited', 'cancelled', 'edited', 'revoked'].includes(String(res));
      if (!okRes) return json({ error: msg[String(res)] ?? 'Không làm được.' }, 400);
      if (b.op === 'credit') await notify(service, t.user_id, `Đơn ${t.code} đã được cộng coin`, `+${t.coins} coin đã vào ví của bạn.`, '/topup');
      if (b.op === 'revoke') await notify(service, t.user_id, `Đơn ${t.code} bị thu hồi coin`, b.note || 'Liên hệ hỗ trợ nếu bạn cần hỏi thêm.', '/topup');
      await log('topup_' + b.op, t.code, { amount_vnd: b.amount_vnd, coins: b.coins, note: b.note });
      return json({ success: true, message: msg[String(res)] });
    }

    if (b.action === 'resolve_review') {
      const { data: r } = await service.from('payment_reviews').select('*, topups(*)').eq('id', b.review_id).maybeSingle();
      if (!r || r.status !== 'open') return json({ error: 'Yêu cầu không còn mở' }, 400);
      const t = (r as any).topups;
      let resolution = b.note;
      if (b.decision === 'recheck') {
        const c = await recheckTopup(service, t);
        if (!c.ok) return json({ error: c.message }, 409);
        resolution = 'Đã kiểm tra lại: ' + c.message;
      }
      if (b.decision === 'credit') {
        const { data } = await service.rpc('payos_credit', { _order_code: Number(t.payos_order_code), _reference: 'manual:' + user.id, _amount: t.amount_vnd, _payload: { manual: true, by: user.id, note: b.note } });
        if (!['credited', 'already_paid', 'duplicate'].includes(String(data))) return json({ error: data === 'underpaid' ? 'Không cộng được coin: khách chuyển thiếu tiền.' : 'Không cộng được coin cho đơn này, hãy dùng nút Cộng coin ở tab Biên nhận.' }, 400);
        resolution = 'Admin cộng tay. ' + b.note;
      }
      await service.from('payment_reviews').update({ status: b.decision === 'reject' ? 'rejected' : 'resolved', resolution, resolved_by: user.id, resolved_at: new Date().toISOString() }).eq('id', r.id);
      await notify(service, r.user_id, `Giao dịch ${t.code} đã được xử lý`, b.decision === 'reject' ? 'Giao dịch không hợp lệ: ' + b.note : 'Coin đã được cộng vào ví.', '/topup');
      await log('resolve_review', t.code, { decision: b.decision, note: b.note });
      return json({ success: true });
    }
    return json({ error: 'Không hỗ trợ' }, 400);
  } catch (error) {
    console.error('support failed', error);
    return json({ error: 'Có lỗi máy chủ, vui lòng thử lại.' }, 500);
  }
});
