ALTER TABLE public.topups DROP CONSTRAINT topups_status_check;
ALTER TABLE public.topups ADD CONSTRAINT topups_status_check CHECK (status = ANY (ARRAY['pending','paid','cancelled','refunded']));

CREATE OR REPLACE FUNCTION public.admin_topup_adjust(_topup_id uuid, _op text, _amount integer, _coins integer)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.topups%ROWTYPE; bal integer;
BEGIN
  SELECT * INTO t FROM public.topups WHERE id = _topup_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  IF _op = 'credit' THEN
    IF t.status <> 'pending' AND t.status <> 'cancelled' THEN RETURN 'not_pending'; END IF;
    UPDATE public.topups SET status = 'paid', paid_vnd = amount_vnd, paid_at = now() WHERE id = t.id;
    UPDATE public.profiles SET coins = coins + t.coins WHERE user_id = t.user_id;
    INSERT INTO public.coin_history(user_id, type, amount) VALUES (t.user_id, 'bonus', t.coins);
    RETURN 'credited';
  ELSIF _op = 'cancel' THEN
    IF t.status <> 'pending' THEN RETURN 'not_pending'; END IF;
    UPDATE public.topups SET status = 'cancelled' WHERE id = t.id;
    RETURN 'cancelled';
  ELSIF _op = 'edit' THEN
    IF t.status <> 'pending' AND t.status <> 'cancelled' THEN RETURN 'not_pending'; END IF;
    IF _amount IS NULL OR _amount < 5000 OR _coins IS NULL OR _coins <= 0 THEN RETURN 'invalid'; END IF;
    UPDATE public.topups SET amount_vnd = _amount, coins = _coins WHERE id = t.id;
    RETURN 'edited';
  ELSIF _op = 'revoke' THEN
    IF t.status <> 'paid' THEN RETURN 'not_paid'; END IF;
    SELECT coins INTO bal FROM public.profiles WHERE user_id = t.user_id FOR UPDATE;
    IF COALESCE(bal, 0) < t.coins THEN RETURN 'insufficient'; END IF;
    UPDATE public.profiles SET coins = coins - t.coins WHERE user_id = t.user_id;
    INSERT INTO public.coin_history(user_id, type, amount) VALUES (t.user_id, 'spend', t.coins);
    UPDATE public.topups SET status = 'refunded' WHERE id = t.id;
    RETURN 'revoked';
  END IF;
  RETURN 'invalid';
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_topup_adjust(uuid, text, integer, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_topup_adjust(uuid, text, integer, integer) TO service_role;