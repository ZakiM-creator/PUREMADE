import { supabase } from "@/src/lib/supabase";

export type ArchivedDesign = {
  id: string;
  title: string;
  design_type: string;
  designer: string | null;
  approved_at: string | null;
  submitted_at: string | null;
  final_file: { path: string; name: string };
};

export type LinkFields = {
  name: string;
  category: string;
  description: string;
  owner_name: string;
  url: string;
  request_id: string | null;
  asset_id: string | null;
};

export type ReferenceLink = LinkFields & { id: string; created_by: string | null };
export type LinkTarget = { id: string; label: string };

function client() {
  if (!supabase) throw new Error("Koneksi Supabase belum dikonfigurasi.");
  return supabase;
}

async function readPages<T>(fetchPage: (from: number, to: number) => PromiseLike<{
  data: T[] | null;
  error: unknown;
}>) {
  const rows: T[] = [];
  const pageSize = 100;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error || !data) throw new Error("Data referensi belum bisa dimuat.");
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export async function loadReferences() {
  const db = client();
  const [designs, links, session] = await Promise.all([
    readPages<ArchivedDesign>((from, to) => db.from("team_design_archive")
      .select("id,title,design_type,designer,approved_at,submitted_at,final_file")
      .order("approved_at", { ascending: false, nullsFirst: false }).order("id").range(from, to)),
    readPages<ReferenceLink>((from, to) => db.from("team_reference_links")
      .select("id,name,category,description,owner_name,url,request_id,asset_id,created_by")
      .order("created_at", { ascending: false }).order("id").range(from, to)),
    db.auth.getSession(),
  ]);
  if (session.error || !session.data.session) throw new Error("Silakan masuk kembali.");
  return { designs, links, userId: session.data.session.user.id };
}

export async function loadLinkTargets() {
  const db = client();
  const [requests, assets] = await Promise.all([
    readPages<{ id: string; title: string; review_state: string }>((from, to) => db.from("design_requests")
      .select("id,title,review_state").order("title").order("id").range(from, to)),
    readPages<{ id: string; name: string }>((from, to) => db.from("team_assets")
      .select("id,name").is("deleted_at", null).order("name").order("id").range(from, to)),
  ]);
  return {
    requests: requests.map(({ id, title, review_state }) => ({
      id, label: `${review_state === "approved" ? "Arsip" : "Tugas"} · ${title}`,
    })),
    assets: assets.map(({ id, name }) => ({ id, label: name })),
  };
}

export function externalUrl(value: string) {
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export async function saveReferenceLink(fields: LinkFields, id?: string) {
  const url = externalUrl(fields.url.trim());
  if (!url || url.length > 2048) throw new Error("Masukkan tautan HTTP atau HTTPS yang valid.");
  const row = {
    ...fields, url, name: fields.name.trim(), category: fields.category.trim(),
    owner_name: fields.owner_name.trim(), description: fields.description.trim(),
  };
  if (!row.name || !row.category || !row.owner_name) throw new Error("Isi nama, kategori, dan pemilik tautan.");
  const table = client().from("team_reference_links");
  const mutation = id ? table.update(row).eq("id", id) : table.insert(row);
  const { data, error } = await mutation
    .select("id,name,category,description,owner_name,url,request_id,asset_id,created_by").single();
  if (error || !data) throw new Error("Tautan belum bisa disimpan. Periksa akses dan coba lagi.");
  return data as ReferenceLink;
}

export async function deleteReferenceLink(id: string) {
  const { error } = await client().from("team_reference_links").delete().eq("id", id).select("id").single();
  if (error) throw new Error("Tautan belum bisa dihapus. Periksa akses dan coba lagi.");
}

export async function finalDesignUrl(file: ArchivedDesign["final_file"]) {
  const { data, error } = await client().storage.from("design-request-finals")
    .createSignedUrl(file.path, 60, { download: file.name });
  if (error || !data) throw new Error("Berkas final belum bisa dibuka.");
  return data.signedUrl;
}
