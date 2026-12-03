DROP POLICY IF EXISTS "Users can insert own reviews" ON public.shop_reviews;
CREATE POLICY "Users can insert own reviews" ON public.shop_reviews FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND rating BETWEEN 1 AND 5
  AND EXISTS (
    SELECT 1 FROM public.shop_orders o
    WHERE o.id = order_id AND o.user_id = (select auth.uid()) AND o.product_id = shop_reviews.product_id
  )
);
DROP POLICY IF EXISTS "Users can update own reviews" ON public.shop_reviews;
CREATE POLICY "Users can update own reviews" ON public.shop_reviews FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK (
  (select auth.uid()) = user_id
  AND rating BETWEEN 1 AND 5
  AND EXISTS (
    SELECT 1 FROM public.shop_orders o
    WHERE o.id = order_id AND o.user_id = (select auth.uid()) AND o.product_id = shop_reviews.product_id
  )
);