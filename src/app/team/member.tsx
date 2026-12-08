import { router } from "expo-router";

import { AppButton } from "@/components/AppButton";
import { TeamWorkspace, TeamWorkspaceCard } from "@/components/TeamWorkspace";
import { TEAM_ROLES } from "@/src/lib/team-role";

export default function MemberWorkspaceScreen() {
  return (
    <TeamWorkspace title="Ruang kerja Anggota Tim" role="member">
      <TeamWorkspaceCard title="Tugas saya">
        Ruang untuk tugas desain, catatan pemeriksaan, dan revisi yang menjadi tanggung jawab Anda.
      </TeamWorkspaceCard>
      <AppButton variant="secondary" onPress={() => router.push("/team/requests")}>Lihat permintaan masuk</AppButton>
      <AppButton onPress={() => router.replace(TEAM_ROLES.member.schedule)}>Isi atau ubah jadwal kuliah</AppButton>
    </TeamWorkspace>
  );
}
