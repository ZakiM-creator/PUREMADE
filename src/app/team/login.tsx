import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Screen } from "@/components/Screen";
import { signInWithUsername } from "@/src/lib/auth";
import { supabaseConfigured } from "@/src/lib/supabase";

export default function TeamLoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function signIn() {
    if (!username.trim() || !password) {
      return Alert.alert("Data belum lengkap", "Isi username dan password.");
    }
    if (!supabaseConfigured) {
      return Alert.alert(
        "Koneksi belum tersedia",
        "Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY pada file .env."
      );
    }
    setIsLoading(true);
    try {
      await signInWithUsername(username.trim(), password);
      router.replace("/team/workspace");
    } catch {
      Alert.alert("Login gagal", "Username atau password salah, atau layanan login belum disiapkan.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Screen className="gap-6">
      <Pressable onPress={() => router.back()}>
        <Text className="text-sm text-muted">‹ Kembali · Beranda</Text>
      </Pressable>
      <View className="gap-2">
        <Text className="text-2xl font-bold text-ink">Masuk tim</Text>
        <Text className="text-sm leading-6 text-muted">
          Halaman ini khusus anggota tim desain grafis dan staf magang.
        </Text>
      </View>
      <Field label="Username" value={username} onChangeText={setUsername} placeholder="Masukkan username" autoCapitalize="none" />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="Masukkan password" secureTextEntry />
      <AppButton onPress={signIn} disabled={isLoading}>
        {isLoading ? "Memeriksa akun..." : "Masuk"}
      </AppButton>
      <View className="rounded-xl bg-soft p-4">
        <Text className="text-sm leading-6 text-muted">
          Akun tim dibuat oleh admin. Pemohon desain tidak perlu login dan tidak dapat membuka ruang kerja internal.
        </Text>
      </View>
      <AppButton onPress={() => router.replace("/")} variant="secondary">Kembali ke beranda</AppButton>
    </Screen>
  );
}
