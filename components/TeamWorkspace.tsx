import { router } from "expo-router";
import { useState, type PropsWithChildren } from "react";
import { Modal, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { TeamPage } from "@/components/TeamPage";
import { supabase } from "@/src/lib/supabase";
import type { TeamRole } from "@/src/lib/team-role";

export function TeamWorkspaceCard({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="gap-2 rounded-2xl border border-line bg-surface p-5">
      <Text accessibilityRole="header" className="text-lg font-semibold text-ink">{title}</Text>
      <Text className="text-sm leading-6 text-muted">{children}</Text>
    </View>
  );
}

export function TeamWorkspace({ title, role, children }: PropsWithChildren<{ title: string; role: TeamRole }>) {
  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  function closeConfirmation() {
    if (signingOut) return;
    setConfirming(false);
    setLogoutError("");
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      const { error } = await supabase?.auth.signOut({ scope: "local" }) ?? { error: null };
      if (error) throw error;
      setConfirming(false);
      router.replace("/");
    } catch {
      setLogoutError("Belum bisa keluar. Coba lagi.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <TeamPage title={title} active="Beranda" requiredRole={role}>
      {(profile) => (
        <>
          <View className="flex-row items-center gap-3">
            <Text className="flex-1 text-base text-muted">Halo, {profile.display_name}</Text>
            <AppButton onPress={() => setConfirming(true)} variant="danger">Keluar</AppButton>
          </View>
          {children}
          <Modal transparent animationType="fade" visible={confirming} onRequestClose={closeConfirmation}>
            <View className="flex-1 items-center justify-center bg-scrim/50 px-6">
              <View accessibilityViewIsModal className="w-full max-w-sm gap-4 rounded-2xl bg-surface p-5">
                <Text accessibilityRole="header" className="text-lg font-bold text-ink">Keluar dari ruang kerja?</Text>
                <Text className="text-sm leading-5 text-muted">
                  Kamu perlu masuk kembali untuk membuka ruang kerja.
                </Text>
                {logoutError ? <Text accessibilityRole="alert" className="text-sm text-danger">{logoutError}</Text> : null}
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <AppButton variant="secondary" onPress={closeConfirmation} disabled={signingOut}>Batal</AppButton>
                  </View>
                  <View className="flex-1">
                    <AppButton variant="danger" onPress={signOut} disabled={signingOut}>
                      {signingOut ? "Keluar…" : "Keluar"}
                    </AppButton>
                  </View>
                </View>
              </View>
            </View>
          </Modal>
        </>
      )}
    </TeamPage>
  );
}
