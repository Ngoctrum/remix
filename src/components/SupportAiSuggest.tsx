import { useRef, useState } from 'react';
import { Loader2, Sparkles, Square } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const MARK = '## Câu trả lời gợi ý';

export default function SupportAiSuggest({ ticketId, onUse }: { ticketId: string; onUse: (text: string) => void }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const run = async () => {
    setBusy(true); setText('');
    const ctrl = new AbortController(); abort.current = ctrl;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-ai`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ ticket_id: ticketId, note: note || undefined }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || 'Không gọi được AI');
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n'); buf = parts.pop() ?? '';
        for (const p of parts) {
          const ev = /^event: (\w+)/m.exec(p)?.[1]; const data = JSON.parse(/^data: (.*)$/m.exec(p)?.[1] ?? '{}');
          if (ev === 'text') setText((t) => t + data.text);
          if (ev === 'error') toast.error(data.message);
        }
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error((e as Error).message);
    } finally { setBusy(false); abort.current = null; }
  };

  const reply = text.includes(MARK) ? text.split(MARK)[1].trim() : '';

  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium">Gợi ý từ AI</span>
        <Input className="h-8 flex-1 min-w-40" placeholder="Ghi chú thêm cho AI (không bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} disabled={busy} />
        {busy
          ? <Button size="sm" variant="outline" onClick={() => abort.current?.abort()}><Square className="w-3 h-3 mr-1" />Dừng</Button>
          : <Button size="sm" onClick={run}>{text ? 'Gợi ý lại' : 'Đề xuất cách xử lý'}</Button>}
      </div>
      {busy && !text && <p className="text-xs text-muted-foreground flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />AI đang đọc vé...</p>}
      {text && <div className="whitespace-pre-wrap text-sm">{text}</div>}
      {reply && !busy && <Button size="sm" variant="secondary" onClick={() => onUse(reply)}>Dùng câu trả lời gợi ý</Button>}
      <p className="text-[11px] text-muted-foreground">Chỉ là gợi ý — hãy đọc lại trước khi gửi cho khách.</p>
    </div>
  );
}
