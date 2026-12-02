import { invokeApi } from '@/lib/api';
import { supabase } from '@/integrations/supabase/client';

export async function invokeFn<T = any>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await invokeApi(name, { body });
  if (error) {
    const payload = error.context instanceof Response ? await error.context.json().catch(() => null) : null;
    throw new Error(typeof payload?.error === 'string' ? payload.error : 'Hệ thống đang gặp sự cố, vui lòng thử lại sau');
  }
  return data as T;
}

export const RENTAL_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Đang thuê máy', tone: 'text-yellow-400' },
  awaiting_link: { label: 'Đang tạo link điều khiển', tone: 'text-yellow-400' },
  ready: { label: 'Sẵn sàng', tone: 'text-green-400' },
  failed: { label: 'Lỗi', tone: 'text-red-400' },
  refunded: { label: 'Đã hoàn coin', tone: 'text-muted-foreground' },
};

export function timeLeft(end: string | null, now = Date.now()): string {
  if (!end) return '—';
  const ms = new Date(end).getTime() - now;
  if (ms <= 0) return 'Đã hết hạn';
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
}
