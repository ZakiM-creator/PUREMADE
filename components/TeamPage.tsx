import type { PropsWithChildren, ReactNode } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TeamBottomNav, type TeamTab } from "@/components/TeamBottomNav";
import { TeamHeader } from "@/components/TeamHeader";
import { useTeamSession, type TeamProfile } from "@/src/lib/useTeamSession";

type TeamPageProps = PropsWithChildren<{
  title: string;
  active: TeamTab;
  children: ReactNode | ((profile: TeamProfile) => ReactNode);
}>;

export function TeamPage({ title, active, children }: TeamPageProps) {
  const { profile, loading } = useTeamSession();

  if (loading || !profile) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={["top", "bottom", "left", "right"]}>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator color="#252525" />
          <Text className="text-sm text-muted">Memeriksa akses ruang kerja...</Text>
        </View>
        <TeamBottomNav active={active} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["top", "bottom", "left", "right"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-6 pb-8 pt-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TeamHeader title={title} />
        {typeof children === "function" ? children(profile) : children}
      </ScrollView>
      <TeamBottomNav active={active} />
    </SafeAreaView>
  );
}
