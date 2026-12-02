import { Deno } from "./deno-env";
// Supplier credentials entered in Admin → API Shop; stored in a service-only table.
export const SHOP_SETTING_KEYS = [
  'XCLOUDPHONE_API_TOKEN',
  'XCLOUDPHONE_USERNAME',
  'XCLOUDPHONE_PASSWORD',
  'SHOPCLOUDPHONE_USERNAME',
  'SHOPCLOUDPHONE_PASSWORD',
  'SEPAY_API_KEY',
  'SEPAY_BANK_CODE',
  'SEPAY_ACCOUNT_NUMBER',
  'SEPAY_ACCOUNT_NAME',
] as const;
export type ShopSettingKey = typeof SHOP_SETTING_KEYS[number];

export function isShopSettingKey(key: string): key is ShopSettingKey {
  return (SHOP_SETTING_KEYS as readonly string[]).includes(key);
}

/** Admin-saved value wins; falls back to the project secret of the same name. */
export async function getShopSetting(service: any, key: ShopSettingKey): Promise<string> {
  const { data } = await service.from('shop_api_settings').select('value').eq('key', key).maybeSingle();
  const saved = typeof data?.value === 'string' ? data.value.trim() : '';
  return saved || (Deno.env.get(key) ?? '').trim();
}
