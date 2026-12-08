import type { DocumentPickerAsset } from "expo-document-picker";
import { File as NativeFile } from "expo-file-system";

import { prepareAttachments } from "@/src/lib/design-request";
import { supabase } from "@/src/lib/supabase";

const mimeTypes = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
} as const;
const signatures = {
  jpg: [255, 216, 255],
  jpeg: [255, 216, 255],
  png: [137, 80, 78, 71, 13, 10, 26, 10],
  pdf: [37, 80, 68, 70, 45],
};

export const assetCategories = ["Logo", "Foto", "Warna", "Font", "Dokumen", "Elemen pendukung"] as const;
export type AssetCategory = typeof assetCategories[number];
export type AssetFields = {
  name: string;
  category: AssetCategory;
  description: string;
  usage_terms: string;
  file_path: string | null;
  file_name: string | null;
};
export type TeamAsset = AssetFields & {
  id: string;
  version: number;
  created_by_name: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};
export type AssetVersion = {
  asset_id: string;
  version: number;
  action: "import" | "create" | "update" | "delete" | "restore" | "revert";
  actor_name: string | null;
  changed_at: string;
  before_data: TeamAsset | null;
  after_data: TeamAsset;
};

function teamClient() {
  if (!supabase) throw new Error("Penyimpanan aset belum dikonfigurasi.");
  return supabase;
}

export async function listTeamAssets(trash: boolean) {
  const client = teamClient();
  const limit = 100;
  const assets: TeamAsset[] = [];
  for (let offset = 0; ; offset += limit) {
    const query = client.from("team_assets").select("*");
    const filtered = trash ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
    const { data, error } = await filtered.order(trash ? "deleted_at" : "updated_at", { ascending: false })
      .order("id").range(offset, offset + limit - 1);
    if (error) throw new Error("Pustaka aset belum bisa dimuat.");
    assets.push(...data);
    if (data.length < limit) return assets;
  }
}

export async function listAssetVersions(id: string) {
  const rows: AssetVersion[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const { data, error } = await teamClient().from("team_asset_versions").select("*")
      .eq("asset_id", id).order("version", { ascending: false }).range(offset, offset + limit - 1);
    if (error) throw new Error("Riwayat aset belum bisa dimuat.");
    rows.push(...data);
    if (data.length < limit) return rows;
  }
}

export async function changeTeamAsset(
  action: Exclude<AssetVersion["action"], "import">,
  id: string,
  expectedVersion?: number,
  fields?: AssetFields,
  restoreVersion?: number,
) {
  const { error } = await teamClient().rpc("change_team_asset", {
    p_id: id,
    p_action: action,
    p_expected_version: expectedVersion ?? null,
    p_data: fields ?? null,
    p_restore_version: restoreVersion ?? null,
  });
  if (error) {
    if (error.code === "40001") throw new Error("Aset sudah diubah. Muat ulang sebelum menyimpan.");
    throw new Error(error.message || "Aset belum bisa disimpan.");
  }
}

export async function uploadTeamAsset(asset: DocumentPickerAsset, id: string) {
  prepareAttachments([], [asset]);
  const extension = asset.name.split(".").at(-1)!.toLowerCase() as keyof typeof mimeTypes;
  // Storage keys use ASCII while the library preserves the original filename.
  const bytesInName = new TextEncoder().encode(asset.name);
  const encodedName = Array.from(bytesInName, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const path = `${id}_u-${encodedName}.${extension}`;
  if (path.length > 900) throw new Error("Nama berkas terlalu panjang.");
  const file = asset.file ?? new NativeFile(asset.uri);
  const content = await file.arrayBuffer();
  const bytes = new Uint8Array(content);
  if (!signatures[extension].every((byte, index) => bytes[index] === byte)) {
    throw new Error("Isi berkas tidak sesuai dengan format JPG, PNG, atau PDF.");
  }
  const storage = teamClient().storage.from("team-assets");
  const { error } = await storage.upload(path, content, { contentType: mimeTypes[extension] });
  if (error && (await storage.info(path)).error) {
    throw new Error(`Gagal mengunggah ${asset.name}. Coba lagi.`);
  }
  return { file_path: path, file_name: asset.name };
}

export async function getTeamAssetFileUrl(asset: AssetFields, mode: "download" | "preview" = "download") {
  if (!asset.file_path || !asset.file_name) throw new Error("Aset ini tidak memiliki berkas.");
  const { data, error } = await teamClient().storage.from("team-assets")
    .createSignedUrl(asset.file_path, mode === "preview" ? 300 : 60,
      mode === "download" ? { download: asset.file_name } : undefined);
  if (error) throw new Error(`Gagal membuka ${asset.name}.`);
  return data.signedUrl;
}
