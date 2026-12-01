import { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { TeamPage } from "@/components/TeamPage";

const categories = ["Semua aset", "Logo", "Foto", "Warna", "Font"];

export default function AssetsScreen() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua aset");

  return (
    <TeamPage title="Pustaka aset" active="Aset">
      <View className="gap-4">
        <TextInput
          accessibilityLabel="Cari aset"
          className="h-11 rounded-full border border-line bg-white px-4 text-sm text-ink"
          onChangeText={setQuery}
          placeholder="Cari logo, foto, warna, atau font"
          placeholderTextColor="#8A8E95"
          value={query}
        />
        <View className="flex-row flex-wrap gap-2">
          {categories.map((item) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: category === item }}
              className={`rounded-full border px-3 py-2 ${category === item ? "border-brand bg-brand" : "border-line bg-white"}`}
              key={item}
              onPress={() => setCategory(item)}
            >
              <Text className={`text-xs ${category === item ? "text-white" : "text-ink"}`}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <View className="gap-2 rounded-2xl border border-line bg-white p-5">
          <Text className="text-base font-semibold text-ink">Pustaka aset belum terhubung</Text>
          <Text className="text-sm leading-6 text-muted">
            Aset tim, pencarian, kategori, dan riwayat perubahannya akan ditampilkan di sini setelah tabel dan penyimpanan Supabase disiapkan.
          </Text>
        </View>
        <AppButton
          onPress={() => Alert.alert("Pustaka belum aktif", "Form tambah dan pengelolaan aset dibuat setelah Supabase Storage disiapkan.")}
        >
          Tambah aset
        </AppButton>
        <Text className="text-xs text-muted">Filter terpilih: {category}{query ? ` · Pencarian: ${query}` : ""}</Text>
      </View>
    </TeamPage>
  );
}
