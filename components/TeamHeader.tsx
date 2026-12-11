import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";

export function TeamHeader({ title, backTo }: { title: string; backTo?: Href }) {
  return (
    <View className="gap-3">
      {backTo ? (
        <Pressable accessibilityRole="button" onPress={() => router.replace(backTo)}>
          <Text className="text-sm text-muted">‹ Kembali · Beranda ruang kerja</Text>
        </Pressable>
      ) : null}
      <Text accessibilityRole="header" className="text-2xl font-bold text-brand" pointerEvents="none">
        {title}
      </Text>
    </View>
  );
}
