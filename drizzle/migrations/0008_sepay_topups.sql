CREATE TABLE public.topups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  code text NOT NULL UNIQUE,
  amount_vnd integer NOT NULL CHECK (amount_vnd >= 10000),
  coins integer NOT NULL CHECK (coins > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid')),
  paid_vnd integer,
  sepay_tx_id bigint,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.topups TO authenticated;
GRANT ALL ON public.topups TO service_role;
ALTER TABLE public.topups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own topups" ON public.topups FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX topups_user_idx ON public.topups(user_id, created_at DESC);

CREATE TABLE public.sepay_transactions (
  id bigint PRIMARY KEY,
  content text,
  amount integer NOT NULL,
  topup_id uuid,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.sepay_transactions TO service_role;
ALTER TABLE public.sepay_transactions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.sepay_credit(_tx_id bigint, _content text, _amount integer, _payload jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t topups%ROWTYPE; m text;
BEGIN
  INSERT INTO sepay_transactions(id, content, amount, payload) VALUES (_tx_id, _content, _amount, _payload)
  ON CONFLICT (id) DO NOTHING;
  IF NOT FOUND THEN RETURN 'duplicate'; END IF;
  m := upper(substring(upper(coalesce(_content,'')) from 'NAP[ ]?[A-Z0-9]{6}'));
  IF m IS NULL THEN RETURN 'no_code'; END IF;
  m := replace(m, ' ', '');
  SELECT * INTO t FROM topups WHERE code = m FOR UPDATE;
  IF NOT FOUND THEN RETURN 'unknown_code'; END IF;
  IF t.status <> 'pending' THEN RETURN 'already_paid'; END IF;
  IF _amount < t.amount_vnd THEN RETURN 'underpaid'; END IF;
  UPDATE topups SET status='paid', paid_vnd=_amount, sepay_tx_id=_tx_id, paid_at=now() WHERE id=t.id;
  UPDATE sepay_transactions SET topup_id=t.id WHERE id=_tx_id;
  UPDATE profiles SET coins = coins + t.coins WHERE user_id = t.user_id;
  INSERT INTO coin_history (user_id, type, amount) VALUES (t.user_id, 'bonus', t.coins);
  INSERT INTO notifications (user_id, type, title, message, link)
  VALUES (t.user_id, 'info', 'Nạp coin thành công', 'Đã cộng ' || t.coins || ' coin vào ví của bạn.', '/topup');
  RETURN 'credited';
END $$;
REVOKE ALL ON FUNCTION public.sepay_credit(bigint, text, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sepay_credit(bigint, text, integer, jsonb) TO service_role;