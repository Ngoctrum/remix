ALTER TABLE public.topups DROP CONSTRAINT topups_amount_vnd_check;
ALTER TABLE public.topups ADD CONSTRAINT topups_amount_vnd_check CHECK (amount_vnd >= 5000);