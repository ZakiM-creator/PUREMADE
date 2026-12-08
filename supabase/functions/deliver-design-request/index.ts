import { withSupabase } from "npm:@supabase/server@1.10.0";
import { requestNumberPattern } from "../_shared/request-tracking.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const mb = 1024 * 1024;

const deliver = withSupabase({ auth: "user" }, async (request, ctx) => {
  if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405);
  const { data: role, error: roleError } = await ctx.supabase.rpc("current_team_role");
  if (roleError || !["admin", "member"].includes(role)) return json({ error: "Akses ditolak." }, 403);
  if (Number(request.headers.get("content-length")) > 11 * mb) return json({ error: "Berkas maksimal 10 MB." }, 413);
  const form = await request.formData().catch(() => null);
  const id = form?.get("requestNumber");
  const action = form?.get("action") ?? "submit";
  if (typeof id !== "string" || !requestNumberPattern.test(id) ||
      typeof action !== "string" || !["submit", "approve", "revision", "download"].includes(action)) {
    return json({ error: "Permintaan tidak valid." }, 400);
  }
  if ((action === "approve" || action === "revision") && role !== "admin") return json({ error: "Hanya admin yang dapat memeriksa desain." }, 403);
  const requests = ctx.supabaseAdmin.from("design_requests");
  const { data: record, error: readError } = await requests
    .select("id,access_code_hash,final_file,draft_file,review_state,review_version")
    .eq("id", id).maybeSingle();
  if (readError) return json({ error: "Permintaan belum bisa diperiksa." }, 503);
  if (!record) return json({ error: "Permintaan tidak ditemukan." }, 404);
  const storage = ctx.supabaseAdmin.storage.from("design-request-finals");
  if (action === "download") {
    if (!record.draft_file) return json({ error: "Belum ada hasil untuk diperiksa." }, 404);
    const { data, error } = await storage.createSignedUrl(record.draft_file.path, 60, { download: record.draft_file.name });
    if (error || !data) return json({ error: "Hasil desain belum bisa dibuka." }, 503);
    return json({ url: data.signedUrl });
  }
  const versionText = form?.get("version");
  if (typeof versionText !== "string" || !/^\d+$/.test(versionText)) return json({ error: "Perbarui aplikasi dan muat ulang permintaan sebelum melanjutkan." }, 400);
  const version = Number(versionText);
  if (!Number.isInteger(version) || version !== record.review_version) return json({ error: "Permintaan sudah berubah. Muat ulang sebelum melanjutkan." }, 409);
  if (record.final_file || record.review_state === "approved") return json({ error: "Desain sudah dikirim kepada pemohon." }, 409);
  const nextVersion = version + 1;
  let changes: Record<string, unknown>;
  if (action === "submit") {
    const file = form?.get("file");
    if (!(file instanceof File) || !file.size || file.size > 10 * mb || file.name.length > 200) {
      return json({ error: "Pilih berkas JPG, PNG, atau PDF maksimal 10 MB." }, 400);
    }
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isJpg = /\.jpe?g$/i.test(file.name) && [255, 216, 255].every((v, i) => head[i] === v);
    const isPng = /\.png$/i.test(file.name) && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => head[i] === v);
    const isPdf = /\.pdf$/i.test(file.name) && new TextDecoder().decode(head).startsWith("%PDF-");
    if (!isJpg && !isPng && !isPdf) return json({ error: "Isi berkas harus sesuai format JPG, PNG, atau PDF." }, 400);
    const path = `${id}/${crypto.randomUUID()}.${isJpg ? "jpg" : isPng ? "png" : "pdf"}`;
    const { error } = await storage.upload(path, file, { contentType: isJpg ? "image/jpeg" : isPng ? "image/png" : "application/pdf" });
    if (error) return json({ error: "Berkas belum bisa diunggah." }, 503);
    changes = { draft_file: { path, name: file.name, size: file.size }, review_state: "submitted",
      revision_note: "", review_version: nextVersion, submitted_at: new Date().toISOString(), submitted_by: ctx.userClaims?.id };
  } else {
    if (record.review_state !== "submitted" || !record.draft_file) return json({ error: "Tidak ada desain yang menunggu pemeriksaan." }, 409);
    if (action === "approve") {
      if (!record.access_code_hash) return json({ error: "Permintaan lama ini tidak memiliki kode akses untuk menerima desain." }, 400);
      changes = { final_file: record.draft_file, review_state: "approved", revision_note: "", review_version: nextVersion };
    } else {
      const note = form?.get("note");
      if (typeof note !== "string" || !note.trim() || note.trim().length > 2000) return json({ error: "Isi catatan revisi maksimal 2000 karakter." }, 400);
      changes = { review_state: "revision", revision_note: note.trim(), review_version: nextVersion };
    }
  }
  const { data: updated, error: updateError } = await requests.update(changes)
    .eq("id", id).eq("review_version", version).is("final_file", null).select("id").maybeSingle();
  if (updateError) return json({ error: "Hasil belum dapat dipastikan. Muat ulang permintaan." }, 503);
  if (!updated) return json({ error: "Permintaan sudah berubah. Muat ulang sebelum melanjutkan." }, 409);
  return json({ ok: true });
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const response = await deliver(request);
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(cors)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
});
