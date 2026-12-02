import { invokeApi } from '@/lib/api';
import { useEffect, useRef, useState } from 'react';
import { Sparkles, Square } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { consumeSupportStream } from '@/lib/activation-support';

export default function ActivationAssistance({ activationId, publicCode }: { activationId?: string; publicCode?: string }) {
  const [description, setDescription] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true); setAnswer(''); setError('');
    try {
      const { data, error: invokeError } = await invokeApi('activation-assistance', { body: { description: description.trim(), ...(activationId ? { activation_id: activationId } : {}) }, signal: abort.signal });
      if (invokeError) {
        let message = 'Không thể kết nối Lovable AI';
        const response = invokeError.context;
        if (response instanceof Response) {
          const payload = await response.json().catch(() => null);
          if (typeof payload?.error === 'string') message = payload.error;
        }
        throw new Error(message);
      }
      if (!(data instanceof Response)) throw new Error('Lovable AI không trả về kết quả');
      await consumeSupportStream(data, item => {
        if (item.type === 'text') setAnswer(current => current + item.text);
        if (item.type === 'error') { setError(item.message); setAnswer(''); }
      }, abort.signal);
    } catch (failure) {
      if (!abort.signal.aborted) setError(failure instanceof Error ? failure.message : 'Không thể kết nối Lovable AI');
    } finally { if (abort.signal.aborted) setError('Đã dừng yêu cầu'); setBusy(false); controller.current = null; }
  };

  return <section className="py-4 space-y-4">
    <h2 className="font-heading flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />HỖ TRỢ LỖI KÍCH HOẠT</h2>
    {publicCode && <p className="font-mono text-sm">{publicCode}</p>}
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="activation-error-description" className="text-sm font-medium">Mô tả lỗi</label>
      <Textarea id="activation-error-description" value={description} onChange={event => setDescription(event.target.value)} rows={5} minLength={10} maxLength={4000} required disabled={busy} />
      <div className="flex flex-wrap items-center gap-2"><Button type="submit" disabled={busy || description.trim().length < 10}><Sparkles className="w-4 h-4 mr-2" />{busy ? 'Đang phân tích…' : 'Đề xuất hướng xử lý'}</Button>{busy && <Button type="button" variant="outline" size="icon" title="Dừng phân tích" aria-label="Dừng phân tích" onClick={() => controller.current?.abort()}><Square className="w-4 h-4" /></Button>}</div>
      <p className="text-xs text-muted-foreground">Gợi ý từ Lovable AI chỉ mang tính tham khảo. Mỗi lượt có thể sử dụng credit AI.</p>
    </form>
    {error && <p role="alert" className="text-sm text-destructive break-words">{error}</p>}
    {answer && <div role="status" aria-label="Gợi ý xử lý" className="border-t border-border pt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">{answer}</div>}
  </section>;
}