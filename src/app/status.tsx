import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Screen } from "@/components/Screen";
import { lookupDesignRequest, type DesignRequestStatus } from "@/src/lib/design-request";
import { goBackOrHome } from "@/src/lib/navigation";

export default function RequestStatusScreen() {
  const [requestNumber, setRequestNumber] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DesignRequestStatus | null>(null);

  function clearResult() {
    setError("");
    setResult(null);
  }

  async function lookupStatus() {
    if (pending) return;
    clearResult();
    if (!requestNumber.trim() || !accessCode.trim()) {
      setError("Isi nomor permintaan dan kode akses.");
      return;
    }
    setPending(true);
    try {
      setResult(await lookupDesignRequest(requestNumber.trim(), accessCode.trim()));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Status belum bisa diperiksa.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen className="gap-6">
      <Pressable onPress={goBackOrHome}>
        <Text className="text-sm text-muted">‹ Kembali · Beranda</Text>
      </Pressable>
      <View className="gap-2">
        <Text className="text-2xl font-bold text-ink">Lihat status permintaan</Text>
        <Text className="text-sm leading-6 text-muted">
          Masukkan nomor permintaan dan kode akses yang diberikan setelah pengajuan.
        </Text>
      </View>
      <Field label="Nomor permintaan" value={requestNumber} onChangeText={(value) => {
        setRequestNumber(value);
        clearResult();
      }} placeholder="Tempel nomor permintaan" autoCapitalize="none" editable={!pending} />
      <Field label="Kode akses" value={accessCode} onChangeText={(value) => {
        setAccessCode(value);
        clearResult();
      }} placeholder="Tempel kode akses" autoCapitalize="none" secureTextEntry editable={!pending} />
      <AppButton onPress={lookupStatus} disabled={pending}>{pending ? "Memeriksa…" : "Periksa status"}</AppButton>
      {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
      {result ? (
        <View className={`gap-2 rounded-xl p-4 ${result.status === "ready" ? "bg-success-soft" : "bg-info-soft"}`}>
          <Text accessibilityRole="alert" className={`text-base font-bold ${result.status === "ready" ? "text-success" : "text-info"}`}>Status: {result.status === "ready" ? "Desain siap" : "Diterima"}</Text>
          <Text className="text-base text-ink">{result.title}</Text>
          <Text className="text-sm text-muted">{result.designType}</Text>
          <Text className="text-sm text-muted">Tanggal kebutuhan: {result.neededOn.split("-").reverse().join("/")}</Text>
          {result.finalFile ? (
            <View className="gap-2 pt-2">
              <Text className="text-sm text-ink">Desain final: {result.finalFile.name}</Text>
              <Text className="text-xs text-muted">Tautan berlaku 5 menit. Periksa status kembali jika tautan kedaluwarsa.</Text>
              <AppButton onPress={() => {
                if (result.finalFile) void Linking.openURL(result.finalFile.url).catch(() => setError("Berkas belum bisa dibuka. Periksa status kembali."));
              }}>Unduh desain final</AppButton>
            </View>
          ) : null}
        </View>
      ) : null}
      <AppButton onPress={() => router.replace("/")} variant="secondary">Kembali ke beranda</AppButton>
    </Screen>
  );
}
