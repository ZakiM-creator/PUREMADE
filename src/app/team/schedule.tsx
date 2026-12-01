import { router } from "expo-router";
import { Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { TeamPage } from "@/components/TeamPage";

function ScheduleCard({ title, body }: { title: string; body: string }) {
  return (
    <View className="gap-2 rounded-2xl border border-line bg-white p-5">
      <Text className="text-lg font-semibold text-ink">{title}</Text>
      <Text className="text-sm leading-6 text-muted">{body}</Text>
    </View>
  );
}

export default function ScheduleScreen() {
  return (
    <TeamPage title="Jadwal tim" active="Jadwal">
      <View className="gap-4">
        <Text className="text-sm text-muted">Minggu aktif · Jadwal piket dan kuliah</Text>
        <ScheduleCard title="Jadwal piket" body="Jadwal piket tim akan tampil setelah admin menyusunnya." />
        <ScheduleCard title="Jadwal kuliah anggota" body="Catatan hari dan jam kuliah tiap anggota akan muncul di bagian ini." />
        <ScheduleCard title="Ketersediaan tim" body="Anggota yang belum mengisi jadwal akan ditandai agar admin dapat menindaklanjutinya." />
        <Text className="text-sm leading-6 text-muted">
          Jadwal kuliah yang belum lengkap tidak dianggap sebagai waktu bebas.
        </Text>
        <AppButton onPress={() => router.push("/team/class-schedule")}>
          Isi atau ubah jadwal kuliah
        </AppButton>
      </View>
    </TeamPage>
  );
}
