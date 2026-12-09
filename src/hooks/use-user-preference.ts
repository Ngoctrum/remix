import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

/** Loads a per-user UI preference from the database and saves changes (debounced). */
export function useUserPreference<T extends Json>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const [loaded, setLoaded] = useState(false);
  const userId = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (alive) setLoaded(true); return; }
      userId.current = user.id;
      const { data } = await supabase.from('user_preferences').select('value').eq('user_id', user.id).eq('key', key).maybeSingle();
      if (!alive) return;
      if (data) setValue(data.value as T);
      setLoaded(true);
    })();
    return () => { alive = false; };
  }, [key]);

  const save = useCallback((next: T) => {
    setValue(next);
    if (!userId.current) return;
    if (timer.current) clearTimeout(timer.current);
    const uid = userId.current;
    timer.current = setTimeout(() => {
      void supabase.from('user_preferences')
        .upsert({ user_id: uid, key, value: (next ?? {}) as NonNullable<Json>, updated_at: new Date().toISOString() })
        .then(({ error }) => {
          if (error) console.warn('Could not save user preference', error.code);
        });
    }, 400);
  }, [key]);

  return [value, save, loaded] as const;
}
