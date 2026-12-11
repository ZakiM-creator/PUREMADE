import colors from "@/src/lib/colors.json";
import * as DocumentPicker from "expo-document-picker";
import { File as NativeFile } from "expo-file-system";
import { fetch as nativeFetch } from "expo/fetch";
import { useState } from "react";
import { Linking, Platform, Text, TextInput, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import type { IncomingRequest } from "@/components/IncomingRequestDetails";
import { attachmentTypes, copyPickedFileToCache, prepareAttachments } from "@/src/lib/design-request";
import { supabase } from "@/src/lib/supabase";
import type { TeamRole } from "@/src/lib/team-role";

export function RequestReview({ request, role, onChanged }: { request: IncomingRequest; role: TeamRole; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function act(action: "submit" | "download" | "approve" | "revision") {
    if (busy || !supabase) return;
    if (action === "revision" && !note.trim()) { setError("Isi catatan revisi untuk anggota tim."); return; }
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("requestNumber", request.id);
      body.append("action", action);
      body.append("version", String(request.review_version));
      if (action === "revision") body.append("note", note.trim());
      if (action === "submit") {
        const selected = await DocumentPicker.getDocumentAsync({ type: attachmentTypes, multiple: false, copyToCacheDirectory: copyPickedFileToCache });
        if (selected.canceled) return;
        const asset = selected.assets[0];
        prepareAttachments([], [asset]);
        if (Platform.OS === "web" && asset.file) body.append("file", asset.file, asset.name);
        else {
          const file = new NativeFile(asset.uri);
          body.append("file", { name: asset.name, type: asset.mimeType ?? "application/octet-stream", bytes: () => file.bytes() } as unknown as Blob);
        }
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sesi tim berakhir. Masuk kembali.");
      const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!url || !key) throw new Error("Layanan belum dikonfigurasi.");
      const response = await (Platform.OS === "web" ? fetch : nativeFetch)(`${url}/functions/v1/deliver-design-request`, {
        method: "POST", headers: { apikey: key, Authorization: `Bearer ${session.access_token}` }, body,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? "Tindakan belum berhasil.");
      if (action === "download") {
        if (typeof result?.url !== "string") throw new Error("Hasil desain belum bisa dibuka.");
        if (Platform.OS === "web") window.location.assign(result.url);
        else await Linking.openURL(result.url);
      } else {
        if (!result?.ok) throw new Error("Tindakan belum berhasil.");
        onChanged();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Tindakan belum berhasil. Coba lagi.");
    } finally { setBusy(false); }
  }

  const approved = Boolean(request.final_file) || request.review_state === "approved";
  const status = approved ? "Sudah dikirim ke pemohon" : request.review_state === "submitted" ? "Menunggu pemeriksaan admin" :
    request.review_state === "revision" ? "Perlu revisi" : "Belum ada hasil desain";

  const statusStyle = approved ? "bg-success-soft text-success" :
    request.review_state === "revision" ? "bg-warning-soft text-warning" :
    request.review_state === "submitted" ? "bg-info-soft text-info" : "bg-surface text-muted";

  return (
    <View className="gap-3 rounded-xl bg-soft p-4">
      <Text accessibilityRole="header" className="text-base font-bold text-ink">Hasil pekerjaan desain</Text>
      {typeof request.review_version !== "number" ? (
        <Text className="text-sm leading-5 text-muted">Fitur pemeriksaan belum tersedia. Muat ulang setelah layanan diperbarui.</Text>
      ) : (
        <>
          <Text className={`self-start rounded-lg px-3 py-2 text-sm font-semibold ${statusStyle}`}>Status: {status}</Text>
          {request.draft_file ? <Text className="text-sm text-ink">Berkas: {request.draft_file.name}</Text> : null}
          {request.final_file && !request.draft_file ? <Text className="text-sm text-ink">Berkas final: {request.final_file.name}</Text> : null}
          {request.review_state === "revision" ? (
            <View className="gap-1 rounded-lg bg-warning-soft p-3">
              <Text className="text-sm font-semibold text-ink">Catatan revisi admin</Text>
              <Text className="text-sm leading-5 text-ink">{request.revision_note}</Text>
            </View>
          ) : null}
          {request.draft_file ? <AppButton variant="secondary" disabled={busy} onPress={() => act("download")}>Unduh hasil desain</AppButton> : null}
          {!approved ? (
            <>
              <Text className="text-sm leading-5 text-muted">Unggah JPG, PNG, atau PDF maksimal 10 MB. Hasil diperiksa admin sebelum dikirim ke pemohon.</Text>
              <AppButton variant="secondary" disabled={busy} onPress={() => act("submit")}>
                {busy ? "Memproses…" : request.review_state === "revision" ? "Kirim hasil revisi ke admin" : request.draft_file ? "Ganti hasil untuk diperiksa" : "Kirim hasil desain ke admin"}
              </AppButton>
            </>
          ) : null}
          {role === "admin" && request.review_state === "submitted" && !approved ? (
            <View className="gap-3 border-t border-line pt-3">
              <Text className="text-sm font-semibold text-ink">Pemeriksaan admin</Text>
              <Text className="text-sm leading-5 text-muted">Setujui untuk mengirim berkas ini ke halaman status pemohon, atau berikan catatan revisi.</Text>
              <AppButton disabled={busy} onPress={() => act("approve")}>Setujui dan kirim ke pemohon</AppButton>
              <TextInput accessibilityLabel="Catatan revisi" className="min-h-24 rounded-xl border border-control bg-surface p-3 text-base text-ink"
                multiline textAlignVertical="top" placeholder="Tuliskan catatan revisi untuk anggota tim" placeholderTextColor={colors.muted}
                value={note} onChangeText={setNote} maxLength={2000} editable={!busy} />
              <AppButton variant="secondary" disabled={busy} onPress={() => act("revision")}>Minta revisi</AppButton>
            </View>
          ) : null}
          {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
        </>
      )}
    </View>
  );
}
