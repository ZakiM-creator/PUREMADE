import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { Image, Linking, Platform, Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { supabase } from "@/src/lib/supabase";
import { RequestReview } from "@/components/RequestReview";
import type { TeamRole } from "@/src/lib/team-role";

type Attachment = { path: string; name: string; size: number };

export type IncomingRequest = {
  id: string;
  created_at: string;
  title: string;
  design_type: string;
  needed_on: string;
  requester_name: string;
  unit: string;
  contact: string;
  brief: string;
  material_link: string;
  attachments: Attachment[];
  final_file: Attachment | null;
  draft_file: Attachment | null;
  review_state: "waiting" | "submitted" | "revision" | "approved";
  review_version: number;
  revision_note: string;
  submitted_at: string | null;
};

const bucket = "design-request-attachments";
const dateFormatter = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });

export function formatRequestDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

function safeMaterialUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (["https:", "http:"].includes(url.protocol)) return url.href;
  } catch {
    // Older submissions may contain text instead of a valid URL.
  }
  return null;
}

export function IncomingRequestDetails({ request, role, onDelivered }: { request: IncomingRequest; role: TeamRole; onDelivered: () => void }) {
  const [notice, setNotice] = useState("");
  const [linkError, setLinkError] = useState("");
  const materialUrl = safeMaterialUrl(request.material_link);

  async function copyContact() {
    try {
      const copied = await Clipboard.setStringAsync(request.contact);
      setNotice(copied ? "Kontak disalin." : "Kontak belum tersalin. Pilih teks untuk menyalin.");
    } catch {
      setNotice("Kontak belum tersalin. Pilih teks untuk menyalin.");
    }
  }

  return (
    <View className="gap-5 border-t border-line px-4 py-4">
      <RequestReview request={request} role={role} onChanged={onDelivered} />
      <View className="gap-3">
        <Text accessibilityRole="header" className="text-base font-bold text-ink">Informasi pemohon</Text>
        <RequestValue label="Nama pemohon" value={request.requester_name} />
        <RequestValue label="Unit atau organisasi" value={request.unit} />
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <RequestValue label="Kontak yang dapat dihubungi" value={request.contact} />
          </View>
          <AppButton variant="secondary" onPress={copyContact}>Salin kontak</AppButton>
        </View>
        {notice ? <Text accessibilityRole="alert" className="text-sm text-muted">{notice}</Text> : null}
      </View>
      <View className="gap-3 border-t border-line pt-4">
        <Text accessibilityRole="header" className="text-base font-bold text-ink">Kebutuhan desain</Text>
        <RequestValue label="Jenis desain" value={request.design_type} />
        <RequestValue label="Tanggal kebutuhan" value={formatRequestDate(request.needed_on)} />
        <RequestValue label="Diajukan pada" value={formatRequestDate(request.created_at)} />
        <RequestValue label="Nomor permintaan" value={request.id} />
        <RequestValue label="Materi atau brief" value={request.brief} />
        <RequestValue label="Tautan materi tambahan" value={request.material_link || "Tidak ada tautan."} />
        {materialUrl ? (
          <AppButton variant="secondary" onPress={() => {
            setLinkError("");
            void Linking.openURL(materialUrl).catch(() => setLinkError("Tautan materi belum bisa dibuka."));
          }}>Buka tautan materi</AppButton>
        ) : null}
        {linkError ? <Text accessibilityRole="alert" className="text-sm text-red-700">{linkError}</Text> : null}
      </View>
      <View className="gap-3 border-t border-line pt-4">
        <Text accessibilityRole="header" className="text-base font-bold text-ink">Lampiran ({request.attachments.length})</Text>
        {request.attachments.length
          ? request.attachments.map((file) => <RequestAttachment key={file.path} file={file} />)
          : <Text className="text-sm text-muted">Tidak ada lampiran.</Text>}
      </View>
    </View>
  );
}

function RequestValue({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-1">
      <Text className="text-xs font-semibold text-muted">{label}</Text>
      <Text selectable className="text-sm leading-5 text-ink">{value}</Text>
    </View>
  );
}

function RequestAttachment({ file }: { file: Attachment }) {
  const isImage = /\.(jpe?g|png)$/i.test(file.path);
  const [preview, setPreview] = useState("");
  const [previewState, setPreviewState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    if (!isImage || !supabase) return;
    let active = true;
    void supabase.storage.from(bucket).createSignedUrl(file.path, 300).then(({ data, error }) => {
      if (!active) return;
      if (error || !data) setPreviewState("error");
      else setPreview(data.signedUrl);
    }, () => {
      if (active) setPreviewState("error");
    });
    return () => { active = false; };
  }, [file.path, isImage, attempt]);

  async function download() {
    if (!supabase || downloading) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const { data, error } = await supabase.storage.from(bucket)
        .createSignedUrl(file.path, 60, { download: file.name });
      if (error || !data) throw new Error("Lampiran belum bisa diunduh.");
      if (Platform.OS === "web") window.location.assign(data.signedUrl);
      else await Linking.openURL(data.signedUrl);
    } catch {
      setDownloadError("Lampiran belum bisa diunduh. Coba lagi.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <View className="gap-2 rounded-xl border border-line bg-soft p-3">
      <Text className="text-sm font-semibold text-ink">{file.name}</Text>
      <Text className="text-xs text-muted">{Math.max(1, Math.round(file.size / 1024))} KB</Text>
      {isImage && previewState !== "error" ? (
        <View className="gap-2">
          {previewState === "loading" ? <Text className="text-xs text-muted">Memuat gambar…</Text> : null}
          {preview ? (
            <Image
              accessibilityLabel={`Preview ${file.name}`}
              source={{ uri: preview }}
              className="h-44 w-full rounded-lg bg-white"
              resizeMode="contain"
              onLoad={() => setPreviewState("ready")}
              onError={() => setPreviewState("error")}
            />
          ) : null}
        </View>
      ) : null}
      {isImage && previewState === "error" ? (
        <View className="gap-1">
          <Text className="text-xs text-muted">Preview belum bisa ditampilkan.</Text>
          <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={() => {
            setPreview("");
            setPreviewState("loading");
            setAttempt((value) => value + 1);
          }}>
            <Text className="text-sm font-semibold text-ink">Muat ulang preview</Text>
          </Pressable>
        </View>
      ) : null}
      {downloadError ? <Text accessibilityRole="alert" className="text-sm text-red-700">{downloadError}</Text> : null}
      <AppButton variant="secondary" disabled={downloading} onPress={download}>
        {downloading ? "Menyiapkan unduhan…" : `Unduh ${file.name}`}
      </AppButton>
    </View>
  );
}
