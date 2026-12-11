import colors from "@/src/lib/colors.json";
import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TeamBottomNav, type TeamTab } from "@/components/TeamBottomNav";
import { TeamHeader } from "@/components/TeamHeader";
import { useTeamSession, type TeamProfile } from "@/src/lib/useTeamSession";
import { TEAM_ROLES, type TeamRole } from "@/src/lib/team-role";

type TeamPageProps = {
  title: string;
  active: TeamTab;
  requiredRole?: TeamRole;
  children: ReactNode | ((profile: TeamProfile) => ReactNode);
};

export function TeamSessionLoading() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center gap-3 bg-canvas">
      <ActivityIndicator color={colors.brand} />
      <Text className="text-sm text-muted">Memeriksa akses ruang kerja...</Text>
    </SafeAreaView>
  );
}

export function TeamPage({ title, active, requiredRole, children }: TeamPageProps) {
  const { profile, loading } = useTeamSession();

  if (loading) return <TeamSessionLoading />;
  if (!profile) return <Redirect href="/team/login" />;
  if (requiredRole && profile.role !== requiredRole) {
    return <Redirect href={TEAM_ROLES[profile.role].home} />;
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["top", "bottom", "left", "right"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-6 pb-8 pt-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TeamHeader title={title} backTo={active === "Beranda" ? undefined : TEAM_ROLES[profile.role].home} />
        {typeof children === "function" ? children(profile) : children}
      </ScrollView>
      <TeamBottomNav active={active} role={profile.role} />
    </SafeAreaView>
  );
}
