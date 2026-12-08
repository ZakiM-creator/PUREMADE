import { withSupabase } from "npm:@supabase/server@1.10.0";

import { accessCodePattern, hashAccessCode, requestNumberPattern } from "../_shared/request-tracking.ts";

const bucket = "design-request-attachments";
const megabyte = 1024 * 1024;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: cors });
}

const fieldLimits = {
  id: 36, requesterName: 150, contact: 18, unit: 150, designType: 100,
  title: 200, neededOn: 10, brief: 2000, materialLink: 2048,
} as const;

function parseFields(value: FormDataEntryValue | null) {
  if (typeof value !== "string") throw new Error("Data formulir diperlukan.");
  const source = JSON.parse(value);
  const fields = {} as Record<keyof typeof fieldLimits, string>;
  for (const field of Object.keys(fieldLimits) as (keyof typeof fieldLimits)[]) {
    const text = typeof source?.[field] === "string" ? source[field].trim() : "";
    if ((!text && field !== "materialLink") || text.length > fieldLimits[field]) {
      throw new Error("Periksa kembali isian formulir.");
    }
    fields[field] = text;
  }
  const date = new Date(fields.neededOn);
  if (
    !requestNumberPattern.test(fields.id) ||
    !/^(\+\d{1,17}|\d{1,18})$/.test(fields.contact) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fields.neededOn) ||
    Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== fields.neededOn
  ) throw new Error("Periksa nomor kontak dan tanggal kebutuhan.");
  // Older app builds can still submit requests without a tracking code.
  const code: unknown = source.accessCode;
  if (code !== undefined && (typeof code !== "string" || !accessCodePattern.test(code))) {
    throw new Error("Kode akses pengajuan tidak valid.");
  }
  return { ...fields, accessCode: code };
}

async function validateFile(file: FormDataEntryValue) {
  if (!(file instanceof File) || file.size === 0 || file.size > 10 * megabyte) {
    throw new Error("Setiap lampiran harus berukuran di atas 0 dan maksimal 10 MB.");
  }
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (/\.jpe?g$/i.test(file.name) && [255, 216, 255].every((byte, i) => bytes[i] === byte)) {
    return { file, extension: "jpg", type: "image/jpeg" };
  }
  if (/\.png$/i.test(file.name) && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte)) {
    return { file, extension: "png", type: "image/png" };
  }
  if (/\.pdf$/i.test(file.name) && new TextDecoder().decode(bytes).startsWith("%PDF-")) {
    return { file, extension: "pdf", type: "application/pdf" };
  }
  throw new Error(`${file.name}: isi berkas harus sesuai format JPG, PNG, atau PDF.`);
}

const submit = withSupabase({ auth: "publishable" }, async (request, ctx) => {
  if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405);
  if (Number(request.headers.get("content-length")) > 26 * megabyte) {
    return json({ error: "Total lampiran maksimal 25 MB." }, 413);
  }

  let fields: ReturnType<typeof parseFields>;
  let files: Awaited<ReturnType<typeof validateFile>>[];
  try {
    const form = await request.formData();
    fields = parseFields(form.get("request"));
    const entries = form.getAll("attachments");
    if (entries.length > 5) return json({ error: "Maksimal 5 lampiran." }, 400);
    files = await Promise.all(entries.map(validateFile));
    if (files.reduce((sum, { file }) => sum + file.size, 0) > 25 * megabyte) {
      return json({ error: "Total lampiran maksimal 25 MB." }, 413);
    }
  } catch (error) {
    return json({ error: error instanceof Error && !(error instanceof SyntaxError)
      ? error.message : "Data formulir tidak valid." }, 400);
  }

  const requests = ctx.supabaseAdmin.from("design_requests");
  const accessCodeHash = fields.accessCode ? await hashAccessCode(fields.accessCode) : null;
  const confirm = (storedHash: string | null, status = 200) => storedHash === accessCodeHash
    ? json({ id: fields.id, trackingEnabled: accessCodeHash !== null }, status)
    : json({ error: "Nomor permintaan sudah terdaftar dengan kode akses lain." }, 409);
  const existing = await requests.select("access_code_hash").eq("id", fields.id).maybeSingle();
  if (existing.error) return json({ error: "Layanan pengiriman sedang tidak tersedia." }, 503);
  if (existing.data) return confirm(existing.data.access_code_hash);

  const storage = ctx.supabaseAdmin.storage.from(bucket);
  const folder = `${fields.id}/${crypto.randomUUID()}`;
  const attachments = [];
  for (const [index, { file, extension, type }] of files.entries()) {
    const path = `${folder}/${index}.${extension}`;
    const { error } = await storage.upload(path, file, { contentType: type });
    if (error) {
      await storage.remove([...attachments.map((item) => item.path), path]);
      return json({ error: `Gagal mengunggah ${file.name}. Coba lagi.` }, 502);
    }
    attachments.push({ path, name: file.name, size: file.size });
  }

  const { error } = await requests.insert({
    id: fields.id, requester_name: fields.requesterName, contact: fields.contact,
    unit: fields.unit, design_type: fields.designType, title: fields.title,
    needed_on: fields.neededOn, brief: fields.brief, material_link: fields.materialLink,
    attachments, access_code_hash: accessCodeHash,
  });
  if (!error) return confirm(accessCodeHash, 201);

  // A network failure can hide a successful insert. Check before deleting files.
  const saved = await requests.select("attachments, access_code_hash").eq("id", fields.id).maybeSingle();
  if (!saved.error && attachments.length &&
    !saved.data?.attachments.some((item: { path: string }) => item.path.startsWith(`${folder}/`))) {
    await storage.remove(attachments.map((item) => item.path));
  }
  if (saved.data) return confirm(saved.data.access_code_hash);
  return json({ error: "Pengajuan belum bisa dikonfirmasi. Coba lagi." }, 503);
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const response = await submit(request);
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(cors)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
});
