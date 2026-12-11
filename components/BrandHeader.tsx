import { Text, View } from "react-native";

export function BrandHeader() {
  return (
    <View className="gap-1">
      <Text className="text-xs font-semibold uppercase tracking-[2px] text-muted">
        Public Relations Management Design
      </Text>
      <Text className="text-2xl font-bold tracking-tight text-brand">PUREMADE</Text>
    </View>
  );
}
