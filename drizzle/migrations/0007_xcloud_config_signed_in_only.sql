REVOKE ALL ON public.xcloud_config FROM anon;
DROP POLICY IF EXISTS "Anyone reads xcloud config" ON public.xcloud_config;
CREATE POLICY "Signed-in users read xcloud config" ON public.xcloud_config FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);