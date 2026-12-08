import { withSupabase } from "npm:@supabase/server@1.10.0";

import { accessCodePattern, hashAccessCode, requestNumberPattern } from "../_shared/request-tracking.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: cors });
}

const lookup = withSupabase({ auth: "publishable" }, async (request, ctx) => {
  if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405);

  const input = await request.json().catch(() => null);
  const requestNumber = typeof input?.requestNumber === "string" ? input.requestNumber.trim() : "";
  const accessCode = typeof input?.accessCode === "string" ? input.accessCode.trim() : "";
  const notFound = { error: "Nomor permintaan atau kode akses tidak cocok." };
  if (!requestNumberPattern.test(requestNumber) || !accessCodePattern.test(accessCode)) {
    return json(notFound, 404);
  }

  const { data, error } = await ctx.supabaseAdmin.from("design_requests")
    .select("title, design_type, needed_on, final_file")
    .eq("id", requestNumber)
    .eq("access_code_hash", await hashAccessCode(accessCode))
    .maybeSingle();
  if (error) return json({ error: "Status belum bisa diperiksa. Coba lagi." }, 503);
  if (!data) return json(notFound, 404);
  let finalFile = null;
  if (data.final_file) {
    const { data: signed, error: signError } = await ctx.supabaseAdmin.storage
      .from("design-request-finals").createSignedUrl(data.final_file.path, 300, { download: data.final_file.name });
    if (signError || !signed) return json({ error: "Berkas final belum bisa disiapkan. Coba lagi." }, 503);
    finalFile = { name: data.final_file.name, url: signed.signedUrl };
  }
  return json({ title: data.title, designType: data.design_type, neededOn: data.needed_on,
    status: finalFile ? "ready" : "received", finalFile });
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const response = await lookup(request);
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(cors)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
});
