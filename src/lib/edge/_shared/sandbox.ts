/**
 * Staff-only test mode. When a staff member turns it on for their own account,
 * payment, UGPhone and XCloud actions are simulated: no provider is called,
 * no coins move and no orders, rentals or top-ups are written.
 */
export const SANDBOX_PREF_KEY = 'sandbox_mode';

export async function sandboxEnabled(service: any, userId: string): Promise<boolean> {
  const { data: pref } = await service.from('user_preferences').select('value').eq('user_id', userId).eq('key', SANDBOX_PREF_KEY).maybeSingle();
  if (pref?.value !== true) return false;
  const { data: staff } = await service.rpc('is_staff', { _user_id: userId });
  return staff === true;
}

/** Example login data shaped like a real UGPhone session; it cannot sign in anywhere. */
export const SANDBOX_LOGIN = {
  'UGPHONE-ID': 'sandbox-user',
  'UGPHONE-Token': 'sandbox-token-not-real',
  'UGPHONE-MQTT': '{"sandbox":true}',
  ugPhoneLang: 'vi',
};

const SANDBOX_PROCESSING_MS = 6000;

/** Simulated activation provider. The request id carries its start time so no state is stored. */
export function sandboxUgphone(action: string, alias: string, requestId: string | undefined, server: string | undefined, now = Date.now()): Record<string, unknown> {
  if (action === 'queue') return { sandbox: true, data: { waiting: 0, running: 0, requests: [] } };
  if (action === 'refresh_history') return { sandbox: true, refreshed: 0 };
  if (action === 'lookup') return { sandbox: true, data: { status: 'unused' } };
  if (action === 'redeem') return { sandbox: true, data: { status: 'waiting', queue_position: 1, request_id: `SBX-${now}` } };
  if (action === 'status') {
    const started = Number(String(requestId ?? '').replace(/^SBX-/, ''));
    if (!Number.isFinite(started) || started <= 0) return { sandbox: true, error: 'Yêu cầu không hợp lệ' };
    if (now - started < SANDBOX_PROCESSING_MS) return { sandbox: true, data: { status: 'running', request_id: requestId } };
    return { sandbox: true, data: { status: 'completed', request_id: requestId, local_storage: SANDBOX_LOGIN } };
  }
  if (action === 'buy') {
    if (!server) return { sandbox: true, error: 'Server không hợp lệ' };
    return { sandbox: true, success: true, message: `[Thử nghiệm] Đã giả lập lấy máy ở ${server} cho ${alias}.`, tracking: { status: 'completed', device_status: 'ready' } };
  }
  return { sandbox: true, error: 'Unknown action' };
}

export function sandboxRental(hours: number, now = Date.now()) {
  return {
    id: 'sandbox', status: 'ready', share_url: null, rental_hours: hours,
    end_time: new Date(now + hours * 3600_000).toISOString(), sandbox: true,
  };
}
