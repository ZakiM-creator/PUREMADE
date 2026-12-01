import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

export const TEAM_TABS = [
  { label: "Beranda", route: "/team/workspace" },
  { label: "Aset", route: "/team/assets" },
  { label: "Jadwal", route: "/team/schedule" },
  { label: "Referensi", route: "/team/references" },
] as const;

export type TeamTab = (typeof TEAM_TABS)[number]["label"];

export function TeamBottomNav({ active }: { active: TeamTab }) {
  return (
    <View className="flex-row border-t border-line bg-white px-2 py-2">
      {TEAM_TABS.map((item) => {
        const selected = active === item.label;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={`min-h-11 flex-1 items-center justify-center rounded-lg px-1 ${selected ? "bg-soft" : "active:bg-canvas"}`}
            key={item.label}
            onPress={() => router.replace(item.route)}
          >
            <Text className={`text-xs font-medium ${selected ? "text-ink" : "text-muted"}`}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
