DROP POLICY IF EXISTS "Users can insert own completions" ON public.link_completions;

CREATE OR REPLACE FUNCTION public.refresh_product_rating()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _pid uuid := COALESCE(NEW.product_id, OLD.product_id);
BEGIN
  UPDATE public.shop_products
     SET avg_rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM public.shop_reviews WHERE product_id = _pid), 0)
   WHERE id = _pid;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.refresh_product_rating() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS shop_reviews_refresh_rating ON public.shop_reviews;
CREATE TRIGGER shop_reviews_refresh_rating AFTER INSERT OR UPDATE OR DELETE ON public.shop_reviews
FOR EACH ROW EXECUTE FUNCTION public.refresh_product_rating();