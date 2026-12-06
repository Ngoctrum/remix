UPDATE public.ugphone_code_mappings
SET supplier_code = btrim((supplier_code::jsonb -> 'lists' -> 0 ->> 'account'), E' \r\n\t')
WHERE supplier_code LIKE '{%' AND jsonb_typeof(supplier_code::jsonb -> 'lists') = 'array'
  AND (supplier_code::jsonb -> 'lists' -> 0 ->> 'account') IS NOT NULL;