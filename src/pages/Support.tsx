import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from '@/lib/router-compat';
import UserLayout from '@/components/UserLayout';
import TicketThread from '@/components/TicketThread';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { LifeBuoy, Loader2, Plus, ArrowLeft } from 'lucide-react';
import { invokeFn } from '@/lib/xcloud';
import { TICKET_CATEGORIES, TICKET_STATUS, Ticket } from '@/lib/support';

async function upload(userId: string, files: File[]) {
  const paths: string[] = [];
  for (const f of files.slice(0, 5)) {
    if (f.size > 5 * 1024 * 1024) throw new Error(`Ảnh ${f.name} lớn hơn 5MB`);
    const path = `${userId}/${crypto.randomUUID()}.${(f.name.split('.').pop() || 'png').replace(/[^\w]/g, '')}`;
    const { error } = await supabase.storage.from('ticket-attachments').upload(path, f, { contentType: f.type });
    if (error) throw new Error('Không tải được ảnh lên');
    paths.push(path);
  }
  return paths;
}

export default function Support() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const selected = params.get('ticket');
  const creating = params.has('new');
  const [form, setForm] = useState({ category: params.get('new') || 'other', title: '', body: '', related_ref: params.get('ref') || '' });
  const [files, setFiles] = useState<File[]>([]);
  const [reply, setReply] = useState('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);

  const tickets = useQuery({
    queryKey: ['tickets', user?.id], enabled: !!user, refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.from('support_tickets').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as Ticket[];
    },
  });
  const create = useMutation({
    mutationFn: async () => invokeFn<{ ticket: Ticket }>('support', { action: 'create_ticket', ...form, category: TICKET_CATEGORIES[form.category] ? form.category : 'other', related_ref: form.related_ref || undefined, attachments: await upload(user!.id, files) }),
    onSuccess: ({ ticket }) => { toast.success(`Đã tạo vé ${ticket.code}`); setFiles([]); qc.invalidateQueries({ queryKey: ['tickets'] }); setParams({ ticket: ticket.id }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const send = useMutation({
    mutationFn: async () => invokeFn('support', { action: 'reply', ticket_id: selected, body: reply, attachments: await upload(user!.id, replyFiles) }),
    onSuccess: () => { setReply(''); setReplyFiles([]); qc.invalidateQueries({ queryKey: ['ticket-messages', selected] }); qc.invalidateQueries({ queryKey: ['tickets'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const ticket = tickets.data?.find((t) => t.id === selected);

  return (
    <UserLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-linear-to-r from-purple-500 to-sakura flex items-center justify-center"><LifeBuoy className="w-5 h-5 text-white" /></div>
            <div className="min-w-0"><h1 className="font-heading text-2xl text-gradient-sakura">HỖ TRỢ</h1><p className="text-xs text-muted-foreground">Hệ thống tự kiểm tra trước, chưa xong mới chuyển nhân viên.</p></div>
          </div>
          {!creating && <Button size="sm" onClick={() => setParams({ new: 'other' })}><Plus className="w-4 h-4 mr-1" />Tạo vé</Button>}
        </div>

        {(creating || selected) && <Button variant="ghost" size="sm" onClick={() => setParams({})}><ArrowLeft className="w-4 h-4 mr-1" />Danh sách vé</Button>}

        {creating ? (
          <form className="glass-card rounded-2xl p-4 sm:p-5 space-y-3" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
            <label className="block text-sm">Loại lỗi
              <select className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {Object.entries(TICKET_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="block text-sm">Tiêu đề<Input className="mt-1" required minLength={3} maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="block text-sm">Mã liên quan (mã nạp NAP…, mã MR-…, không bắt buộc)<Input className="mt-1" maxLength={100} value={form.related_ref} onChange={(e) => setForm({ ...form, related_ref: e.target.value })} /></label>
            <label className="block text-sm">Mô tả lỗi<Textarea className="mt-1" required minLength={5} maxLength={4000} rows={5} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></label>
            <label className="block text-sm">Ảnh lỗi (tối đa 5 ảnh, mỗi ảnh ≤ 5MB)<Input className="mt-1" type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} /></label>
            <Button type="submit" className="w-full" disabled={create.isPending}>{create.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Đang tự kiểm tra...</> : 'Gửi vé'}</Button>
          </form>
        ) : selected ? (
          !ticket ? (tickets.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <p className="text-sm text-muted-foreground">Không tìm thấy vé này.</p>) : (
            <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
              <TicketThread ticket={ticket} />
              {ticket.status !== 'closed' && (
                <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (reply.trim()) send.mutate(); }}>
                  <Textarea rows={3} maxLength={4000} placeholder="Nhập tin nhắn cho nhân viên..." value={reply} onChange={(e) => setReply(e.target.value)} />
                  <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                    <Input type="file" className="min-w-0" accept="image/*" multiple onChange={(e) => setReplyFiles(Array.from(e.target.files ?? []))} />
                    <Button type="submit" disabled={send.isPending || !reply.trim()}>{send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Gửi'}</Button>
                  </div>
                </form>
              )}
            </div>
          )
        ) : (
          <div className="glass-card rounded-2xl p-4 sm:p-5">
            {tickets.isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : tickets.isError ? <p className="text-sm text-destructive">Không tải được vé.</p> : !tickets.data!.length ? <p className="text-sm text-muted-foreground">Bạn chưa có vé hỗ trợ nào.</p> : (
              <div className="space-y-2">
                {tickets.data!.map((t) => (
                  <button key={t.id} type="button" onClick={() => setParams({ ticket: t.id })} className="w-full text-left border-b border-border/40 pb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <span className="min-w-0"><span className="font-mono text-xs text-muted-foreground">{t.code}</span> <span className="block truncate">{t.title}</span></span>
                    <span className="text-xs shrink-0 text-right">{TICKET_STATUS[t.status]}<br /><span className="text-muted-foreground">{new Date(t.created_at).toLocaleDateString('vi-VN')}</span></span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </UserLayout>
  );
}
