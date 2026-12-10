export const ACTIVE_ACTIVATION_STATUSES = ['submitted', 'waiting', 'running'] as const;

export function activationState(value: any): string {
  const data = value?.data ?? value;
  if (data?.local_storage || data?.result?.local_storage) return 'completed';
  const state = data?.request_status ?? data?.status;
  if (state === 'processing' || state === 'running') return 'running';
  if (['submitted', 'waiting', 'completed', 'failed'].includes(state)) return state;
  return value?.error ? 'failed' : 'unknown';
}

export function nextActivationState(previous: string | undefined, next: string): string {
  if (previous === 'completed') return 'completed';
  return next;
}

export function deviceSucceeded(value: any): boolean {
  if (!value || value.error || value.success === false) return false;
  // The buy endpoint reports some failures as success:true with an error message.
  if (/l[ỗo]i|error|fail|th[aấ]t b[aạ]i/i.test(String(value.message ?? ''))) return false;
  return value.success === true || value.code === 0 || value.status === 'success';
}

export async function saveActivation(admin: any, details: { userId: string; stockId: string; publicCode: string; action: string; value: any; server?: string }) {
  const { data: previous, error: readError } = await admin.from('ugphone_activations').select('status,device_status,server').eq('stock_item_id', details.stockId).eq('user_id', details.userId).maybeSingle();
  if (readError) throw new Error('Cannot read activation tracking');
  const { data: order } = await admin.from('shop_orders').select('id').eq('stock_item_id', details.stockId).eq('user_id', details.userId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  const data = details.value?.data ?? details.value;
  const isDevice = details.action === 'buy';
  const deviceOk = deviceSucceeded(details.value);
  const position = Number(data?.queue_position ?? data?.position);
  const status = isDevice ? previous?.status ?? (deviceOk ? 'completed' : 'unknown') : nextActivationState(previous?.status, activationState(details.value));
  const deviceStatus = previous?.device_status === 'ready' ? 'ready' : isDevice ? deviceOk ? 'ready' : 'failed' : previous?.device_status ?? null;
  const { error } = await admin.from('ugphone_activations').upsert({
    user_id: details.userId, stock_item_id: details.stockId, order_id: order?.id ?? null,
    public_code: details.publicCode, status,
    queue_position: Number.isInteger(position) && position > 0 ? position : null,
    device_status: deviceStatus,
    server: previous?.device_status === 'ready' ? previous.server : isDevice ? details.server ?? null : previous?.server ?? null,
    last_error: deviceStatus === 'ready' ? null : details.value?.error || status === 'failed' || (isDevice && !deviceOk) ? 'Chưa xử lý thành công. Bạn có thể mô tả lỗi để nhận hỗ trợ.' : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'stock_item_id' });
  if (error) throw new Error('Cannot save activation tracking');
  return { status, device_status: deviceStatus };
}

export function sanitizeActivationDescription(value: string): string {
  return value
    .replace(/\bMR-\d{3}-\d{3}\b/gi, '[mã MR]')
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, '[dữ liệu riêng tư]')
    .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g, '[email]')
    .replace(/((?:password|mật khẩu|token|api[_ ]?key|authorization)\s*[:=]\s*)[^\s,;]+/gi, '$1[ẩn]');
}

export function gatewayFailure(error: unknown): { status: number; message: string } {
  const item = error as { statusCode?: number; responseBody?: string; message?: string };
  const status = item?.statusCode && item.statusCode >= 400 && item.statusCode <= 599 ? item.statusCode : 502;
  let message = 'AI chưa thể xử lý yêu cầu, vui lòng thử lại sau.';
  if (item?.responseBody) {
    try {
      const body = JSON.parse(item.responseBody);
      const upstream = body.message ?? body.error?.message;
      if (typeof upstream === 'string') message = sanitizeActivationDescription(upstream).slice(0, 1200);
    } catch { /* Never expose raw provider responses. */ }
  }
  return { status, message };
}