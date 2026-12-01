import { useMemo, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

import { TeamPage } from "@/components/TeamPage";

const references = [
  { title: "Dasar tata letak", body: "Belajar hierarki informasi dan jarak antar elemen." },
  { title: "Ukuran konten Instagram", body: "Panduan ukuran konten yang dikelola dan diperbarui admin." },
  { title: "Arsip desain", body: "Temukan hasil desain yang sudah disetujui." },
  { title: "Tautan desain", body: "Akses tautan Canva, Drive, dan sumber kerja tim." },
];

export default function ReferencesScreen() {
  const [query, setQuery] = useState("");
  const visibleReferences = useMemo(
    () => references.filter((item) => `${item.title} ${item.body}`.toLowerCase().includes(query.toLowerCase())),
    [query]
  );

  return (
    <TeamPage title="Panduan dan referensi" active="Referensi">
      <View className="gap-4">
        <TextInput
          accessibilityLabel="Cari panduan atau referensi"
          className="h-11 rounded-full border border-line bg-white px-4 text-sm text-ink"
          onChangeText={setQuery}
          placeholder="Cari materi atau referensi"
          placeholderTextColor="#8A8E95"
          value={query}
        />
        {visibleReferences.length ? visibleReferences.map((item) => (
          <Pressable
            accessibilityRole="button"
            className="gap-2 rounded-2xl border border-line bg-white p-5 active:bg-canvas"
            key={item.title}
            onPress={() => Alert.alert(item.title, item.body)}
          >
            <Text className="text-lg font-semibold text-ink">{item.title}</Text>
            <Text className="text-sm leading-6 text-muted">{item.body}</Text>
          </Pressable>
        )) : (
          <View className="rounded-2xl border border-line bg-white p-5">
            <Text className="text-sm text-muted">Tidak ada panduan yang cocok dengan pencarian.</Text>
          </View>
        )}
      </View>
    </TeamPage>
  );
}
