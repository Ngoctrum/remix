-- Top-up crediting rules. Run with the database query tool as one statement.
-- Everything is rolled back: the block always ends by raising DB_TESTS_PASSED,
-- and any broken rule raises FAIL: <rule> instead.
DO $$
DECLARE
  uid uuid; start_coins integer; now_coins integer; t1 uuid; t2 uuid; r text;
  oc1 bigint := 990000000000001; oc2 bigint := 990000000000002;
BEGIN
  SELECT user_id, coins INTO uid, start_coins FROM public.profiles ORDER BY created_at LIMIT 1;
  IF uid IS NULL THEN RAISE EXCEPTION 'FAIL: no profile to test with'; END IF;

  INSERT INTO public.topups(user_id, code, amount_vnd, coins, payos_order_code)
  VALUES (uid, 'NAPTEST01', 8000, 80, oc1) RETURNING id INTO t1;

  -- A real payment credits once; the same payment again is refused.
  r := public.payos_credit(oc1, 'REF1', 8000, '{}'::jsonb);
  IF r <> 'credited' THEN RAISE EXCEPTION 'FAIL: first payment returned %', r; END IF;
  r := public.payos_credit(oc1, 'REF1', 8000, '{}'::jsonb);
  IF r <> 'already_paid' THEN RAISE EXCEPTION 'FAIL: repeat payment returned %', r; END IF;
  SELECT coins INTO now_coins FROM public.profiles WHERE user_id = uid;
  IF now_coins <> start_coins + 80 THEN RAISE EXCEPTION 'FAIL: expected +80 coins once, got %', now_coins - start_coins; END IF;

  -- Staff cannot credit a paid order a second time.
  r := public.admin_topup_adjust(t1, 'credit', NULL, NULL);
  IF r <> 'not_pending' THEN RAISE EXCEPTION 'FAIL: manual credit of paid order returned %', r; END IF;

  -- Editing a pending order changes its amount and coins; paying less than the edited amount is refused.
  INSERT INTO public.topups(user_id, code, amount_vnd, coins, payos_order_code)
  VALUES (uid, 'NAPTEST02', 8000, 80, oc2) RETURNING id INTO t2;
  r := public.admin_topup_adjust(t2, 'edit', 9000, 90);
  IF r <> 'edited' THEN RAISE EXCEPTION 'FAIL: edit returned %', r; END IF;
  IF (SELECT amount_vnd FROM public.topups WHERE id = t2) <> 9000 OR (SELECT coins FROM public.topups WHERE id = t2) <> 90 THEN RAISE EXCEPTION 'FAIL: edit not saved'; END IF;
  r := public.payos_credit(oc2, 'REF2', 8000, '{}'::jsonb);
  IF r <> 'underpaid' THEN RAISE EXCEPTION 'FAIL: underpayment returned %', r; END IF;

  -- A real payment still credits a cancelled order, once.
  r := public.admin_topup_adjust(t2, 'cancel', NULL, NULL);
  IF r <> 'cancelled' THEN RAISE EXCEPTION 'FAIL: cancel returned %', r; END IF;
  r := public.payos_credit(oc2, 'REF3', 9000, '{}'::jsonb);
  IF r <> 'credited' THEN RAISE EXCEPTION 'FAIL: payment on cancelled order returned %', r; END IF;
  SELECT coins INTO now_coins FROM public.profiles WHERE user_id = uid;
  IF now_coins <> start_coins + 170 THEN RAISE EXCEPTION 'FAIL: expected +170 coins, got %', now_coins - start_coins; END IF;

  -- Revoking takes the coins back; a refunded order never credits again.
  r := public.admin_topup_adjust(t2, 'revoke', NULL, NULL);
  IF r NOT IN ('revoked', 'refunded') THEN RAISE EXCEPTION 'FAIL: revoke returned %', r; END IF;
  r := public.payos_credit(oc2, 'REF4', 9000, '{}'::jsonb);
  IF r = 'credited' THEN RAISE EXCEPTION 'FAIL: refunded order was credited again'; END IF;
  SELECT coins INTO now_coins FROM public.profiles WHERE user_id = uid;
  IF now_coins <> start_coins + 80 THEN RAISE EXCEPTION 'FAIL: expected +80 after revoke, got %', now_coins - start_coins; END IF;

  RAISE EXCEPTION 'DB_TESTS_PASSED';
END $$;
