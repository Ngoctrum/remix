CREATE OR REPLACE FUNCTION public.shop_purchase(_user_id uuid, _product_id uuid, _coupon_code text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _product RECORD;
  _stock_id UUID;
  _coupon_id UUID;
  _coupon RECORD;
  _final_price INTEGER;
  _user_coins INTEGER;
  _discount INTEGER := 0;
  _order_id UUID;
  _warranty_end TIMESTAMPTZ;
BEGIN
  IF auth.uid() IS NULL OR (_user_id <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  SELECT * INTO _product FROM shop_products WHERE id = _product_id AND is_active = true;
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'message', 'Sản phẩm không tồn tại hoặc đã ngừng bán');
  END IF;

  IF _product.flash_sale_until IS NOT NULL AND _product.flash_sale_until > now() AND _product.flash_sale_price_coins IS NOT NULL THEN
    _final_price := _product.flash_sale_price_coins;
  ELSE
    _final_price := _product.price_coins;
  END IF;

  IF _product.discount_percent > 0 THEN
    _final_price := _final_price - (_final_price * _product.discount_percent / 100);
  END IF;

  IF _coupon_code IS NOT NULL AND _coupon_code <> '' THEN
    SELECT * INTO _coupon FROM shop_coupons
    WHERE code = upper(_coupon_code) AND is_active = true
      AND (expires_at IS NULL OR expires_at > now())
      AND used_count < max_uses;
    IF FOUND AND _final_price >= COALESCE(_coupon.min_order_coins, 0) THEN
      _coupon_id := _coupon.id;
      IF COALESCE(_coupon.discount_percent, 0) > 0 THEN
        _discount := _final_price * _coupon.discount_percent / 100;
      END IF;
      IF COALESCE(_coupon.discount_coins, 0) > 0 THEN
        _discount := _discount + _coupon.discount_coins;
      END IF;
      _final_price := GREATEST(_final_price - _discount, 0);
    END IF;
  END IF;

  SELECT coins INTO _user_coins FROM profiles WHERE user_id = _user_id FOR UPDATE;
  IF COALESCE(_user_coins, 0) < _final_price THEN
    RETURN json_build_object('success', false, 'message', 'Không đủ coin! Cần ' || _final_price || ' coin');
  END IF;

  IF _product.type IN ('account', 'code') THEN
    SELECT id INTO _stock_id FROM shop_stock_items
    WHERE product_id = _product_id AND status = 'available'
    ORDER BY created_at ASC LIMIT 1 FOR UPDATE SKIP LOCKED;
    IF _stock_id IS NULL THEN
      RETURN json_build_object('success', false, 'message', 'Sản phẩm đã hết hàng');
    END IF;
  END IF;

  IF _coupon_id IS NOT NULL THEN
    UPDATE shop_coupons SET used_count = used_count + 1 WHERE id = _coupon_id;
  END IF;

  IF _product.warranty_days > 0 THEN
    _warranty_end := now() + (_product.warranty_days || ' days')::interval;
  END IF;

  UPDATE profiles SET coins = coins - _final_price WHERE user_id = _user_id;
  INSERT INTO coin_history (user_id, type, amount) VALUES (_user_id, 'spend', _final_price);

  INSERT INTO shop_orders (user_id, product_id, stock_item_id, payment_type, coins_paid, coupon_id, discount_amount, status, warranty_expires_at)
  VALUES (_user_id, _product_id, _stock_id, 'coin', _final_price, _coupon_id, _discount, 'completed', _warranty_end)
  RETURNING id INTO _order_id;

  IF _stock_id IS NOT NULL THEN
    UPDATE shop_stock_items SET status = 'sold', sold_to = _user_id, sold_at = now() WHERE id = _stock_id;
  END IF;

  UPDATE shop_products SET total_sold = total_sold + 1 WHERE id = _product_id;

  INSERT INTO notifications (user_id, type, title, message, link)
  VALUES (_user_id, 'success', 'Mua hàng thành công! 🛒', 'Bạn đã mua "' || _product.name || '" với ' || _final_price || ' coin.', '/shop/orders');

  RETURN json_build_object(
    'success', true,
    'message', 'Mua hàng thành công!',
    'order_id', _order_id,
    'coins_paid', _final_price,
    'credentials', CASE WHEN _stock_id IS NOT NULL THEN (SELECT credentials FROM public.shop_stock_items WHERE id = _stock_id) ELSE NULL END
  );
END;
$function$;