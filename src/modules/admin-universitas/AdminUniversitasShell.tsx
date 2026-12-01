import { SuspendedUserAvatar } from "@/shared/layout/CurrentUserAvatar";
import { RoleShell } from "@/shared/layout/RoleShell";
import { ADMIN_UNIVERSITAS_NAV } from "./nav";

export function AdminUniversitasShell({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell nav={ADMIN_UNIVERSITAS_NAV} headerEnd={<SuspendedUserAvatar roles={["admin_universitas"]} />}>
      {children}
    </RoleShell>
  );
}
