export const TICKET_CATEGORIES: Record<string, string> = {
  cloudphone: 'Lỗi Cloud Phone', xcloud: 'Lỗi XCloud', ugphone: 'Lỗi UGPhone', no_connection: 'Không kết nối được',
  account: 'Lỗi tài khoản', order: 'Lỗi đơn hàng', topup: 'Lỗi nạp tiền', other: 'Khác',
};
export const TICKET_STATUS: Record<string, string> = {
  open: 'Mới tạo', auto_checking: 'Đang tự kiểm tra', waiting_admin: 'Chờ nhân viên', need_info: 'Cần thêm thông tin', done: 'Đã xử lý', closed: 'Đã đóng',
};
export type Ticket = {
  id: string; code: string; user_id: string; category: string; title: string; body: string; related_ref: string | null;
  attachments: string[]; status: string; auto_check: { check: string; result: string; ok: boolean }[];
  first_response_at: string | null; resolved_at: string | null; created_at: string; updated_at: string;
};
export type TicketMessage = { id: string; ticket_id: string; sender_role: 'user' | 'staff' | 'system'; body: string; attachments: string[]; created_at: string };

/** Average minutes between creation and the given timestamp field, over tickets that have it. */
export function avgMinutes(tickets: Pick<Ticket, 'created_at' | 'first_response_at' | 'resolved_at'>[], field: 'first_response_at' | 'resolved_at') {
  const done = tickets.filter((t) => t[field]);
  if (!done.length) return null;
  const total = done.reduce((sum, t) => sum + (new Date(t[field]!).getTime() - new Date(t.created_at).getTime()), 0);
  return Math.round(total / done.length / 60000);
}
