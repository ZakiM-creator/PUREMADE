import { TeamPage } from "@/components/TeamPage";
import { ScheduleWorkspace } from "@/components/ScheduleWorkspace";

export default function ClassScheduleScreen() {
  return <TeamPage title="Jadwal tim" active="Jadwal" requiredRole="member"><ScheduleWorkspace isAdmin={false} /></TeamPage>;
}
