CREATE OR REPLACE FUNCTION public.payos_credit(_order_code bigint, _reference text, _amount integer, _payload jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE t public.topups%ROWTYPE;
BEGIN
  SELECT * INTO t FROM public.topups WHERE payos_order_code = _order_code FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.payos_transactions(order_code, reference, amount, payload)
    VALUES (_order_code, _reference, _amount, _payload)
    ON CONFLICT (order_code) DO NOTHING;
    RETURN 'unknown_order';
  END IF;
  IF t.status = 'paid' THEN RETURN 'already_paid'; END IF;
  IF t.status NOT IN ('pending', 'cancelled', 'expired') THEN RETURN 'closed'; END IF;
  IF _amount < t.amount_vnd THEN RETURN 'underpaid'; END IF;

  INSERT INTO public.payos_transactions(order_code, reference, amount, payload)
  VALUES (_order_code, _reference, _amount, _payload)
  ON CONFLICT (order_code) DO NOTHING;
  IF NOT FOUND THEN RETURN 'duplicate'; END IF;

  UPDATE public.topups
  SET status = 'paid', paid_vnd = _amount, paid_at = now()
  WHERE id = t.id;
  UPDATE public.payos_transactions SET topup_id = t.id WHERE order_code = _order_code;
  UPDATE public.profiles SET coins = coins + t.coins WHERE user_id = t.user_id;
  INSERT INTO public.coin_history(user_id, type, amount) VALUES (t.user_id, 'bonus', t.coins);
  INSERT INTO public.notifications(user_id, type, title, message, link)
  VALUES (t.user_id, 'info', 'Nạp coin thành công', 'Tiền đã về. Đã cộng ' || t.coins || ' coin vào ví của bạn.', '/topup');
  RETURN 'credited';
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.payos_credit(bigint, text, integer, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.payos_credit(bigint, text, integer, jsonb) TO service_role;