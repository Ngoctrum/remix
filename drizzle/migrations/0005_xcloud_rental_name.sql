CREATE OR REPLACE FUNCTION public.xcloud_reserve_hours(_hours integer)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _c RECORD; _cost integer; _coins integer; _id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO _c FROM xcloud_config WHERE id;
  IF _c IS NULL OR NOT _c.is_active THEN RETURN json_build_object('success', false, 'message', 'Dịch vụ thuê XCloud Phone đang tạm dừng'); END IF;
  IF _hours IS NULL OR _hours < 1 OR _hours > _c.max_hours THEN
    RETURN json_build_object('success', false, 'message', 'Số giờ phải từ 1 đến ' || _c.max_hours);
  END IF;
  IF EXISTS (SELECT 1 FROM xcloud_rentals WHERE user_id = _uid AND status = 'pending') THEN
    RETURN json_build_object('success', false, 'message', 'Bạn đang có một lượt thuê đang xử lý, vui lòng đợi.');
  END IF;
  _cost := _hours * _c.coins_per_hour;
  SELECT coins INTO _coins FROM profiles WHERE user_id = _uid FOR UPDATE;
  IF coalesce(_coins, 0) < _cost THEN RETURN json_build_object('success', false, 'message', 'Không đủ coin! Cần ' || _cost || ' coin'); END IF;
  UPDATE profiles SET coins = coins - _cost WHERE user_id = _uid;
  IF _cost > 0 THEN INSERT INTO coin_history (user_id, type, amount) VALUES (_uid, 'spend', _cost); END IF;
  INSERT INTO xcloud_rentals (user_id, plan_name, package_code, rental_hours, coins_paid)
  VALUES (_uid, 'XCloud Phone ' || _hours || ' giờ', _c.package_code, _hours, _cost) RETURNING id INTO _id;
  RETURN json_build_object('success', true, 'rental_id', _id);
END $$;