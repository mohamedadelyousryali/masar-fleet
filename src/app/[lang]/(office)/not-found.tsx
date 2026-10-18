import { NotFoundState } from "@/components/molecules/not-found-state";
import { ROLE_HOME } from "@/lib/auth/role-home";
import { getCurrentUser } from "@/lib/session";

export default async function OfficeNotFound() {
  // "Back" goes to the user's own Home, which their role can always open.
  const user = await getCurrentUser();
  return <NotFoundState home={user ? ROLE_HOME[user.role] : "overview"} />;
}
