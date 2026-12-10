import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { isPublicCode, ownsSoldCode, redactSupplierCode } from "./_shared/activation-code.ts";
import { adminOrderRequests } from './_shared/admin-order-requests.ts';
import { ACTIVE_ACTIVATION_STATUSES, saveActivation } from './_shared/activation-tracking.ts';
import { z } from "zod";
import { sandboxEnabled, sandboxUgphone } from './_shared/sandbox.ts';
import { corsHeaders } from "@supabase/supabase-js/cors";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const REDEEM = "https://ugphonetool.io.vn/ug4hredeem/api.php";
const BUY = "https://ugphonetool.io.vn/buytrial4h/api.php?action=buy_device";
const SERVERS = ["Singapore", "Hong Kong", "Japan", "America", "Germany"];

async function redeem(action: string, values: Record<string, string>) {
  const r = await fetch(`${REDEEM}?action=${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: new URLSearchParams(values),
  });
  const t = await r.text();
  try {
    const p = JSON.parse(t);
    if (p.status !== "success") return { error: "Không thể xử lý yêu cầu, vui lòng thử lại hoặc liên hệ hỗ trợ" };
    return p;
  } catch { return { error: "Máy chủ kích hoạt đang gặp sự cố, vui lòng thử lại sau" }; }
}

export const handle = (async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let recordFailure: (() => Promise<void>) | null = null;
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Cần đăng nhập" }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return json({ error: "Hệ thống chưa sẵn sàng" }, 503);
    const sb = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const admin = createClient(url, service);
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return json({ error: "Cần đăng nhập" }, 401);
    const parsed = z.object({ action: z.enum(['admin_order_requests', 'queue', 'refresh_history', 'redeem', 'lookup', 'status', 'buy']), order_ids: z.array(z.string().uuid()).max(100).optional(), code: z.string().max(128).optional(), request_id: z.string().max(64).optional(), server: z.string().max(32).optional(), data: z.unknown().optional() }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Yêu cầu kích hoạt không hợp lệ' }, 400);
    const b = parsed.data;
    if (b.action === 'admin_order_requests') {
      const result = await adminOrderRequests(sb, admin, user.id, b.order_ids ?? []);
      return json(result.body, result.status);
    }
    // Staff test mode: simulate the whole activation without calling the supplier or writing tracking.
    if (await sandboxEnabled(admin, user.id)) {
      const sandboxCode = String(b.code ?? '').trim().toUpperCase();
      if (['redeem', 'lookup', 'status', 'buy'].includes(b.action) && !isPublicCode(sandboxCode)) return json({ error: 'Chế độ thử nghiệm: nhập mã dạng MR-123-456' }, 400);
      if (b.action === 'buy' && !SERVERS.includes(String(b.server ?? ''))) return json({ error: 'Server không hợp lệ' }, 400);
      return json(sandboxUgphone(b.action, sandboxCode, b.request_id, b.server));
    }
    if (b.action === 'refresh_history') {
      const { data: active, error } = await admin.from('ugphone_activations').select('stock_item_id,public_code').eq('user_id', user.id).in('status', [...ACTIVE_ACTIVATION_STATUSES]).order('updated_at', { ascending: true }).limit(20);
      if (error) return json({ error: 'Không thể đọc lịch sử kích hoạt' }, 500);
      let refreshed = 0;
      for (const item of active ?? []) {
        const { data: ownedStock } = await admin.from('shop_stock_items').select('sold_to,status,credentials').eq('id', item.stock_item_id).maybeSingle();
        if (!ownsSoldCode(ownedStock, user.id)) continue;
        const { data: stored } = await admin.from('ugphone_code_mappings').select('supplier_code,request_id').eq('stock_item_id', item.stock_item_id).maybeSingle();
        const value = stored?.request_id ? await redeem('check_status', { code: stored.supplier_code, request_id: stored.request_id }) : await redeem('lookup_code', { code: stored?.supplier_code ?? ownedStock?.credentials ?? '' });
        // A temporary provider failure must not turn a queued request into a settled failure.
        if (value.error) continue;
        await saveActivation(admin, { userId: user.id, stockId: item.stock_item_id, publicCode: item.public_code, action: 'status', value });
        refreshed++;
      }
      return json({ refreshed });
    }
    const alias = String(b.code ?? "").trim().toUpperCase();
    if (b.action === 'queue') {
      const response = await redeem('list_requests', { limit: '100' });
      if (response.error) return json(response);
      const body = response.data ?? response;
      const rawRows = Array.isArray(body) ? body : body.requests ?? response.requests ?? [];
      const rows = Array.isArray(rawRows) ? rawRows.filter((item: any) => item && ['waiting', 'running', 'completed', 'failed'].includes(item.status)) : [];
      const { data: owned } = await admin.from('ugphone_code_mappings').select('public_code,request_id,shop_stock_items!inner(sold_to,status)').eq('shop_stock_items.sold_to', user.id).eq('shop_stock_items.status', 'sold');
      const mine = new Map((owned ?? []).filter(item => item.request_id).map(item => [item.request_id, item.public_code]));
      return json({ data: { waiting: rows.filter((item: any) => item.status === 'waiting').length, running: rows.filter((item: any) => item.status === 'running').length, requests: rows.filter((item: any) => mine.has(item.request_id)).map((item: any) => ({ code: mine.get(item.request_id), status: item.status, queue_position: item.queue_position ?? item.position ?? null })) } });
    }
    const { data: foundMapping } = isPublicCode(alias) ? await admin.from('ugphone_code_mappings').select('id,stock_item_id,supplier_code,request_id').eq('public_code', alias).maybeSingle() : { data: null };
    let mapping: { id: string | null; stock_item_id: string; supplier_code: string; request_id: string | null } | null = foundMapping;
    // Preserve activation for already settled purchases without modifying their stock or orders.
    if (!isPublicCode(alias) && alias.length <= 128) {
      const { data: legacy } = await admin.from('shop_stock_items').select('id,credentials').eq('sold_to', user.id).eq('status', 'sold').eq('credentials', String(b.code ?? '').trim()).limit(1).maybeSingle();
      if (legacy) mapping = { id: null, stock_item_id: legacy.id, supplier_code: legacy.credentials, request_id: b.request_id ? String(b.request_id).slice(0, 64) : null };
    }
    const { data: stock } = mapping ? await admin.from('shop_stock_items').select('sold_to,status,locked_at').eq('id', mapping.stock_item_id).maybeSingle() : { data: null };
    if (!mapping || !ownsSoldCode(stock, user.id)) return json({ error: "Mã không hợp lệ hoặc không thuộc đơn hàng của bạn" }, 403);
    if ((stock as any)?.locked_at) return json({ error: "Mã này đang tạm khóa để kiểm tra theo vé hỗ trợ. Vui lòng chờ nhân viên xử lý." }, 423);
    const resolved = mapping;
    const code = String(mapping.supplier_code ?? "").trim();
    const record = (value: any) => saveActivation(admin, { userId: user.id, stockId: resolved.stock_item_id, publicCode: isPublicCode(alias) ? alias : 'Mã đơn hàng cũ', action: b.action, value, ...(b.server ? { server: b.server } : {}) });
    recordFailure = async () => { await record({ error: 'Không thể kết nối máy chủ kích hoạt' }); };
    const respond = async (value: any) => {
      const requestId = value?.data?.request_id ?? value?.request_id;
      if (requestId && resolved.id) {
        const { error } = await admin.from('ugphone_code_mappings').update({ request_id: String(requestId) }).eq('id', resolved.id);
        if (error) return json({ error: 'Không thể ghi nhận yêu cầu; vui lòng tra cứu lại sau' }, 500);
      }
      const tracking = await record(value);
      const safe = redactSupplierCode(value, code, isPublicCode(alias) ? alias : 'Mã đơn hàng cũ');
      return json(safe && typeof safe === 'object' && !Array.isArray(safe) ? { ...safe, tracking } : safe);
    };

    if (b.action === "redeem") {
      if (!code) return json({ error: "Vui lòng nhập code" }, 400);
      await record({ data: { status: 'submitted' } });
      const r = await redeem("submit_code", { code });
      if (r.error) { const l = await redeem("lookup_code", { code }); if (!l.error) return respond(l); }
      return respond(r);
    }
    if (b.action === "lookup") {
      if (!code) return json({ error: "Vui lòng nhập code" }, 400);
      return respond(await redeem("lookup_code", { code }));
    }
    if (b.action === "status") {
      if (!code || !b.request_id) return json({ error: "Thiếu dữ liệu" }, 400);
      if (!mapping.request_id || String(b.request_id) !== mapping.request_id) return json({ error: "Yêu cầu không hợp lệ" }, 400);
      return respond(await redeem("check_status", { code, request_id: mapping.request_id }));
    }
    if (b.action === "buy") {
      const { data: existingDevice, error: deviceReadError } = await admin.from('ugphone_activations').select('status,device_status').eq('stock_item_id', resolved.stock_item_id).eq('user_id', user.id).maybeSingle();
      if (deviceReadError) return json({ error: 'Chưa kiểm tra được trạng thái máy. Vui lòng thử lại.' }, 503);
      if (existingDevice?.device_status === 'ready') return json({ success: true, message: 'Máy đã được lấy thành công.', tracking: { status: existingDevice.status, device_status: 'ready' } });
      const server = String(b.server ?? "");
      if (!SERVERS.includes(server)) return json({ error: "Server không hợp lệ" }, 400);
      let data = b.data;
      if (typeof data === "string") { try { data = JSON.parse(data); } catch { return json({ error: "Dữ liệu không hợp lệ" }, 400); } }
      if (!data || typeof data !== "object") return json({ error: "Dữ liệu không hợp lệ" }, 400);
      const r = await fetch(BUY, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://ugphonetool.io.vn", Referer: "https://ugphonetool.io.vn/buytrial4h/" }, body: JSON.stringify({ server, data }) });
      const t = await r.text();
      try { return respond(JSON.parse(t)); } catch { return json({ error: "Máy chủ đang gặp sự cố, vui lòng thử lại sau" }); }
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    try { await recordFailure?.(); } catch { /* Do not disclose database or supplier errors. */ }
    console.error("Activation request failed");
    return json({ error: "Hệ thống đang gặp sự cố, vui lòng thử lại sau" }, 500);
  }
});
