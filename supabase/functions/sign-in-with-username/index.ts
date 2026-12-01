import { withSupabase } from "npm:@supabase/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const login = withSupabase({ auth: "publishable" }, async (request, ctx) => {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const username =
    typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!/^[a-z0-9._-]{3,32}$/.test(username) || password.length < 1 || password.length > 128) {
    return json({ error: "Username atau password salah." }, 401);
  }

  const { data: profile, error: profileError } = await ctx.supabaseAdmin
    .from("profiles")
    .select("auth_user_id, display_name, role")
    .eq("username", username)
    .eq("is_active", true)
    .maybeSingle();

  if (profileError) {
    return json({ error: "Layanan login sedang tidak tersedia." }, 500);
  }
  if (!profile) {
    return json({ error: "Username atau password salah." }, 401);
  }

  const { data: userResult, error: userError } = await ctx.supabaseAdmin.auth.admin
    .getUserById(profile.auth_user_id);
  const email = userResult.user?.email;
  if (userError || !email) {
    return json({ error: "Username atau password salah." }, 401);
  }

  const { data: authResult, error: authError } = await ctx.supabase.auth
    .signInWithPassword({ email, password });
  if (authError || !authResult.session) {
    return json({ error: "Username atau password salah." }, 401);
  }

  return json({
    session: authResult.session,
    profile: { display_name: profile.display_name, role: profile.role },
  });
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Ensure CORS headers are also present on SDK-generated authentication errors.
  const response = await login(request);
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(corsHeaders)) {
    headers.set(name, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
