import { router } from "expo-router";

import { AppButton } from "@/components/AppButton";
import { TeamWorkspace, TeamWorkspaceCard } from "@/components/TeamWorkspace";
import { TEAM_ROLES } from "@/src/lib/team-role";

export default function AdminWorkspaceScreen() {
  return (
    <TeamWorkspace title="Ruang kerja Admin" role="admin">
      <TeamWorkspaceCard title="Permintaan desain">
        Tinjau permintaan publikasi yang masuk dan kebutuhan pemohon.
      </TeamWorkspaceCard>
      <AppButton variant="secondary" onPress={() => router.push("/team/requests")}>Lihat permintaan masuk</AppButton>
      <TeamWorkspaceCard title="Tugas tim">
        Tinjau hasil desain, catatan pemeriksaan, dan revisi tim.
      </TeamWorkspaceCard>
      <AppButton onPress={() => router.replace(TEAM_ROLES.admin.schedule)}>Buka jadwal tim</AppButton>
    </TeamWorkspace>
  );
}
