import type { Role } from "@/db/schema";

// After sign-in each role lands on the page where its work starts, not on a
// generic dashboard (persona flows P1–P6 in FigJam).
export const ROLE_HOME: Record<Role, string> = {
  ops_manager: "overview",
  dispatcher: "dispatch",
  maintenance: "maintenance",
  fuel_controller: "fuel",
  owner: "reports",
  admin: "settings",
};
