CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','staff'))
$$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

-- Security: orders may only be created by the purchase function
DROP POLICY IF EXISTS "Users can insert own orders" ON public.shop_orders;

-- Receipts / top-ups
ALTER TABLE public.topups ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE public.topups ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;
ALTER TABLE public.topups ADD COLUMN IF NOT EXISTS check_count integer NOT NULL DEFAULT 0;
UPDATE public.topups SET expires_at = created_at + interval '15 minutes' WHERE expires_at IS NULL;
ALTER TABLE public.topups ALTER COLUMN expires_at SET DEFAULT now() + interval '15 minutes';
DROP POLICY IF EXISTS "Users read own topups" ON public.topups;
CREATE POLICY "Owners and staff read topups" ON public.topups FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.is_staff((select auth.uid()))));
CREATE INDEX IF NOT EXISTS topups_user_created_idx ON public.topups (user_id, created_at desc);

CREATE TABLE public.payment_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topup_id uuid NOT NULL REFERENCES public.topups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reason text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','rejected')),
  resolution text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_reviews TO authenticated;
GRANT ALL ON public.payment_reviews TO service_role;
ALTER TABLE public.payment_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read payment reviews" ON public.payment_reviews FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.is_staff((select auth.uid()))));
CREATE INDEX payment_reviews_topup_idx ON public.payment_reviews (topup_id);
CREATE INDEX payment_reviews_user_idx ON public.payment_reviews (user_id, created_at desc);
CREATE UNIQUE INDEX payment_reviews_one_open ON public.payment_reviews (topup_id) WHERE status = 'open';

-- Support tickets
CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  category text NOT NULL CHECK (category IN ('cloudphone','xcloud','ugphone','no_connection','account','order','topup','other')),
  title text NOT NULL,
  body text NOT NULL,
  related_ref text,
  attachments text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','auto_checking','waiting_admin','need_info','done','closed')),
  auto_check jsonb NOT NULL DEFAULT '[]'::jsonb,
  locked_ref jsonb,
  first_response_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read tickets" ON public.support_tickets FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.is_staff((select auth.uid()))));
CREATE INDEX support_tickets_user_idx ON public.support_tickets (user_id, created_at desc);
CREATE INDEX support_tickets_status_idx ON public.support_tickets (status, created_at desc);

CREATE TABLE public.ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid,
  sender_role text NOT NULL CHECK (sender_role IN ('user','staff','system')),
  body text NOT NULL,
  attachments text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ticket_messages TO authenticated;
GRANT ALL ON public.ticket_messages TO service_role;
ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and staff read ticket messages" ON public.ticket_messages FOR SELECT TO authenticated
  USING (ticket_id IN (SELECT id FROM public.support_tickets) );
CREATE INDEX ticket_messages_ticket_idx ON public.ticket_messages (ticket_id, created_at);

-- Per-code locks
ALTER TABLE public.shop_stock_items ADD COLUMN IF NOT EXISTS locked_at timestamptz;
ALTER TABLE public.shop_stock_items ADD COLUMN IF NOT EXISTS lock_reason text;
ALTER TABLE public.shop_stock_items ADD COLUMN IF NOT EXISTS lock_prev_status public.shop_stock_status;
ALTER TABLE public.shop_stock_items ADD COLUMN IF NOT EXISTS lock_ticket_id uuid;
ALTER TABLE public.xcloud_rentals ADD COLUMN IF NOT EXISTS locked_at timestamptz;
ALTER TABLE public.xcloud_rentals ADD COLUMN IF NOT EXISTS lock_reason text;
ALTER TABLE public.xcloud_rentals ADD COLUMN IF NOT EXISTS lock_ticket_id uuid;

CREATE OR REPLACE FUNCTION public.block_locked_stock_sale() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.locked_at IS NOT NULL AND NEW.locked_at IS NOT NULL
     AND NEW.status = 'sold' AND OLD.status <> 'sold' THEN
    RAISE EXCEPTION 'Mã này đang tạm khóa để kiểm tra';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER block_locked_stock_sale BEFORE UPDATE ON public.shop_stock_items
  FOR EACH ROW EXECUTE FUNCTION public.block_locked_stock_sale();

-- Ticket attachments bucket policies (bucket created separately)
CREATE POLICY "Users upload own ticket files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ticket-attachments' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners and staff read ticket files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'ticket-attachments' AND ((storage.foldername(name))[1] = (select auth.uid())::text OR (select public.is_staff((select auth.uid())))));