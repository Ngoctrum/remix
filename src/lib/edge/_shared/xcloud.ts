// Pure XCloudPhone helpers (no Deno APIs) so they can be unit-tested.
export const XCLOUD_API = 'https://api.xcloudphone.net';
export const XCLOUD_APP = 'https://app.xcloudphone.net';

export function shareUrl(token: string): string {
  return `${XCLOUD_APP}/share/${encodeURIComponent(token)}`;
}

export function isShareUrl(value: string): boolean {
  return /^https:\/\/app\.xcloudphone\.net\/share\/[A-Za-z0-9_-]{6,}$/.test(value.trim());
}

/** Turn Set-Cookie headers into a Cookie request header (name=value pairs only). */
export function cookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0]?.trim())
    .filter((pair) => pair && pair.includes('='))
    .join('; ');
}

const RENT_MESSAGES: Record<string, string> = {
  INSUFFICIENT_FREE_HOURS: 'Hệ thống tạm hết giờ thuê máy.',
  NO_AVAILABLE_DEVICE: 'Gói này đang hết máy trống.',
  NOT_ENOUGH_DEVICES: 'Gói này đang hết máy trống.',
  PACKAGE_NOT_FOUND: 'Gói máy không còn được bán.',
  PACKAGE_NOT_SUPPORT_FREE_HOURS: 'Gói máy này không thuê được bằng giờ khuyến mãi.',
  MINIMUM_RENTAL_HOURS_NOT_MET: 'Số giờ thuê thấp hơn mức tối thiểu của gói.',
  MAXIMUM_RENTAL_HOURS_NOT_MET: 'Số giờ thuê vượt mức tối đa của gói.',
  MAXIMUM_RENTAL_DEVICES_EXCEEDED: 'Đã đạt số máy tối đa của gói này.',
  SYSTEM_UNDER_MAINTENANCE: 'XCloudPhone đang bảo trì.',
};

export function rentErrorMessage(code: string | null | undefined): string {
  return (code && RENT_MESSAGES[code]) || 'Không thuê được máy lúc này.';
}

/** Extract a business error code from an XCloudPhone error body. */
export function providerCode(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (typeof b['code'] === 'string') return b['code'];
  if (typeof b['message'] === 'string' && /^[A-Z_]{3,}$/.test(b['message'])) return b['message'];
  return null;
}

/** Promotional hours must cover the whole request before any coin is charged. */
export function freeHoursError(balance: unknown, hours: number): string | null {
  const left = Math.floor(Number(balance) || 0);
  if (hours > left) return left > 0 ? `Hệ thống chỉ còn ${left} giờ, không đủ ${hours} giờ. Vui lòng chọn ít giờ hơn.` : 'Hệ thống tạm hết giờ thuê, vui lòng quay lại sau.';
  return null;
}
