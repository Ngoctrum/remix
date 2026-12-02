import { supabase } from "@/integrations/supabase/client";

export class ApiHttpError extends Error {
  context: Response | undefined;
  constructor(message: string, context?: Response) {
    super(message);
    this.name = "ApiHttpError";
    this.context = context;
  }
}

/** Auth headers for the app's own /api/* server routes (caller's session when signed in). */
export async function apiHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    "Content-Type": "application/json",
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/** Same calling convention as supabase.functions.invoke, against the app's /api/<name> routes. */
export async function invokeApi<T = any>(
  name: string,
  options: { body?: unknown; signal?: AbortSignal } = {},
): Promise<{ data: T | null; error: ApiHttpError | null }> {
  try {
    const res = await fetch(`/api/${name}`, {
      method: "POST",
      headers: await apiHeaders(),
      body: JSON.stringify(options.body ?? {}),
      ...(options.signal ? { signal: options.signal } : {}),
    });
    if (!res.ok) return { data: null, error: new ApiHttpError(`Request failed with status ${res.status}`, res) };
    const type = res.headers.get("Content-Type") ?? "";
    const data = (type.includes("application/json") ? await res.json() : await res.text()) as T;
    return { data, error: null };
  } catch (e) {
    return { data: null, error: new ApiHttpError(e instanceof Error ? e.message : String(e)) };
  }
}
