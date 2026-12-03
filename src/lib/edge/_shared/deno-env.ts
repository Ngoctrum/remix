// Node/Workers stand-in for the Deno.env API used by code ported from edge functions.
// Edge functions received SUPABASE_ANON_KEY automatically; the app server exposes the
// same key as SUPABASE_PUBLISHABLE_KEY, so fall back to it.
const ALIASES: Record<string, string[]> = {
  SUPABASE_ANON_KEY: ['SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
};

export const Deno = {
  env: {
    get: (key: string): string | undefined => {
      const direct = process.env[key];
      if (direct) return direct;
      for (const alias of ALIASES[key] ?? []) {
        const value = process.env[alias];
        if (value) return value;
      }
      return undefined;
    },
  },
};
