CREATE TABLE public.ugphone_code_mappings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 stock_item_id uuid NOT NULL UNIQUE REFERENCES public.shop_stock_items(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
 public_code text NOT NULL UNIQUE,
 supplier_code text NOT NULL,
 request_id text,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ugphone_code_mappings TO service_role;
ALTER TABLE public.ugphone_code_mappings ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.wrap_ugphone_stock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE alias text; existing text; attempt integer;
BEGIN
 IF TG_OP = 'UPDATE' AND OLD.status = 'sold' THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.shop_products WHERE id = NEW.product_id AND regexp_replace(lower(name), '[^a-z0-9]', '', 'g') LIKE '%ugphone%') THEN RETURN NEW; END IF;
 SELECT public_code INTO existing FROM public.ugphone_code_mappings WHERE stock_item_id = NEW.id;
 IF existing IS NOT NULL THEN
   IF NEW.credentials <> existing THEN UPDATE public.ugphone_code_mappings SET supplier_code = NEW.credentials WHERE stock_item_id = NEW.id; END IF;
   NEW.credentials := existing; RETURN NEW;
 END IF;
 IF NEW.credentials ~ '^MR-[0-9]{3}-[0-9]{3}$' THEN RAISE EXCEPTION 'Supplier code required'; END IF;
 FOR attempt IN 1..100 LOOP
   alias := 'MR-' || (100 + floor(random()*900)::integer)::text || '-' || (100 + floor(random()*900)::integer)::text;
   BEGIN
     INSERT INTO public.ugphone_code_mappings(stock_item_id,public_code,supplier_code) VALUES (NEW.id,alias,NEW.credentials);
     NEW.credentials := alias; RETURN NEW;
   EXCEPTION WHEN unique_violation THEN NULL;
   END;
 END LOOP;
 RAISE EXCEPTION 'Unable to allocate activation code';
END $$;
REVOKE ALL ON FUNCTION public.wrap_ugphone_stock() FROM PUBLIC;
CREATE TRIGGER wrap_ugphone_stock BEFORE INSERT OR UPDATE OF credentials, status ON public.shop_stock_items FOR EACH ROW EXECUTE FUNCTION public.wrap_ugphone_stock();
DO $$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef(oid) INTO definition FROM pg_proc WHERE oid = 'public.shop_purchase(uuid,uuid,text)'::regprocedure;
 IF position('_stock.credentials' in definition) = 0 THEN RAISE EXCEPTION 'Unexpected purchase function'; END IF;
 EXECUTE replace(definition, '_stock.credentials', '(SELECT credentials FROM public.shop_stock_items WHERE id = _stock.id)');
END $$;