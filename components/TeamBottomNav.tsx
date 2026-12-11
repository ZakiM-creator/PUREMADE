import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { TEAM_ROLES, type TeamRole } from "@/src/lib/team-role";

export type TeamTab = "Beranda" | "Aset" | "Jadwal" | "Referensi";

export function TeamBottomNav({ active, role }: { active: TeamTab; role: TeamRole }) {
  const tabs = [
    { label: "Beranda", route: TEAM_ROLES[role].home },
    { label: "Aset", route: "/team/assets" },
    { label: "Jadwal", route: TEAM_ROLES[role].schedule },
    { label: "Referensi", route: "/team/references" },
  ] as const;

  return (
    <View className="flex-row border-t border-line bg-surface px-2 py-2">
      {tabs.map((item) => {
        const selected = active === item.label;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={`min-h-11 flex-1 items-center justify-center rounded-lg px-1 ${selected ? "bg-brand-soft" : "active:bg-canvas"}`}
            key={item.label}
            onPress={() => {
              if (!selected) router.replace(item.route);
            }}
          >
            <Text className={`text-xs ${selected ? "font-bold text-brand" : "font-medium text-muted"}`}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
