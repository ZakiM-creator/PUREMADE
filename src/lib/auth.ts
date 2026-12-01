import { supabase } from "@/src/lib/supabase";

export async function signInWithUsername(username: string, password: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");

  const { data, error } = await supabase.functions.invoke("sign-in-with-username", {
    body: { username, password },
  });
  if (error || !data?.session?.access_token || !data?.session?.refresh_token) {
    throw new Error("Login gagal.");
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (sessionError) throw sessionError;
  return data.profile as { display_name: string; role: "admin" | "member" };
}
