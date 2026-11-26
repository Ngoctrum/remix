import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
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
    if (p.status !== "success") return { ...p, error: p.msg || "Không thể xử lý code" };
    return p;
  } catch { return { error: "Máy chủ kích hoạt đang gặp sự cố, vui lòng thử lại sau" }; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Cần đăng nhập" }, 401);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return json({ error: "Cần đăng nhập" }, 401);
    const b = await req.json().catch(() => ({}));
    const code = String(b.code ?? "").trim().slice(0, 128);

    if (b.action === "redeem") {
      if (!code) return json({ error: "Vui lòng nhập code" }, 400);
      const r = await redeem("submit_code", { code });
      if (r.error) { const l = await redeem("lookup_code", { code }); if (!l.error) return json(l); }
      return json(r);
    }
    if (b.action === "lookup") {
      if (!code) return json({ error: "Vui lòng nhập code" }, 400);
      return json(await redeem("lookup_code", { code }));
    }
    if (b.action === "status") {
      if (!code || !b.request_id) return json({ error: "Thiếu dữ liệu" }, 400);
      return json(await redeem("check_status", { code, request_id: String(b.request_id).slice(0, 64) }));
    }
    if (b.action === "buy") {
      const server = String(b.server ?? "");
      if (!SERVERS.includes(server)) return json({ error: "Server không hợp lệ" }, 400);
      let data = b.data;
      if (typeof data === "string") { try { data = JSON.parse(data); } catch { return json({ error: "Dữ liệu không hợp lệ" }, 400); } }
      if (!data || typeof data !== "object") return json({ error: "Dữ liệu không hợp lệ" }, 400);
      const r = await fetch(BUY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ server, data }) });
      const t = await r.text();
      try { return json(JSON.parse(t)); } catch { return json({ error: "Máy chủ đang gặp sự cố, vui lòng thử lại sau" }); }
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Hệ thống đang gặp sự cố, vui lòng thử lại sau" }, 500);
  }
});
