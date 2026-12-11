import { randomUUID } from "expo-crypto";
import type { DocumentPickerAsset } from "expo-document-picker";
import { File as NativeFile } from "expo-file-system";
import { supabase } from "@/src/lib/supabase";

export const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export type Member = { auth_user_id: string; display_name: string };
export type Settings = { user_id: string; active_semester: number; is_complete: boolean };
export type ClassEntry = { id: string; user_id: string; semester: number; course: string; day: number; start_time: string; end_time: string };
export type Duty = { id: string; user_id: string; duty_date: string; start_time: string; end_time: string; notes: string };
export type ScheduleDocument = { id: string; user_id: string; semester: number; file_path: string; file_name: string };

export function client() {
  if (!supabase) throw new Error("Koneksi Supabase belum dikonfigurasi.");
  return supabase;
}
export async function currentUser() {
  const { data, error } = await client().auth.getUser();
  if (error || !data.user) throw new Error("Sesi berakhir. Silakan masuk kembali.");
  return data.user.id;
}
export async function loadSchedules() {
  const db = client();
  const results = await Promise.all([
    db.from("profiles").select("auth_user_id, display_name").eq("role", "member").eq("is_active", true).order("display_name"),
    db.from("schedule_member_settings").select("*"),
    db.from("schedule_classes").select("*").order("day").order("start_time"),
    db.from("schedule_duties").select("*").order("duty_date").order("start_time"),
    db.from("schedule_documents").select("*").order("created_at", { ascending: false }),
  ]);
  for (const result of results) if (result.error) throw new Error(result.error.message);
  return { members: results[0].data as Member[], settings: results[1].data as Settings[], classes: results[2].data as ClassEntry[], duties: results[3].data as Duty[], documents: results[4].data as ScheduleDocument[] };
}
export async function saveSettings(user_id: string, active_semester: number, is_complete: boolean) {
  const { error } = await client().from("schedule_member_settings").upsert({ user_id, active_semester, is_complete, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
export async function saveClass(row: Omit<ClassEntry, "id">, id?: string) {
  const query = id ? client().from("schedule_classes").update(row).eq("id", id).select("id").single() : client().from("schedule_classes").insert(row);
  const { error } = await query;
  if (error) throw new Error(error.message);
}
export async function removeRow(table: "schedule_classes" | "schedule_duties" | "schedule_documents", id: string) {
  const { data, error } = await client().from(table).delete().eq("id", id).select("id").single();
  if (error || !data) throw new Error(error?.message || "Data tidak ditemukan.");
}
export async function saveDuty(row: Omit<Duty, "id">, id?: string) {
  const query = id ? client().from("schedule_duties").update(row).eq("id", id).select("id").single() : client().from("schedule_duties").insert(row);
  const { error } = await query;
  if (error) throw new Error(error.message);
}
export async function uploadScheduleDocument(user_id: string, semester: number, file: DocumentPickerAsset) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  const formats: Record<string, { mime: string; signature: number[] }> = {
    pdf: { mime: "application/pdf", signature: [37, 80, 68, 70, 45] },
    png: { mime: "image/png", signature: [137, 80, 78, 71, 13, 10, 26, 10] },
    jpg: { mime: "image/jpeg", signature: [255, 216, 255] },
    jpeg: { mime: "image/jpeg", signature: [255, 216, 255] },
  };
  const format = ext && formats[ext];
  if (!format || (file.size !== undefined && file.size > 10485760)) throw new Error("Pilih JPG, PNG, atau PDF maksimal 10 MB.");
  const content = await (file.file ?? new NativeFile(file.uri)).arrayBuffer();
  if (content.byteLength > 10485760 || !format.signature.every((v, i) => new Uint8Array(content)[i] === v)) throw new Error("Isi atau ukuran berkas tidak sesuai.");
  const path = `${user_id}/${randomUUID()}.${ext}`;
  const storage = client().storage.from("schedule-documents");
  const { error } = await storage.upload(path, content, { contentType: format.mime });
  if (error) throw new Error("Berkas belum bisa diunggah.");
  const saved = await client().from("schedule_documents").insert({ user_id, semester, file_path: path, file_name: file.name });
  if (saved.error) { await storage.remove([path]); throw new Error(saved.error.message); }
}
export async function documentUrl(path: string) {
  const { data, error } = await client().storage.from("schedule-documents").createSignedUrl(path, 60);
  if (error) throw new Error("Berkas belum bisa dibuka.");
  return data.signedUrl;
}
