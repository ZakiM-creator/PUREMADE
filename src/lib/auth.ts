import { supabase } from "@/src/lib/supabase";
import type { TeamRole } from "@/src/lib/team-role";

export async function signInWithUsername(username: string, password: string, expectedRole: TeamRole) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");

  const { data, error } = await supabase.functions.invoke("sign-in-with-username", {
    body: { username, password },
  });
  if (error || !data?.session?.access_token || !data?.session?.refresh_token) {
    throw new Error("Login gagal.");
  }

  if (data.profile?.role !== expectedRole) {
    return "role-mismatch";
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (sessionError) throw sessionError;
  return "signed-in";
}
