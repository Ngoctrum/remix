-- Run through the trusted database query tool. Test fixtures are rolled back.
DO $$
DECLARE product uuid; stock uuid; alias text; original text := 'TEST-SUPPLIER-CODE-NOT-REDEEMABLE';
BEGIN
  BEGIN
    INSERT INTO public.shop_products(name,type,price_coins) VALUES ('Ugphone integration test','code',0) RETURNING id INTO product;
    INSERT INTO public.shop_stock_items(product_id,credentials,status) VALUES(product,original,'available') RETURNING id,credentials INTO stock,alias;
    IF alias !~ '^MR-[0-9]{3}-[0-9]{3}$' OR alias = original THEN RAISE EXCEPTION 'Invalid public code'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.ugphone_code_mappings WHERE stock_item_id=stock AND public_code=alias AND supplier_code=original) THEN RAISE EXCEPTION 'Missing private mapping'; END IF;
    UPDATE public.shop_stock_items SET status='sold' WHERE id=stock;
    IF (SELECT credentials FROM public.shop_stock_items WHERE id=stock) <> alias THEN RAISE EXCEPTION 'Sale changed public code'; END IF;
    IF has_table_privilege('authenticated','public.ugphone_code_mappings','SELECT') THEN RAISE EXCEPTION 'Buyer can read supplier mappings'; END IF;
    RAISE SQLSTATE 'Z0001' USING MESSAGE='Rollback successful test fixtures';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
  END;
END $$;