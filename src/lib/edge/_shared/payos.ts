export type PayOSData = Record<string, unknown>;

export function sortObjectByKey(value: PayOSData): PayOSData {
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
}

export function payOSSignatureData(value: PayOSData): string {
  return Object.entries(sortObjectByKey(value))
    .filter(([, item]) => item !== undefined)
    .map(([key, item]) => {
      let normalized = item;
      if (Array.isArray(normalized)) {
        normalized = JSON.stringify(normalized.map((entry) =>
          entry && typeof entry === 'object' && !Array.isArray(entry)
            ? sortObjectByKey(entry as PayOSData)
            : entry
        ));
      }
      if (normalized === null || normalized === undefined || normalized === 'undefined' || normalized === 'null') normalized = '';
      return `${key}=${String(normalized)}`;
    })
    .join('&');
}

export async function hmacSHA256(value: string, checksumKey: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(checksumKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

export async function verifyPayOSSignature(data: PayOSData, signature: string, checksumKey: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = await hmacSHA256(payOSSignatureData(data), checksumKey);
  return safeEqual(expected.toLowerCase(), signature.toLowerCase());
}

export function paymentRequestSignatureData(input: {
  amount: number;
  cancelUrl: string;
  description: string;
  orderCode: number;
  returnUrl: string;
}): string {
  return `amount=${input.amount}&cancelUrl=${input.cancelUrl}&description=${input.description}&orderCode=${input.orderCode}&returnUrl=${input.returnUrl}`;
}

export function payOSConfig() {
  const denoEnv = (globalThis as { Deno?: { env: { get(name: string): string | undefined } } }).Deno?.env;
  const env = { get: (name: string) => (typeof process !== 'undefined' ? process.env[name] : undefined) || denoEnv?.get(name) };
  const clientId = (env?.get('PAYOS_CLIENT_ID') ?? '').trim();
  const apiKey = (env?.get('PAYOS_API_KEY') ?? '').trim();
  const checksumKey = (env?.get('PAYOS_CHECKSUM_KEY') ?? '').trim();
  return {
    clientId,
    apiKey,
    checksumKey,
    ready: Boolean(clientId && apiKey && checksumKey),
  };
}

export async function callPayOS(path: string, body: Record<string, unknown>) {
  const config = payOSConfig();
  if (!config.clientId || !config.apiKey) {
    throw new Error('PayOS chưa được kết nối đầy đủ.');
  }
  const response = await fetch(`https://api-merchant.payos.vn${path}`, {
    method: 'POST',
    headers: {
      'x-client-id': config.clientId,
      'x-api-key': config.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const responseBody = await response.text();
  if (!response.ok) throw new Error(`PayOS [${response.status}]: ${responseBody}`);
  const parsed = JSON.parse(responseBody);
  if (parsed.code !== '00') throw new Error(`PayOS: ${parsed.desc || 'Không tạo được thanh toán.'}`);
  return parsed;
}

export async function getPayOSPayment(orderCode: number) {
  const config = payOSConfig();
  if (!config.clientId || !config.apiKey) throw new Error('PayOS chưa được kết nối đầy đủ.');
  const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
    headers: { 'x-client-id': config.clientId, 'x-api-key': config.apiKey },
  });
  const parsed = await response.json().catch(() => null);
  if (!response.ok || parsed?.code !== '00') throw new Error('PayOS không trả lời, vui lòng thử lại sau.');
  return parsed.data as { status: string; amount: number; amountPaid: number; transactions?: { reference?: string }[] };
}
