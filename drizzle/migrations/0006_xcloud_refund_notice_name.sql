CREATE OR REPLACE FUNCTION public.xcloud_refund_extend(_user_id uuid, _amount integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _amount <= 0 THEN RETURN; END IF;
  UPDATE profiles SET coins = coins + _amount WHERE user_id = _user_id;
  INSERT INTO coin_history (user_id, type, amount) VALUES (_user_id, 'bonus', _amount);
  INSERT INTO notifications (user_id, type, title, message, link)
  VALUES (_user_id, 'info', 'Đã hoàn coin gia hạn', 'Gia hạn XCloud Phone không thành công, đã hoàn ' || _amount || ' coin.', '/xcloud');
END $$;