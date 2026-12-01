import { router } from "expo-router";
import type { PropsWithChildren } from "react";
import { Alert, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { TeamPage } from "@/components/TeamPage";
import { supabase } from "@/src/lib/supabase";
import type { TeamRole } from "@/src/lib/team-role";

export function TeamWorkspaceCard({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="gap-2 rounded-2xl border border-line bg-white p-5">
      <Text accessibilityRole="header" className="text-lg font-semibold text-ink">{title}</Text>
      <Text className="text-sm leading-6 text-muted">{children}</Text>
    </View>
  );
}

export function TeamWorkspace({ title, role, children }: PropsWithChildren<{ title: string; role: TeamRole }>) {
  async function signOut() {
    const { error } = await supabase?.auth.signOut({ scope: "local" }) ?? { error: null };
    if (error) return Alert.alert("Belum keluar", "Coba lagi.");
    router.replace("/");
  }

  return (
    <TeamPage title={title} active="Beranda" requiredRole={role}>
      {(profile) => (
        <>
          <Text className="text-base text-muted">Halo, {profile.display_name}</Text>
          {children}
          <View className="gap-2">
            <AppButton onPress={signOut} variant="secondary">Keluar</AppButton>
            <AppButton onPress={() => router.replace("/")} variant="plain">Kembali ke beranda</AppButton>
          </View>
        </>
      )}
    </TeamPage>
  );
}
