import { Redirect } from "expo-router";

import { TeamSessionLoading } from "@/components/TeamPage";
import { TEAM_ROLES } from "@/src/lib/team-role";
import { useTeamSession } from "@/src/lib/useTeamSession";

export default function TeamWorkspaceScreen() {
  const { profile, loading } = useTeamSession();

  if (loading) return <TeamSessionLoading />;
  return <Redirect href={profile ? TEAM_ROLES[profile.role].home : "/team/login"} />;
}
