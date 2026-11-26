import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const token = Deno.env.get('HANAMI_API_TOKEN') ?? ''
  const urls = [
    'https://hanaminikata.com/dev/check_status_ugphone',
    'https://hanaminikata.com/api/dev/check_status_ugphone',
    'https://api.hanaminikata.com/dev/check_status_ugphone',
    'https://api.hanaminikata.com/api/dev/check_status_ugphone','https://api.hanaminikata.com/check_status_ugphone','https://api.hanaminikata.com/docs',
  ]
  const out: unknown[] = []
  for (const u of urls) {
    try {
      const r = await fetch(`${u}?token=${encodeURIComponent(token)}`, { headers: { Accept: 'application/json' } })
      const t = await r.text()
      out.push({ u, status: r.status, ct: r.headers.get('content-type'), body: (token ? t.replaceAll(token, '***') : t).slice(0, 200) })
    } catch (e) { out.push({ u, error: String(e) }) }
  }
  return new Response(JSON.stringify(out), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
})
