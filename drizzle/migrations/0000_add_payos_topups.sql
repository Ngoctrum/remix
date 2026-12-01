ALTER TABLE public.topups
  ADD COLUMN IF NOT EXISTS payos_order_code bigint,
  ADD COLUMN IF NOT EXISTS payos_payment_link_id text,
  ADD COLUMN IF NOT EXISTS checkout_url text;

CREATE UNIQUE INDEX IF NOT EXISTS topups_payos_order_code_key
  ON public.topups (payos_order_code) WHERE payos_order_code IS NOT NULL;

CREATE TABLE public.payos_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code bigint NOT NULL UNIQUE,
  reference text,
  amount integer NOT NULL,
  topup_id uuid REFERENCES public.topups(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.payos_transactions TO service_role;
ALTER TABLE public.payos_transactions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.payos_credit(
  _order_code bigint,
  _reference text,
  _amount integer,
  _payload jsonb
) RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE t public.topups%ROWTYPE;
BEGIN
  INSERT INTO public.payos_transactions(order_code, reference, amount, payload)
  VALUES (_order_code, _reference, _amount, _payload)
  ON CONFLICT (order_code) DO NOTHING;
  IF NOT FOUND THEN RETURN 'duplicate'; END IF;

  SELECT * INTO t FROM public.topups WHERE payos_order_code = _order_code FOR UPDATE;
  IF NOT FOUND THEN RETURN 'unknown_order'; END IF;
  IF t.status <> 'pending' THEN RETURN 'already_paid'; END IF;
  IF _amount < t.amount_vnd THEN RETURN 'underpaid'; END IF;

  UPDATE public.topups
  SET status = 'paid', paid_vnd = _amount, paid_at = now()
  WHERE id = t.id;
  UPDATE public.payos_transactions SET topup_id = t.id WHERE order_code = _order_code;
  UPDATE public.profiles SET coins = coins + t.coins WHERE user_id = t.user_id;
  INSERT INTO public.coin_history(user_id, type, amount) VALUES (t.user_id, 'bonus', t.coins);
  INSERT INTO public.notifications(user_id, type, title, message, link)
  VALUES (t.user_id, 'info', 'Nạp coin thành công', 'PayOS đã xác nhận thanh toán. Đã cộng ' || t.coins || ' coin vào ví của bạn.', '/topup');
  RETURN 'credited';
END;
$$;

REVOKE ALL ON FUNCTION public.payos_credit(bigint, text, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.payos_credit(bigint, text, integer, jsonb) TO service_role;