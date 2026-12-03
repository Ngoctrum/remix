DROP POLICY IF EXISTS "Anyone authenticated can view active categories" ON public.shop_categories;
CREATE POLICY "Anyone authenticated can view active categories" ON public.shop_categories FOR SELECT TO authenticated
USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Anyone authenticated can view products" ON public.shop_products;
CREATE POLICY "Anyone authenticated can view products" ON public.shop_products FOR SELECT TO authenticated
USING (
  is_active
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (SELECT 1 FROM public.shop_orders o WHERE o.product_id = shop_products.id AND o.user_id = (select auth.uid()))
);

DROP POLICY IF EXISTS "Anyone authenticated can view reviews" ON public.shop_reviews;
CREATE POLICY "Anyone authenticated can view reviews" ON public.shop_reviews FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (SELECT 1 FROM public.shop_products p WHERE p.id = shop_reviews.product_id AND p.is_active)
);

DROP POLICY IF EXISTS "Authenticated can view active link tasks" ON public.link_tasks;
CREATE POLICY "Authenticated can view active link tasks" ON public.link_tasks FOR SELECT TO authenticated
USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));