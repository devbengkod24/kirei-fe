import { Suspense } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { requireRole } from "@/lib/auth/requireRole";
import type { UserRole } from "@/types/user";

/** Space held for the header avatar while the user loads. */
export function CurrentUserAvatarPlaceholder() {
  return <span aria-hidden="true" className="size-12 rounded-full bg-primary-soft" />;
}

export interface GuardedUserAvatarProps {
  roles: UserRole[];
}

/** Async header avatar that also verifies the caller's allowed role. */
export async function GuardedUserAvatar({ roles }: GuardedUserAvatarProps) {
  const user = await requireRole(roles);
  return <Avatar src={user.avatarUrl} name={user.name} size={48} />;
}

/** Suspended wrapper pairing GuardedUserAvatar with CurrentUserAvatarPlaceholder. */
export function SuspendedUserAvatar({ roles }: GuardedUserAvatarProps) {
  return (
    <Suspense fallback={<CurrentUserAvatarPlaceholder />}>
      <GuardedUserAvatar roles={roles} />
    </Suspense>
  );
}
