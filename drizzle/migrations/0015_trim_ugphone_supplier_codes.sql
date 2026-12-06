CREATE OR REPLACE FUNCTION public.wrap_ugphone_stock()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE alias text; existing text; attempt integer;
BEGIN
 IF TG_OP = 'UPDATE' AND OLD.status = 'sold' THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.shop_products WHERE id = NEW.product_id AND regexp_replace(lower(name), '[^a-z0-9]', '', 'g') LIKE '%ugphone%') THEN RETURN NEW; END IF;
 NEW.credentials := btrim(NEW.credentials, E' \r\n\t');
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
END $function$;