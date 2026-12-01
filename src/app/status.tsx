import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Screen } from "@/components/Screen";
import { supabaseConfigured } from "@/src/lib/supabase";

export default function RequestStatusScreen() {
  const [requestNumber, setRequestNumber] = useState("");
  const [accessCode, setAccessCode] = useState("");

  async function lookupStatus() {
    if (!requestNumber.trim() || !accessCode.trim()) {
      return Alert.alert("Data belum lengkap", "Isi nomor permintaan dan kode akses.");
    }
    if (!supabaseConfigured) {
      return Alert.alert(
        "Koneksi belum tersedia",
        "Pemeriksaan status akan aktif setelah proyek Supabase dikonfigurasi."
      );
    }
    Alert.alert("Tahap berikutnya", "Endpoint pemeriksaan status akan disambungkan pada tahap backend.");
  }

  return (
    <Screen className="gap-6">
      <Pressable onPress={() => router.back()}>
        <Text className="text-sm text-muted">‹ Kembali · Beranda</Text>
      </Pressable>
      <View className="gap-2">
        <Text className="text-2xl font-bold text-ink">Lihat status permintaan</Text>
        <Text className="text-sm leading-6 text-muted">
          Masukkan nomor permintaan dan kode akses yang diberikan setelah pengajuan.
        </Text>
      </View>
      <Field label="Nomor permintaan" value={requestNumber} onChangeText={setRequestNumber} placeholder="Contoh: PR-021" autoCapitalize="characters" />
      <Field label="Kode akses" value={accessCode} onChangeText={setAccessCode} placeholder="Kode akses" secureTextEntry />
      <AppButton onPress={lookupStatus}>Periksa status</AppButton>
      <View className="rounded-xl bg-soft p-4">
        <Text className="text-sm leading-6 text-muted">
          Nomor WhatsApp dapat digunakan sebagai kontak pendukung jika diperlukan. Informasi utama dan tindak lanjut tetap melalui aplikasi.
        </Text>
      </View>
      <AppButton onPress={() => router.replace("/")} variant="secondary">Kembali ke beranda</AppButton>
    </Screen>
  );
}
