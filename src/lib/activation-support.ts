export type SupportEvent = { type: 'text'; text: string } | { type: 'error'; message: string } | { type: 'done' };

export function parseSupportEvent(block: string): SupportEvent | null {
  const lines = block.split(/\r?\n/);
  const event = lines.find(line => line.startsWith('event:'))?.slice(6).trim();
  const source = lines.filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n');
  if (!source) return null;
  try {
    const data = JSON.parse(source);
    if (event === 'text' && typeof data.text === 'string') return { type: 'text', text: data.text };
    if (event === 'error' && typeof data.message === 'string') return { type: 'error', message: data.message };
    if (event === 'done') return { type: 'done' };
  } catch { /* Skip incomplete or invalid events. */ }
  return null;
}

export async function consumeSupportStream(response: Response, onEvent: (event: SupportEvent) => void, signal?: AbortSignal) {
  if (!response.body) throw new Error('Lovable AI không trả về kết quả');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', completed = false;
  const cancel = () => { void reader.cancel(); };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        const event = parseSupportEvent(block);
        if (!event) continue;
        onEvent(event);
        if (event.type === 'done' || event.type === 'error') { completed = true; await reader.cancel(); return; }
      }
      if (done) break;
    }
    if (!completed && !signal?.aborted) throw new Error('Kết nối AI bị ngắt trước khi có kết quả đầy đủ');
  } finally { signal?.removeEventListener('abort', cancel); reader.releaseLock(); }
}