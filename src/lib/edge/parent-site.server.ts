import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { parseShopCloudPhoneResponse } from "./_shared/shopcloudphone-response.ts";
import { getShopSetting } from "./_shared/shop-settings.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const BASE = "https://shopcloudphone.com/api";
export const DEFAULT_DESC = "Hướng dẫn kích hoạt\n\nKhi bạn mua hàng sẽ có 1 mã code hãy vào trang kích hoạt ugphone dán code kích hoạt đợi 1-5p cho website sử lý khi xong web hiện ra sever muốn chọn để buy phone sau khi buy phone xong bạn website sẽ hiện mã code đã sử lý cho bạn login nhue bình thường";

async function call(path: string, extra: Record<string, string> = {}) {
  const settings = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const username = await getShopSetting(settings, "SHOPCLOUDPHONE_USERNAME");
  const password = await getShopSetting(settings, "SHOPCLOUDPHONE_PASSWORD");
  if (!username || !password) return { status: "error", msg: "Chưa cấu hình tài khoản ShopCloudPhone. Vào Quản trị → API Shop để nhập tên đăng nhập và mật khẩu." };
  const qs = new URLSearchParams({
    username,
    password,
    ...extra,
  });
  try {
    const r = await fetch(`${BASE}/${path}?${qs}`, { signal: AbortSignal.timeout(20000) });
    return parseShopCloudPhoneResponse(await r.text(), r.ok);
  } catch {
    return { status: "error", msg: "Không thể liên lạc ShopCloudPhone. Vui lòng thử lại sau." };
  }
}

// coins = ceil(parent price (đ) * (1 + markup%) / đồng-per-coin)
export function toCoins(priceVnd: number, rate: number, markup: number) {
  return Math.max(1, Math.ceil((priceVnd * (1 + markup / 100)) / rate));
}

