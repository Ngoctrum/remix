import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export const handle = (async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) return json({ error: "Admin only" }, 403);

    const body = await req.json().catch(() => ({}));
    const days = Math.min(Math.max(Number(body.days) || 7, 1), 90);
    const userId = typeof body.user_id === "string" && /^[0-9a-f-]{36}$/i.test(body.user_id) ? body.user_id : null;
    const sources: string[] = Array.isArray(body.sources) ? body.sources : ["logins", "coins"];
    const since = new Date(Date.now() - days * 86400000).toISOString();

    let logins: any[] = [], coins: any[] = [];
    if (sources.includes("logins")) {
      let q = supabase.from("login_history").select("user_id,ip_address,user_agent,login_at,success").gte("login_at", since).order("login_at", { ascending: false }).limit(2000);
      if (userId) q = q.eq("user_id", userId);
      logins = (await q).data ?? [];
    }
    if (sources.includes("coins")) {
      let q = supabase.from("coin_history").select("user_id,type,amount,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(3000);
      if (userId) q = q.eq("user_id", userId);
      coins = (await q).data ?? [];
    }
    if (!logins.length && !coins.length) return json({ summary: "Không có dữ liệu trong khoảng thời gian đã chọn.", flags: [] });

    const { data: profiles } = await supabase.from("profiles").select("user_id,username,coins,status");
    const pmap = new Map((profiles ?? []).map((p: any) => [p.user_id, p]));

    // Aggregate per user so the model sees compact, comparable stats.
    const stats = new Map<string, any>();
    const get = (id: string) => {
      if (!stats.has(id)) stats.set(id, { user_id: id, username: pmap.get(id)?.username ?? "?", balance: pmap.get(id)?.coins ?? null, status: pmap.get(id)?.status ?? null, logins: 0, failed_logins: 0, ips: new Set(), agents: new Set(), earned: 0, spent: 0, bonus: 0, tx: 0, hours: new Map() });
      return stats.get(id);
    };
    for (const l of logins) {
      const s = get(l.user_id); s.logins++; if (!l.success) s.failed_logins++;
      if (l.ip_address) s.ips.add(l.ip_address); if (l.user_agent) s.agents.add(l.user_agent);
    }
    for (const c of coins) {
      const s = get(c.user_id); s.tx++;
      if (c.type === "earn") s.earned += c.amount; else if (c.type === "spend") s.spent += Math.abs(c.amount); else s.bonus += c.amount;
      const h = c.created_at.slice(0, 13); s.hours.set(h, (s.hours.get(h) ?? 0) + 1);
    }
    const rows = [...stats.values()].map((s) => ({
      user_id: s.user_id, username: s.username, balance: s.balance, status: s.status,
      logins: s.logins, failed_logins: s.failed_logins, distinct_ips: s.ips.size, distinct_devices: s.agents.size,
      earned: s.earned, spent: s.spent, bonus: s.bonus, transactions: s.tx,
      max_tx_per_hour: Math.max(0, ...s.hours.values()),
    })).sort((a, b) => b.earned + b.failed_logins * 50 - (a.earned + a.failed_logins * 50)).slice(0, 150);

    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions: "Bạn là chuyên gia chống gian lận cho một ứng dụng kiếm coin (làm nhiệm vụ, điểm danh, vượt link, mua hàng). Phân tích thống kê theo người dùng và chỉ đánh dấu những tài khoản thực sự đáng ngờ: đăng nhập sai nhiều lần, nhiều IP/thiết bị bất thường, kiếm coin quá nhanh, số giao dịch mỗi giờ cao bất thường, số dư không khớp với thu/chi. Trả lời bằng tiếng Việt, ngắn gọn.",
      input: [{ role: "user", content: `Khoảng thời gian: ${days} ngày gần nhất. Thống kê (JSON):\n${JSON.stringify(rows)}` }],
      text: {
        format: {
          type: "json_schema", name: "suspicious_report", strict: true,
          schema: {
            type: "object", additionalProperties: false, required: ["summary", "flags"],
            properties: {
              summary: { type: "string" },
              flags: { type: "array", items: { type: "object", additionalProperties: false, required: ["user_id", "username", "risk", "reasons", "recommendation"], properties: {
                user_id: { type: "string" }, username: { type: "string" },
                risk: { type: "string", enum: ["high", "medium", "low"] },
                reasons: { type: "array", items: { type: "string" } },
                recommendation: { type: "string" },
              } } },
            },
          },
        },
      },
    });

    const text = (res as any).output?.flatMap((o: any) => o.content ?? []).find((c: any) => c.type === "output_text")?.text;
    if (!text) return json({ error: "AI không trả về kết quả" }, 502);
    const parsed = JSON.parse(text);
    const valid = new Set(rows.map((r) => r.user_id));
    parsed.flags = (parsed.flags ?? []).filter((f: any) => valid.has(f.user_id)).map((f: any) => ({ ...f, stats: rows.find((r) => r.user_id === f.user_id) }));
    return json({ ...parsed, analyzed_users: rows.length, logins: logins.length, transactions: coins.length });
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("gateway", e.code, e.httpStatus, e.ids);
      const status = e.httpStatus === 402 ? 402 : e.httpStatus === 429 ? 429 : 502;
      const msg = status === 402 ? "Hết credit AI, vui lòng nạp thêm." : status === 429 ? "AI đang quá tải, thử lại sau ít phút." : "Lỗi khi gọi AI.";
      return json({ error: msg }, status);
    }
    console.error(e);
    return json({ error: "Lỗi máy chủ" }, 500);
  }
});
