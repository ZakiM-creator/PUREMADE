import { TeamPage } from "@/components/TeamPage";
import { ScheduleWorkspace } from "@/components/ScheduleWorkspace";

export default function ScheduleScreen() {
  return <TeamPage title="Jadwal tim" active="Jadwal" requiredRole="admin"><ScheduleWorkspace isAdmin /></TeamPage>;
}
