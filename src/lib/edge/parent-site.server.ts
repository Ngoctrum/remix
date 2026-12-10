import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";
import { sandboxEnabled } from './_shared/sandbox.ts';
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

// The supplier's GetBalance replies with plain text such as "1.358đ", not JSON.
async function supplierBalanceVnd(): Promise<number | null> {
  const settings = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const username = await getShopSetting(settings, "SHOPCLOUDPHONE_USERNAME");
  const password = await getShopSetting(settings, "SHOPCLOUDPHONE_PASSWORD");
  if (!username || !password) return null;
  try {
    const r = await fetch(`${BASE}/GetBalance.php?${new URLSearchParams({ username, password })}`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    const t = (await r.text()).trim();
    try { const j = JSON.parse(t); const v = Number(j?.balance ?? j?.money ?? j?.data?.balance ?? j?.data?.money); if (Number.isFinite(v)) return v; } catch { /* plain text */ }
    const digits = (t.split(",")[0] ?? "").replace(/[^0-9]/g, "");
    return digits ? Number(digits) : null;
  } catch { return null; }
}

/** How many units the shop can actually deliver: supplier stock capped by what our supplier balance can pay for. */
export function buyableStock(supplierStock: number, priceVnd: number, balanceVnd: number | null) {
  const stock = Math.max(0, Math.floor(supplierStock || 0));
  if (balanceVnd == null || !(priceVnd > 0)) return stock;
  return Math.max(0, Math.min(stock, Math.floor(balanceVnd / priceVnd)));
}

/** Live supplier price and buyable stock for one external product; also saves the buyable count for the shop list. */
async function liveStock(admin: any, productId: string, externalId: string) {
  const [list, balance] = await Promise.all([call("ListResource.php"), supplierBalanceVnd()]);
  if (list.status !== "success") return null;
  const item = (list.categories ?? []).flatMap((c: any) => c.accounts ?? []).find((a: any) => String(a.id) === externalId);
  const price = Number(item?.price) || 0;
  const stock = item ? buyableStock(Number(item.amount) || 0, price, balance) : 0;
  await admin.from("shop_products").update({ external_stock: stock }).eq("id", productId);
  return { stock, price, balance };
}

export const MAX_QUANTITY = 50;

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

    // ---- Buyable stock (any signed-in user; never the real supplier count) ----
    if (action === "stock") {
      const productId = String(body.product_id ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(productId)) return json({ stock: 0 }, 400);
      const { data: prod } = await admin.from("shop_products").select("id,external_id,external_stock,is_active").eq("id", productId).single();
      if (!prod?.external_id || !prod.is_active) return json({ stock: 0 });
      const live = await liveStock(admin, prod.id, String(prod.external_id));
      return json({ stock: live ? live.stock : (prod.external_stock ?? 0) });
    }

    // ---- Buy (any signed-in user) ----
    if (action === "buy") {
      const productId = String(body.product_id ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(productId)) return json({ success: false, message: "Sản phẩm không hợp lệ" }, 400);
      const quantity = Math.floor(Number(body.quantity ?? 1));
      if (!(quantity >= 1 && quantity <= MAX_QUANTITY)) return json({ success: false, message: `Số lượng phải từ 1 đến ${MAX_QUANTITY}` });
      const { data: prod } = await admin.from("shop_products").select("id,external_id,price_coins,is_active").eq("id", productId).single();
      if (!prod?.external_id || !prod.is_active) return json({ success: false, message: "Sản phẩm không tồn tại" });
      if (await sandboxEnabled(admin, user.id)) {
        // Staff test mode: nothing is bought from the supplier and no coins or orders change.
        return json({ success: true, sandbox: true, quantity, message: `[Thử nghiệm] Đã giả lập mua ${quantity} sản phẩm, không trừ coin và không mua từ nhà cung cấp.` });
      }
      const { data: prof } = await admin.from("profiles").select("coins").eq("user_id", user.id).single();
      // A coupon discounts the first unit only.
      let first = prod.price_coins;
      if (body.coupon_code) {
        const { data: cc } = await supabase.rpc("check_coupon", { _code: String(body.coupon_code), _price: prod.price_coins });
        if ((cc as any)?.valid) first = (cc as any).final;
      }
      const need = first + prod.price_coins * (quantity - 1);
      if ((prof?.coins ?? 0) < need) return json({ success: false, code: "not_enough_coins", message: `Không đủ coin! Cần ${need} coin` });

      // Codes left from an earlier attempt are sold first, so only the rest is bought from the supplier.
      const { count: leftover } = await admin.from("shop_stock_items").select("id", { count: "exact", head: true }).eq("product_id", prod.id).eq("status", "available");
      const toBuy = Math.max(0, quantity - (leftover ?? 0));
      const outOfStock = (available: number) => json({
        success: false, code: "insufficient_stock", available,
        message: available > 0 ? `Kho hàng không đủ, hiện chỉ còn ${available} sản phẩm. Coin của bạn chưa bị trừ.` : "Kho hàng tạm hết, vui lòng quay lại sau. Coin của bạn chưa bị trừ.",
      });

      if (toBuy > 0) {
        const live = await liveStock(admin, prod.id, String(prod.external_id));
        if (live && live.stock < toBuy) return outOfStock(live.stock + (leftover ?? 0));
        const res = await call("BResource.php", { id: prod.external_id, amount: String(toBuy) });
        if (res.status !== "success") {
          const after = await liveStock(admin, prod.id, String(prod.external_id));
          if (after && after.stock < toBuy) return outOfStock(after.stock + (leftover ?? 0));
          // Không cho người dùng thấy lỗi của website mẹ; báo riêng cho quản trị viên
          const { data: admins } = await admin.from("user_roles").select("user_id").eq("role", "admin");
          if (admins?.length) await admin.from("notifications").insert(admins.map((a: any) => ({
            user_id: a.user_id, type: "error", title: "⚠️ Lỗi mua hàng từ website mẹ",
            message: `Khách mua ${toBuy} sản phẩm thất bại. Website mẹ báo: ${String(res.msg ?? "không rõ").slice(0, 300)}`, link: "/admin/settings",
          })));
          console.error("parent buy failed", res.msg);
          return json({ success: false, message: "Hệ thống đang gặp sự cố máy chủ, vui lòng thử lại sau. Coin của bạn chưa bị trừ." });
        }
        // The supplier normally returns an array, but a single object or string must not crash the purchase.
        const raw = Array.isArray(res.data) ? res.data : res.data == null ? [] : [res.data];
        // Each order may wrap codes in lists[].account; keep only the trimmed code itself.
        const items: string[] = raw.flatMap((d: any) => typeof d === "string" ? [d]
          : Array.isArray(d?.lists) ? d.lists.map((l: any) => typeof l === "string" ? l : l?.account)
          : [d?.account ?? JSON.stringify(d)])
          .map((v: any) => String(v ?? "").trim()).filter(Boolean);
        if (!items.length && !leftover) return json({ success: false, message: "Nhà cung cấp chưa trả mã hợp lệ. Coin của bạn chưa bị trừ." });
        if (items.length) {
          const { error: stockError } = await admin.from("shop_stock_items").insert(items.map((credentials) => ({ product_id: prod.id, credentials, status: "available", note: "shopcloudphone " + (res.trans_id ?? "") })));
          if (stockError) return json({ success: false, message: "Không thể lưu mã đơn hàng. Coin của bạn chưa bị trừ, vui lòng liên hệ hỗ trợ." });
        }
      }

      let sold = 0;
      for (let i = 0; i < quantity; i++) {
        const { data: result, error } = await supabase.rpc("shop_purchase", { _user_id: user.id, _product_id: prod.id, _coupon_code: i === 0 ? (body.coupon_code || null) : null });
        if (error || !(result as any)?.success) {
          // Unsold supplier codes stay as stock, so the next attempt sells them without buying again.
          if (error) console.error("shop_purchase failed", error.message);
          break;
        }
        sold++;
      }
      if (!sold) return json({ success: false, message: "Không hoàn tất được đơn hàng. Coin của bạn chưa bị trừ, vui lòng thử lại." });
      return json({
        success: true, quantity: sold,
        message: sold === quantity ? `Mua thành công ${sold} sản phẩm!` : `Đã mua ${sold}/${quantity} sản phẩm, phần còn lại chưa bị trừ coin.`,
      });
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
      const [list, balance] = await Promise.all([call("ListResource.php"), supplierBalanceVnd()]);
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
            external_stock: buyableStock(Number(a.amount) || 0, price, balance), is_active: true,
          }, { onConflict: "external_id" });
          keptIds.push(String(a.id));
          count++;
        }
      }
      // Ẩn các mặt hàng website mẹ đã lấy trước đây nhưng giờ không còn khớp bộ lọc
      let q = admin.from("shop_products").update({ is_active: false }).not("external_id", "is", null);
      if (keptIds.length) q = q.not("external_id", "in", `(${keptIds.join(",")})`);
      await q;
      return json({ synced: count, skipped, rate, markup, balance });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
