export const TEAM_ROLES = {
  admin: { label: "Admin", home: "/team/admin", schedule: "/team/schedule" },
  member: { label: "Anggota Tim", home: "/team/member", schedule: "/team/class-schedule" },
} as const;

export type TeamRole = keyof typeof TEAM_ROLES;
