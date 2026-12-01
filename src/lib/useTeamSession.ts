import { useEffect, useState } from "react";

import { supabase } from "@/src/lib/supabase";
import type { TeamRole } from "@/src/lib/team-role";

export type TeamProfile = {
  display_name: string;
  role: TeamRole;
};

export function useTeamSession() {
  const [profile, setProfile] = useState<TeamProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let signedOut = false;

    async function loadProfile() {
      if (!supabase) return null;

      const { data: sessionData } = await supabase.auth.getSession();
      if (!active || !sessionData.session) return null;

      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, role")
        .eq("auth_user_id", sessionData.session.user.id)
        .eq("is_active", true)
        .single();

      if (error || (data?.role !== "admin" && data?.role !== "member")) return null;
      return { display_name: data.display_name, role: data.role } satisfies TeamProfile;
    }

    function finish(nextProfile: TeamProfile | null) {
      if (!active) return;
      setProfile(nextProfile);
      setLoading(false);
    }

    void loadProfile().then((nextProfile) => finish(signedOut ? null : nextProfile), () => finish(null));

    const subscription = supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        signedOut = true;
        finish(null);
      }
    }).data.subscription;

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  return { profile, loading };
}
