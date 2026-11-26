CREATE TABLE public.ugphone_activations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 stock_item_id uuid NOT NULL UNIQUE REFERENCES public.shop_stock_items(id) ON DELETE CASCADE,
 order_id uuid REFERENCES public.shop_orders(id),
 public_code text NOT NULL,
 status text NOT NULL DEFAULT 'submitted',
 queue_position integer,
 device_status text,
 server text,
 last_error text,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.ugphone_activations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.ugphone_activations TO authenticated;
GRANT ALL ON public.ugphone_activations TO service_role;
ALTER TABLE public.ugphone_activations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own activation history" ON public.ugphone_activations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX ugphone_activations_owner_time ON public.ugphone_activations(user_id,created_at DESC);
CREATE TABLE public.activation_ai_access_state (
 feature text PRIMARY KEY,
 http_status integer NOT NULL,
 reason text NOT NULL,
 blocked_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.activation_ai_access_state FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.activation_ai_access_state TO service_role;
ALTER TABLE public.activation_ai_access_state ENABLE ROW LEVEL SECURITY;