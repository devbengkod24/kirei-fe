import { SuspendedUserAvatar } from "@/shared/layout/CurrentUserAvatar";
import { RoleShell } from "@/shared/layout/RoleShell";
import { ADMIN_GEDUNG_NAV } from "./nav";

export function AdminGedungShell({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell nav={ADMIN_GEDUNG_NAV} headerEnd={<SuspendedUserAvatar roles={["admin_fakultas"]} />}>
      {children}
    </RoleShell>
  );
}
