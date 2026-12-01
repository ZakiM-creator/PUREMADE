import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !serviceRoleKey || !publishableKey) {
    return json({ error: "Authentication service is not configured." }, 500);
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || password.length < 1 || password.length > 128) {
    return json({ error: "Username atau password salah." }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const publicAuth = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("auth_user_id, display_name, role")
    .eq("username", username)
    .eq("is_active", true)
    .maybeSingle();
  if (profileError || !profile) return json({ error: "Username atau password salah." }, 401);

  const { data: userResult, error: userError } = await admin.auth.admin.getUserById(profile.auth_user_id);
  const email = userResult.user?.email;
  if (userError || !email) return json({ error: "Username atau password salah." }, 401);

  const { data: authResult, error: authError } = await publicAuth.auth.signInWithPassword({ email, password });
  if (authError || !authResult.session) return json({ error: "Username atau password salah." }, 401);

  return json({
    session: authResult.session,
    profile: { display_name: profile.display_name, role: profile.role },
  });
});
