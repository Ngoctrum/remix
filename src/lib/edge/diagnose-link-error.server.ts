import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const PROVIDERS = ["yeumoney", "link4m", "layma", "8link", "traffic1m"];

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
    const provider = PROVIDERS.includes(body.provider) ? body.provider : "khác";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (message.length < 3) return json({ error: "Vui lòng nhập thông báo lỗi." }, 400);

    // Context only: whether a token / custom URL exists. Token values never reach the model.
    const svc = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: rows } = await svc.from("admin_settings").select("key,value").in("key", [`${provider}_api_token`, `${provider}_api_url`]);
    const hasToken = !!rows?.find((r) => r.key === `${provider}_api_token` && r.value);
    const customUrl = rows?.find((r) => r.key === `${provider}_api_url`)?.value || null;
    const token = rows?.find((r) => r.key === `${provider}_api_token`)?.value;
    const safeMsg = token ? message.split(token).join("***") : message;

    const res = await generateResponse({
      model: "openai/gpt-6.1-sol",
      instructions: "Bạn hỗ trợ quản trị viên một web kiếm coin kết nối API các dịch vụ rút gọn link (YeuMoney, Link4m, Layma, 8link, Traffic1m). API được gọi bằng mẫu URL có {token} và {url}. Hãy phân tích thông báo lỗi, nêu nguyên nhân khả dĩ nhất và các bước khắc phục cụ thể mà người không rành kỹ thuật làm được (kiểm tra token, sửa ô API URL tùy chọn, liên hệ dịch vụ...). Trả lời tiếng Việt, ngắn gọn.",
      input: [{ role: "user", content: `Dịch vụ: ${provider}\nĐã lưu token: ${hasToken ? "có" : "không"}\nAPI URL tùy chỉnh: ${customUrl ?? "không (dùng mặc định)"}\nThông báo lỗi:\n${safeMsg}` }],
      text: { format: { type: "json_schema", name: "diagnosis", strict: true, schema: {
        type: "object", additionalProperties: false, required: ["cause", "steps", "confidence"],
        properties: {
          cause: { type: "string" },
          steps: { type: "array", items: { type: "string" } },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
        },
      } } },
    });
    const text = (res as any).output?.flatMap((o: any) => o.content ?? []).find((c: any) => c.type === "output_text")?.text;
    if (!text) return json({ error: "AI không trả về kết quả" }, 502);
    return json(JSON.parse(text));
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
