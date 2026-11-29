CREATE TABLE public.xcloud_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  coins_per_hour integer NOT NULL DEFAULT 1 CHECK (coins_per_hour >= 0),
  package_code text NOT NULL DEFAULT 'XCloudPhone6GB',
  max_hours integer NOT NULL DEFAULT 24 CHECK (max_hours >= 1),
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.xcloud_config TO anon, authenticated;
GRANT SELECT, UPDATE ON public.xcloud_config TO authenticated;
GRANT ALL ON public.xcloud_config TO service_role;
ALTER TABLE public.xcloud_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads xcloud config" ON public.xcloud_config FOR SELECT USING (true);
CREATE POLICY "Admins update xcloud config" ON public.xcloud_config FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.xcloud_config (id) VALUES (true) ON CONFLICT DO NOTHING;

ALTER TABLE public.xcloud_rentals ADD COLUMN IF NOT EXISTS extended_hours integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.xcloud_reserve_hours(_hours integer)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _c RECORD; _cost integer; _coins integer; _id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO _c FROM xcloud_config WHERE id;
  IF _c IS NULL OR NOT _c.is_active THEN RETURN json_build_object('success', false, 'message', 'Dịch vụ thuê Cloud Phone đang tạm dừng'); END IF;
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
  VALUES (_uid, 'Cloud Phone ' || _hours || ' giờ', _c.package_code, _hours, _cost) RETURNING id INTO _id;
  RETURN json_build_object('success', true, 'rental_id', _id);
END $$;
REVOKE ALL ON FUNCTION public.xcloud_reserve_hours(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xcloud_reserve_hours(integer) TO authenticated, service_role;

-- Charge coins for an extension; caller is the edge function acting as the owner.
CREATE OR REPLACE FUNCTION public.xcloud_charge_extend(_rental_id uuid, _hours integer)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _c RECORD; _r RECORD; _cost integer; _coins integer;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO _c FROM xcloud_config WHERE id;
  IF _hours IS NULL OR _hours < 1 OR _hours > _c.max_hours THEN
    RETURN json_build_object('success', false, 'message', 'Số giờ phải từ 1 đến ' || _c.max_hours);
  END IF;
  SELECT * INTO _r FROM xcloud_rentals WHERE id = _rental_id AND user_id = _uid FOR UPDATE;
  IF _r IS NULL OR _r.session_id IS NULL OR _r.status NOT IN ('ready','awaiting_link') THEN
    RETURN json_build_object('success', false, 'message', 'Không gia hạn được máy này');
  END IF;
  IF _r.end_time IS NOT NULL AND _r.end_time < now() THEN
    RETURN json_build_object('success', false, 'message', 'Máy đã hết hạn, vui lòng thuê máy mới');
  END IF;
  _cost := _hours * _c.coins_per_hour;
  SELECT coins INTO _coins FROM profiles WHERE user_id = _uid FOR UPDATE;
  IF coalesce(_coins, 0) < _cost THEN RETURN json_build_object('success', false, 'message', 'Không đủ coin! Cần ' || _cost || ' coin'); END IF;
  UPDATE profiles SET coins = coins - _cost WHERE user_id = _uid;
  IF _cost > 0 THEN INSERT INTO coin_history (user_id, type, amount) VALUES (_uid, 'spend', _cost); END IF;
  RETURN json_build_object('success', true, 'cost', _cost);
END $$;
REVOKE ALL ON FUNCTION public.xcloud_charge_extend(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xcloud_charge_extend(uuid, integer) TO authenticated, service_role;

-- Service-only: return coins when the provider extension fails.
CREATE OR REPLACE FUNCTION public.xcloud_refund_extend(_user_id uuid, _amount integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _amount <= 0 THEN RETURN; END IF;
  UPDATE profiles SET coins = coins + _amount WHERE user_id = _user_id;
  INSERT INTO coin_history (user_id, type, amount) VALUES (_user_id, 'bonus', _amount);
  INSERT INTO notifications (user_id, type, title, message, link)
  VALUES (_user_id, 'info', 'Đã hoàn coin gia hạn', 'Gia hạn Cloud Phone không thành công, đã hoàn ' || _amount || ' coin.', '/xcloud');
END $$;
REVOKE ALL ON FUNCTION public.xcloud_refund_extend(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.xcloud_refund_extend(uuid, integer) TO service_role;