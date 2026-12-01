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
  const clientId = (Deno.env.get('PAYOS_CLIENT_ID') ?? '').trim();
  const checksumKey = (Deno.env.get('PAYOS_CHECKSUM_KEY') ?? '').trim();
  const connectionApiKey = (Deno.env.get('UDC_PAYOS_3_API_KEY') ?? '').trim();
  const lovableApiKey = (Deno.env.get('LOVABLE_API_KEY') ?? '').trim();
  return {
    clientId,
    checksumKey,
    connectionApiKey,
    lovableApiKey,
    ready: Boolean(clientId && checksumKey && connectionApiKey && lovableApiKey),
  };
}

export async function callPayOS(path: string, body: Record<string, unknown>) {
  const config = payOSConfig();
  if (!config.clientId || !config.connectionApiKey || !config.lovableApiKey) {
    throw new Error('PayOS chưa được kết nối đầy đủ.');
  }
  const response = await fetch(`https://connector-gateway.lovable.dev/udc_payos_3${path}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.lovableApiKey}`,
      'X-Connection-Api-Key': config.connectionApiKey,
      'x-client-id': config.clientId,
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
