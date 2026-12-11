import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Halaman tidak ditemukan" }} />
      <View className="flex-1 items-center justify-center gap-4 bg-canvas px-8">
        <Text className="text-xl font-bold text-ink">Halaman tidak ditemukan</Text>
        <Link className="text-base font-semibold text-brand underline" href="/">
          Kembali ke beranda
        </Link>
      </View>
    </>
  );
}
