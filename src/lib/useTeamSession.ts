import { router } from "expo-router";
import { useEffect, useState } from "react";

import { supabase } from "@/src/lib/supabase";

export type TeamProfile = {
  display_name: string;
  role: "admin" | "member";
};

export function useTeamSession() {
  const [profile, setProfile] = useState<TeamProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!supabase) {
        router.replace("/team/login");
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        router.replace("/team/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, role")
        .eq("auth_user_id", sessionData.session.user.id)
        .eq("is_active", true)
        .single();

      if (!active) return;
      if (error || !data || !["admin", "member"].includes(data.role)) {
        await supabase.auth.signOut();
        router.replace("/team/login");
        return;
      }

      setProfile(data as TeamProfile);
      setLoading(false);
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  return { profile, loading };
}
