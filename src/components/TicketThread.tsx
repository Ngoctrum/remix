import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TICKET_CATEGORIES, TICKET_STATUS, Ticket, TicketMessage } from '@/lib/support';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

function Attachments({ paths }: { paths: string[] }) {
  const urls = useQuery({
    queryKey: ['ticket-files', paths], enabled: paths.length > 0,
    queryFn: async () => {
      const { data } = await supabase.storage.from('ticket-attachments').createSignedUrls(paths, 3600);
      return (data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[];
    },
  });
  if (!paths.length) return null;
  return <div className="flex flex-wrap gap-2 mt-2">{urls.data?.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Ảnh đính kèm" className="w-20 h-20 object-cover rounded-lg border border-border" /></a>)}</div>;
}

export default function TicketThread({ ticket }: { ticket: Ticket }) {
  const messages = useQuery({
    queryKey: ['ticket-messages', ticket.id], refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase.from('ticket_messages').select('*').eq('ticket_id', ticket.id).order('created_at');
      if (error) throw error;
      return data as TicketMessage[];
    },
  });
  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs text-muted-foreground break-words">{ticket.code} · {TICKET_CATEGORIES[ticket.category]} · {TICKET_STATUS[ticket.status]}{ticket.related_ref ? ` · ${ticket.related_ref}` : ''}</p>
        <h3 className="font-heading text-lg break-words">{ticket.title}</h3>
        <p className="text-sm whitespace-pre-wrap break-words">{ticket.body}</p>
        <Attachments paths={ticket.attachments} />
      </div>
      {ticket.auto_check?.length > 0 && (
        <div className="rounded-xl border border-border/60 p-3 text-sm space-y-1">
          <p className="font-semibold">Kết quả tự kiểm tra</p>
          {ticket.auto_check.map((c, i) => (
            <p key={i} className="flex gap-2">{c.ok ? <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />}<span className="min-w-0 break-words"><b>{c.check}:</b> {c.result}</span></p>
          ))}
        </div>
      )}
      {messages.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : messages.isError ? <p className="text-sm text-destructive">Không tải được tin nhắn.</p> : (
        <div className="space-y-2">
          {messages.data!.map((m) => (
            <div key={m.id} className={`rounded-xl p-3 text-sm ${m.sender_role === 'user' ? 'bg-primary/10 ml-3 sm:ml-6' : m.sender_role === 'staff' ? 'bg-secondary mr-3 sm:mr-6' : 'bg-muted/40'}`}>
              <p className="text-xs text-muted-foreground mb-1">{m.sender_role === 'user' ? 'Khách hàng' : m.sender_role === 'staff' ? 'Nhân viên hỗ trợ' : 'Hệ thống'} · {new Date(m.created_at).toLocaleString('vi-VN')}</p>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <Attachments paths={m.attachments} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
