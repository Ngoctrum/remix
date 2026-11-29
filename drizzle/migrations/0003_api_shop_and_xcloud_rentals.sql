CREATE TABLE public.shop_api_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.shop_api_settings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.shop_api_settings TO service_role;
ALTER TABLE public.shop_api_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.xcloud_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  package_code text NOT NULL,
  rental_hours integer NOT NULL CHECK (rental_hours BETWEEN 1 AND 10000),
  price_coins integer NOT NULL CHECK (price_coins >= 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.xcloud_plans TO authenticated;
GRANT ALL ON public.xcloud_plans TO service_role;
ALTER TABLE public.xcloud_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read active plans" ON public.xcloud_plans FOR SELECT TO authenticated USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage plans" ON public.xcloud_plans FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.xcloud_rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_id uuid REFERENCES public.xcloud_plans(id) ON DELETE SET NULL,
  plan_name text NOT NULL,
  package_code text NOT NULL,
  rental_hours integer NOT NULL,
  coins_paid integer NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','awaiting_link','ready','failed','refunded')),
  session_id uuid,
  device_id uuid,
  device_model text,
  share_url text,
  end_time timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX xcloud_rentals_user_idx ON public.xcloud_rentals (user_id, created_at DESC);
CREATE INDEX xcloud_rentals_plan_idx ON public.xcloud_rentals (plan_id);
GRANT SELECT ON public.xcloud_rentals TO authenticated;
GRANT ALL ON public.xcloud_rentals TO service_role;
ALTER TABLE public.xcloud_rentals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read rentals" ON public.xcloud_rentals FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.xcloud_reserve(_plan_id uuid)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _plan RECORD; _coins integer; _id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO _plan FROM xcloud_plans WHERE id = _plan_id AND is_active;
  IF _plan IS NULL THEN RETURN json_build_object('success', false, 'message', 'Gói thuê không tồn tại hoặc đã ngừng bán'); END IF;
  IF EXISTS (SELECT 1 FROM xcloud_rentals WHERE user_id = _uid AND status = 'pending') THEN
    RETURN json_build_object('success', false, 'message', 'Bạn đang có một lượt thuê đang xử lý, vui lòng đợi.');
  END IF;
  SELECT coins INTO _coins FROM profiles WHERE user_id = _uid FOR UPDATE;
  IF coalesce(_coins, 0) < _plan.price_coins THEN
    RETURN json_build_object('success', false, 'message', 'Không đủ coin! Cần ' || _plan.price_coins || ' coin');
  END IF;
  UPDATE profiles SET coins = coins - _plan.price_coins WHERE user_id = _uid;
  INSERT INTO coin_history (user_id, type, amount) VALUES (_uid, 'spend', _plan.price_coins);
  INSERT INTO xcloud_rentals (user_id, plan_id, plan_name, package_code, rental_hours, coins_paid)
  VALUES (_uid, _plan.id, _plan.name, _plan.package_code, _plan.rental_hours, _plan.price_coins) RETURNING id INTO _id;
  RETURN json_build_object('success', true, 'rental_id', _id);
END $$;
REVOKE ALL ON FUNCTION public.xcloud_reserve(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xcloud_reserve(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.xcloud_refund(_rental_id uuid, _reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _r RECORD;
BEGIN
  SELECT * INTO _r FROM xcloud_rentals WHERE id = _rental_id FOR UPDATE;
  IF _r IS NULL OR _r.status NOT IN ('pending','failed') THEN RETURN false; END IF;
  UPDATE profiles SET coins = coins + _r.coins_paid WHERE user_id = _r.user_id;
  IF _r.coins_paid > 0 THEN INSERT INTO coin_history (user_id, type, amount) VALUES (_r.user_id, 'bonus', _r.coins_paid); END IF;
  UPDATE xcloud_rentals SET status = 'refunded', last_error = left(_reason, 300), updated_at = now() WHERE id = _rental_id;
  INSERT INTO notifications (user_id, type, title, message, link)
  VALUES (_r.user_id, 'info', 'Đã hoàn coin thuê máy', 'Thuê máy "' || _r.plan_name || '" không thành công, đã hoàn ' || _r.coins_paid || ' coin.', '/xcloud');
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.xcloud_refund(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.xcloud_refund(uuid, text) TO service_role;