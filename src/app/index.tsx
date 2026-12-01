import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { BrandHeader } from "@/components/BrandHeader";
import { Screen } from "@/components/Screen";

function InfoCard({ title, body }: { title: string; body: string }) {
  return (
    <View className="gap-2 rounded-2xl border border-line bg-white p-5">
      <Text className="text-lg font-semibold text-ink">{title}</Text>
      <Text className="text-sm leading-6 text-muted">{body}</Text>
    </View>
  );
}

export default function HomeScreen() {
  return (
    <Screen className="gap-7">
      <BrandHeader />

      <View className="gap-3 pt-2">
        <Text className="text-3xl font-bold leading-10 text-ink">Selamat datang</Text>
        <Text className="text-base leading-7 text-muted">
          Kelola permintaan publikasi dan pekerjaan desain humas kampus dalam satu aplikasi.
        </Text>
      </View>

      <View className="gap-3">
        <InfoCard
          title="Untuk civitas akademika"
          body="Ajukan kebutuhan desain dan pantau kabarnya dengan nomor permintaan serta kode akses. Akun tidak diperlukan."
        />
        <InfoCard
          title="Untuk tim desain dan staf magang"
          body="Kelola permintaan, aset desain, jadwal, tugas, revisi, dan arsip melalui ruang kerja internal."
        />
      </View>

      <View className="gap-3 pt-1">
        <AppButton onPress={() => router.push("/request")}>Ajukan permintaan</AppButton>
        <AppButton onPress={() => router.push("/status")} variant="secondary">
          Lihat status permintaan
        </AppButton>
        <Pressable
          accessibilityRole="button"
          className="min-h-12 items-center justify-center rounded-xl px-4 py-3 active:opacity-60"
          onPress={() => router.push("/team/login")}
        >
          <Text className="text-base font-semibold text-ink">Masuk tim</Text>
        </Pressable>
      </View>

      <Text className="text-center text-xs leading-5 text-muted">
        PUREMADE membantu menyatukan kebutuhan publikasi dan kerja tim desain.
      </Text>
    </Screen>
  );
}
