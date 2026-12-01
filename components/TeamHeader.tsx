import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

export function TeamHeader({ title }: { title: string }) {
  return (
    <View className="gap-3">
      <Pressable accessibilityRole="button" onPress={() => router.replace("/team/workspace")}>
        <Text className="text-sm text-muted">‹ Kembali · Tim</Text>
      </Pressable>
      <Text accessibilityRole="header" className="text-2xl font-bold text-ink" pointerEvents="none">
        {title}
      </Text>
    </View>
  );
}
