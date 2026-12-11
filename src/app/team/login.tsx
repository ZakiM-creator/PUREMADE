import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Platform, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Screen } from "@/components/Screen";
import { signInWithUsername } from "@/src/lib/auth";
import { supabaseConfigured } from "@/src/lib/supabase";
import { TEAM_ROLES, type TeamRole } from "@/src/lib/team-role";

export default function TeamLoginScreen() {
  const [role, setRole] = useState<TeamRole | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const credentialsEdited = useRef(false);

  useEffect(() => {
    if (!__DEV__ || !role) return;
    if (Platform.OS !== "web" && Platform.OS !== "android") return;
    if (Platform.OS === "web" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) return;

    const path = `/__puremade-demo-${role}`;
    // ADB reverse maps this Android loopback port to the laptop's Metro server.
    const url = Platform.OS === "android" ? `http://127.0.0.1:8081${path}` : path;
    const headers = Platform.OS === "android" ? { "X-Puremade-Demo-Client": "android" } : undefined;

    const controller = new AbortController();
    void fetch(url, { headers, signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((demo) => {
        if (controller.signal.aborted || credentialsEdited.current ||
          typeof demo?.username !== "string" || typeof demo?.password !== "string") return;
        setUsername(demo.username);
        setPassword(demo.password);
      })
      .catch(() => {
        // The normal login form remains available without local demo settings.
      });
    return () => controller.abort();
  }, [role]);

  function chooseRole(nextRole: TeamRole | null) {
    setRole(nextRole);
    credentialsEdited.current = false;
    setUsername("");
    setPassword("");
    setError("");
  }

  async function signIn() {
    if (!role || isLoading) return;
    if (!username.trim() || !password) {
      setError("Isi username dan password.");
      return;
    }
    if (!supabaseConfigured) {
      setError("Koneksi login belum tersedia.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const result = await signInWithUsername(username.trim(), password, role);
      if (result === "role-mismatch") {
        setPassword("");
        setError(`Akun ini tidak dapat masuk sebagai ${TEAM_ROLES[role].label}. Pilih jalur masuk sesuai peran akun Anda.`);
        return;
      }
      router.replace(TEAM_ROLES[role].home);
    } catch {
      setError("Login gagal. Periksa username, password, dan koneksi Anda.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Screen className="gap-6">
      <View className="gap-2">
        <Text accessibilityRole="header" className="text-2xl font-bold text-ink">
          {role ? `Masuk sebagai ${TEAM_ROLES[role].label}` : "Masuk ruang kerja"}
        </Text>
        <Text className="text-sm leading-6 text-muted">
          {role ? "Gunakan username dan password akun Anda." : "Pilih jalur masuk sesuai peran akun Anda."}
        </Text>
      </View>
      {role ? (
        <>
          <Field label="Username" value={username} onChangeText={(value) => {
            credentialsEdited.current = true;
            setUsername(value);
          }} placeholder="Masukkan username" autoCapitalize="none" />
          <Field label="Password" value={password} onChangeText={(value) => {
            credentialsEdited.current = true;
            setPassword(value);
          }} placeholder="Masukkan password" secureTextEntry />
          {error ? <Text accessibilityRole="alert" className="text-sm leading-6 text-danger">{error}</Text> : null}
          <AppButton onPress={signIn} disabled={isLoading}>
            {isLoading ? "Memeriksa akun..." : "Masuk"}
          </AppButton>
          <AppButton onPress={() => chooseRole(null)} variant="secondary" disabled={isLoading}>Pilih peran lain</AppButton>
        </>
      ) : (
        <>
          <View className="gap-3">
            <AppButton onPress={() => chooseRole("admin")}>Masuk sebagai Admin</AppButton>
            <AppButton onPress={() => chooseRole("member")} variant="secondary">Masuk sebagai Anggota Tim</AppButton>
          </View>
          <AppButton onPress={() => router.replace("/")} variant="plain">Kembali ke beranda</AppButton>
        </>
      )}
    </Screen>
  );
}