export const handle = (async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "balance");

    // ---- Buy (any signed-in user) ----
    if (action === "buy") {
      const productId = String(body.product_id ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(productId)) return json({ success: false, message: "Sản phẩm không hợp lệ" }, 400);
      const { data: prod } = await admin.from("shop_products").select("id,external_id,price_coins,is_active").eq("id", productId).single();
      if (!prod?.external_id || !prod.is_active) return json({ success: false, message: "Sản phẩm không tồn tại" });
      const { data: prof } = await admin.from("profiles").select("coins").eq("user_id", user.id).single();
      let need = prod.price_coins;
      if (body.coupon_code) {
        const { data: cc } = await supabase.rpc("check_coupon", { _code: String(body.coupon_code), _price: prod.price_coins });
        if ((cc as any)?.valid) need = (cc as any).final;
      }
      if ((prof?.coins ?? 0) < need) return json({ success: false, message: `Không đủ coin! Cần ${need} coin` });
      const res = await call("BResource.php", { id: prod.external_id, amount: "1" });
      if (res.status !== "success") {
        // Không cho người dùng thấy lỗi của website mẹ; báo riêng cho quản trị viên
        const { data: admins } = await admin.from("user_roles").select("user_id").eq("role", "admin");
        if (admins?.length) await admin.from("notifications").insert(admins.map((a: any) => ({
          user_id: a.user_id, type: "error", title: "⚠️ Lỗi mua hàng từ website mẹ",
          message: `Khách mua sản phẩm thất bại. Website mẹ báo: ${String(res.msg ?? "không rõ").slice(0, 300)}`, link: "/admin/settings",
        })));
        console.error("parent buy failed", res.msg);
        return json({ success: false, message: "Hệ thống đang gặp sự cố máy chủ, vui lòng thử lại sau. Coin của bạn chưa bị trừ." });
      }
      // The supplier normally returns an array, but a single object or string must not crash the purchase.
      const raw = Array.isArray(res.data) ? res.data : res.data == null ? [] : [res.data];
      const items: string[] = raw.map((d: any) => typeof d === "string" ? d : (d?.account ?? JSON.stringify(d))).filter(Boolean);
      const credentials = items.join("\n");
      if (!credentials) return json({ success: false, message: "Nhà cung cấp chưa trả mã hợp lệ. Coin của bạn chưa bị trừ." });
      const { error: stockError } = await admin.from("shop_stock_items").insert({ product_id: prod.id, credentials, status: "available", note: "shopcloudphone " + (res.trans_id ?? "") });
      if (stockError) return json({ success: false, message: "Không thể lưu mã đơn hàng. Coin của bạn chưa bị trừ, vui lòng liên hệ hỗ trợ." });
      const { data: result, error } = await supabase.rpc("shop_purchase", { _user_id: user.id, _product_id: prod.id, _coupon_code: body.coupon_code || null });
      if (error) {
        // The supplier code is already saved as stock, so the next attempt sells it without buying again.
        console.error("shop_purchase failed", error.message);
        return json({ success: false, message: "Không hoàn tất được đơn hàng. Coin của bạn chưa bị trừ, vui lòng thử lại." });
      }
      return json(result);
    }

    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) return json({ error: "Admin only" }, 403);

    if (action === "test") {
      const result = await call("ListResource.php");
      return json(result.status === "success"
        ? { connected: true, message: "Đã kết nối tài khoản ShopCloudPhone." }
        : { connected: false, message: result.msg });
    }
    if (action === "balance") return json(await call("GetBalance.php"));
    if (action === "list") return json(await call("ListResource.php"));
    if (action === "sync") {
      const { data: s } = await admin.from("admin_settings").select("key,value").in("key", ["scp_vnd_per_coin", "scp_markup_percent"]);
      const get = (k: string, d: number) => { const v = Number(s?.find((x: any) => x.key === k)?.value); return v > 0 ? v : d; };
      const rate = get("scp_vnd_per_coin", 100), markup = get("scp_markup_percent", 30);
      const list = await call("ListResource.php");
      if (list.status !== "success") return json({ error: "Website mẹ báo lỗi: " + (list.msg ?? "") }, 502);
      // Chỉ lấy mặt hàng ugphone (theo tên hoặc danh mục, bỏ qua dấu cách), bỏ mặt hàng CTV (thẻ [CTV)
      const keep = (name: string, catName: string) => {
        const norm = (s: string) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
        // Chỉ lấy đúng mặt hàng "Ug phone 4h ... CTV ZAM2107"
        const n = norm(name);
        return n.includes("ugphone4h") && n.includes("zam2107");
      };
      let count = 0, skipped = 0;
      const keptIds: string[] = [];
      for (const cat of list.categories ?? []) {
        let { data: c } = await admin.from("shop_categories").select("id").eq("name", "Ugphone 4H").maybeSingle();
        for (const a of cat.accounts ?? []) {
          if (!keep(a.name, cat.name)) { skipped++; continue; }
          if (!c) c = (await admin.from("shop_categories").insert({ name: "Ugphone 4H", icon: "📦" }).select("id").single()).data;
          const price = Number(a.price) || 0;
          await admin.from("shop_products").upsert({
            external_id: String(a.id), name: "Ugphone 4H", category_id: c?.id, image_url: cat.image,
            description: DEFAULT_DESC, type: "account",
            price_coins: toCoins(price, rate, markup), price_money: Math.ceil(price * (1 + markup / 100)),
            external_stock: Number(a.amount) || 0, is_active: true,
          }, { onConflict: "external_id" });
          keptIds.push(String(a.id));
          count++;
        }
      }
      // Ẩn các mặt hàng website mẹ đã lấy trước đây nhưng giờ không còn khớp bộ lọc
      let q = admin.from("shop_products").update({ is_active: false }).not("external_id", "is", null);
      if (keptIds.length) q = q.not("external_id", "in", `(${keptIds.join(",")})`);
      await q;
      return json({ synced: count, skipped, rate, markup });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
