CREATE OR REPLACE FUNCTION public.sepay_credit(_tx_id bigint, _content text, _amount integer, _payload jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  IF t.status = 'paid' THEN RETURN 'already_paid'; END IF;
  IF t.status NOT IN ('pending', 'cancelled') THEN RETURN 'closed'; END IF;
  IF _amount < t.amount_vnd THEN RETURN 'underpaid'; END IF;
  UPDATE topups SET status='paid', paid_vnd=_amount, sepay_tx_id=_tx_id, paid_at=now() WHERE id=t.id;
  UPDATE sepay_transactions SET topup_id=t.id WHERE id=_tx_id;
  UPDATE profiles SET coins = coins + t.coins WHERE user_id = t.user_id;
  INSERT INTO coin_history (user_id, type, amount) VALUES (t.user_id, 'bonus', t.coins);
  INSERT INTO notifications (user_id, type, title, message, link)
  VALUES (t.user_id, 'info', 'Nạp coin thành công', 'Đã cộng ' || t.coins || ' coin vào ví của bạn.', '/topup');
  RETURN 'credited';
END $function$;
REVOKE EXECUTE ON FUNCTION public.sepay_credit(bigint, text, integer, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sepay_credit(bigint, text, integer, jsonb) TO service_role;