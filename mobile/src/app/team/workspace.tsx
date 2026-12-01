import { router } from "expo-router";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton } from "@/components/AppButton";
import { Screen } from "@/components/Screen";
import { TeamBottomNav } from "@/components/TeamBottomNav";
import { supabase } from "@/src/lib/supabase";
import { useTeamSession } from "@/src/lib/useTeamSession";

const MODULES = [
  { title: "Permintaan desain", body: "Periksa permintaan baru dan tindak lanjuti kebutuhan pemohon." },
  { title: "Tugas tim", body: "Lihat tugas, hasil desain, catatan pemeriksaan, dan revisi." },
];

export default function TeamWorkspaceScreen() {
  const { profile, loading } = useTeamSession();

  async function signOut() {
    const { error } = await supabase?.auth.signOut() ?? { error: null };
    if (error) return Alert.alert("Belum keluar", "Coba lagi.");
    router.replace("/");
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={["top", "bottom", "left", "right"]}>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator color="#252525" />
          <Text className="text-sm text-muted">Memeriksa akses ruang kerja...</Text>
        </View>
        <TeamBottomNav active="Beranda" />
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <Screen className="gap-6">
        <View className="gap-2 pt-2">
          <Text className="text-sm font-semibold uppercase tracking-widest text-muted">Ruang kerja tim</Text>
          <Text className="text-2xl font-bold text-ink">Halo, {profile?.display_name}</Text>
          <Text className="text-sm text-muted">Peran: {profile?.role === "admin" ? "Staf magang (admin)" : "Anggota tim desain"}</Text>
        </View>
        {MODULES.map((item) => (
          <View className="gap-2 rounded-2xl border border-line bg-white p-5" key={item.title}>
            <Text className="text-lg font-semibold text-ink">{item.title}</Text>
            <Text className="text-sm leading-6 text-muted">{item.body}</Text>
          </View>
        ))}
        <View className="rounded-2xl bg-soft p-4">
          <Text className="text-sm leading-6 text-muted">
            Gunakan menu bawah untuk membuka pustaka aset, jadwal, dan panduan tim.
          </Text>
        </View>
        <AppButton onPress={signOut} variant="secondary">Keluar</AppButton>
        <AppButton onPress={() => router.replace("/")} variant="plain">Kembali ke beranda</AppButton>
      </Screen>
      <TeamBottomNav active="Beranda" />
    </View>
  );
}
