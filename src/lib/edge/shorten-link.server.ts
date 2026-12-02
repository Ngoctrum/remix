import { Deno } from "./_shared/deno-env";
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const handle = (async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Verify admin
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { data: roleCheck } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    if (!roleCheck) {
      return new Response(JSON.stringify({ error: 'Admin only' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { url, provider } = await req.json();
    if (!url) {
      return new Response(JSON.stringify({ error: 'URL is required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Get API token from admin_settings
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const tokenKey = `${provider || 'yeumoney'}_api_token`;
    const { data: setting } = await serviceClient.from('admin_settings').select('value').eq('key', tokenKey).single();

    if (!setting?.value) {
      return new Response(JSON.stringify({ error: `Chưa cài đặt API token cho ${provider || 'yeumoney'}. Vào Cài đặt để thêm.` }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const apiToken = setting.value;
    const encodedUrl = encodeURIComponent(url);

    let shortenedUrl = '';
    const prov = provider || 'yeumoney';

    // Default API endpoints; admin can override any of them with the `<provider>_api_url` setting.
    // {token} and {url} are replaced at call time.
    const DEFAULT_APIS: Record<string, string> = {
      yeumoney: 'https://yeumoney.com/QL_api.php?token={token}&format=json&url={url}',
      link4m: 'https://link4m.co/api-shorten/v2?api={token}&url={url}',
      layma: 'https://api.layma.net/api/admin/shortlink/quicklink?tokenUser={token}&format=json&url={url}',
      '8link': 'https://8link.io/api?api={token}&url={url}',
      traffic1m: 'https://traffic1m.net/api?api={token}&url={url}',
    };
    const { data: urlSetting } = await serviceClient.from('admin_settings').select('value').eq('key', `${prov}_api_url`).maybeSingle();
    const template = urlSetting?.value || DEFAULT_APIS[prov];
    if (!template) {
      return new Response(JSON.stringify({ error: `Dịch vụ ${prov} chưa được hỗ trợ` }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const apiUrl = template.replace('{token}', encodeURIComponent(apiToken)).replace('{url}', encodedUrl);
    const resp = await fetch(apiUrl);
    const raw = await resp.text();
    let result: any = null;
    try { result = JSON.parse(raw); } catch { /* some services return plain text */ }
    const candidate = result
      ? (result.shortenedUrl ?? result.shortened_url ?? result.shorturl ?? result.short_url ?? result.shortlink ?? result.link ?? result.url ?? result.html ?? result.data?.shortenedUrl ?? result.data?.url ?? result.data?.link)
      : raw.trim();
    if (typeof candidate === 'string' && /^https?:\/\//.test(candidate) && candidate !== url) {
      shortenedUrl = candidate;
    } else {
      console.error(`${prov} API response`, resp.status, raw.slice(0, 300));
      const msg = (result && (result.message || result.msg || result.error || result.status)) || `Lỗi từ API ${prov} (HTTP ${resp.status})`;
      return new Response(JSON.stringify({ error: String(msg).split(apiToken).join('***') }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ shortenedUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
