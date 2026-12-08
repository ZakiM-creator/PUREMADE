import type { DocumentPickerAsset } from "expo-document-picker";
import { fetch as nativeFetch } from "expo/fetch";
import { File as NativeFile } from "expo-file-system";
import { Platform } from "react-native";

export const attachmentTypes = ["image/jpeg", "image/png", "application/pdf"];
// Android's document provider grants access to the selected content URI. In Expo Go,
// its shared picker cache can sit outside the experience's file-system sandbox.
export const copyPickedFileToCache = Platform.OS !== "android";
const megabyte = 1024 * 1024;

export type Attachment = { asset: DocumentPickerAsset; size: number };

export function prepareAttachments(current: Attachment[], picked: DocumentPickerAsset[]) {
  const next = [...current];
  for (const asset of picked) {
    if (!/\.(jpe?g|png|pdf)$/i.test(asset.name)) {
      throw new Error(`${asset.name}: pilih berkas JPG, PNG, atau PDF.`);
    }
    const size = asset.file?.size ?? asset.size ??
      (Platform.OS === "web" ? 0 : new NativeFile(asset.uri).size);
    if (!size || size > 10 * megabyte) {
      throw new Error(`${asset.name}: ukuran berkas harus di atas 0 dan maksimal 10 MB.`);
    }
    if (!next.some(({ asset: existing }) => existing.uri === asset.uri)) {
      next.push({ asset, size });
    }
  }
  if (next.length > 5) throw new Error("Maksimal 5 berkas.");
  if (next.reduce((total, file) => total + file.size, 0) > 25 * megabyte) {
    throw new Error("Total ukuran lampiran maksimal 25 MB.");
  }
  return next;
}

type RequestFields = {
  id: string;
  accessCode: string;
  requesterName: string;
  contact: string;
  unit: string;
  designType: string;
  title: string;
  neededOn: string;
  brief: string;
  materialLink: string;
};

export async function sendDesignRequest(fields: RequestFields, attachments: Attachment[]) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Layanan pengiriman belum dikonfigurasi.");

  const body = new FormData();
  body.append("request", JSON.stringify(fields));
  for (const { asset } of attachments) {
    if (Platform.OS === "web" && asset.file) {
      body.append("attachments", asset.file, asset.name);
    } else {
      const file = new NativeFile(asset.uri);
      // expo/fetch accepts file-like objects with bytes(); preserve the original
      // picker filename instead of the URI's generated or encoded basename.
      const part = {
        name: asset.name,
        type: asset.mimeType ?? "application/octet-stream",
        bytes: async () => {
          try {
            return await file.bytes();
          } catch {
            throw new Error(`Berkas ${asset.name} tidak dapat dibaca. Hapus lampiran dan pilih kembali.`);
          }
        },
      };
      body.append("attachments", part as unknown as Blob);
    }
  }

  const send = Platform.OS === "web" ? fetch : nativeFetch;
  const response = await send(`${url}/functions/v1/submit-design-request`, {
    method: "POST",
    headers: { apikey: key },
    body,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.id !== fields.id || result?.trackingEnabled !== true) {
    throw new Error(result?.error ?? "Pengiriman gagal. Coba lagi.");
  }
  return fields.id;
}

export type DesignRequestStatus = {
  title: string;
  designType: string;
  neededOn: string;
  status: "received" | "ready";
  finalFile?: { name: string; url: string } | null;
};

export async function lookupDesignRequest(requestNumber: string, accessCode: string): Promise<DesignRequestStatus> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Layanan pemeriksaan status belum dikonfigurasi.");

  const response = await fetch(`${url}/functions/v1/lookup-design-request`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ requestNumber, accessCode }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !["received", "ready"].includes(result?.status)) {
    throw new Error(result?.error ?? "Status belum bisa diperiksa. Coba lagi.");
  }
  return result;
}
