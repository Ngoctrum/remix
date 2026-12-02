import { invokeApi } from '@/lib/api';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ActivationRecord {
  id: string; stock_item_id: string; order_id: string | null; public_code: string;
  status: string; queue_position: number | null; device_status: string | null;
  server: string | null; last_error: string | null; created_at: string; updated_at: string;
}

export const activationLabels: Record<string, string> = {
  submitted: 'Đã gửi', waiting: 'Đang chờ', running: 'Đang xử lý', completed: 'Kích hoạt thành công', failed: 'Kích hoạt thất bại', unknown: 'Chưa có kết quả',
};

export function useActivationHistory(enabled = true) {
  const { user } = useAuth();
  const [records, setRecords] = useState<ActivationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [recordsOwner, setRecordsOwner] = useState<string | null>(null);
  const currentOwner = useRef(user?.id);
  currentOwner.current = user?.id;
  const load = useCallback(async () => {
    if (!user) { setRecords([]); setLoading(false); return; }
    const { data, error: readError } = await supabase.from('ugphone_activations').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(200);
    if (currentOwner.current !== user.id) return;
    if (readError) setError('Không thể tải lịch sử kích hoạt');
    else { setRecords(data ?? []); setRecordsOwner(user.id); setError(''); }
    setLoading(false);
  }, [user?.id]);
  const refresh = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    const { error: remoteError } = await invokeApi('ugphone', { body: { action: 'refresh_history' } });
    await load();
    if (remoteError) setError('Chưa cập nhật được trạng thái mới; đang hiển thị lần ghi nhận gần nhất');
    setRefreshing(false);
  }, [user?.id, load]);
  useEffect(() => { void load(); }, [load]);
  const active = records.some(record => ['submitted', 'waiting', 'running'].includes(record.status));
  useEffect(() => {
    if (!enabled || !active || refreshing) return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 10000);
    return () => window.clearInterval(timer);
  }, [enabled, active, refreshing, refresh]);
  return { records: recordsOwner === user?.id ? records : [], loading, refreshing, error, reload: load, refresh };
}