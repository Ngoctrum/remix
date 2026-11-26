REVOKE ALL ON public.ugphone_code_mappings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ugphone_code_mappings TO service_role;