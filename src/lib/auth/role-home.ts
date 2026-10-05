import type { Role } from "@/db/schema";

// After sign-in each role lands on the page it works from
// (docs/ux/sign-in-and-roles.md): people who watch go to a dashboard, people
// who do go to their queue. Finance goes to Reports. Drivers use the mobile app.
export const ROLE_HOME: Record<Role, string> = {
  admin: "overview",
  ops_manager: "overview",
  dispatcher: "shipments",
  maintenance: "maintenance",
  finance: "reports",
};

// The proxy copies the requested path into this request header, so a layout
// that sends a signed-out visitor to sign in can bring them back afterwards.
export const PATH_HEADER = "x-masar-path";

// Where to go after sign-in: the deep link the user asked for (only a path
// inside the office app, never another site), otherwise the role's home.
export function afterSignIn(locale: string, role: Role, next?: string | null) {
  if (next && /^\/(ar|en)\/[^/\\]/.test(next) && !/^\/(ar|en)\/(login|driver)([/?#]|$)/.test(next)) return next;
  return `/${locale}/${ROLE_HOME[role]}`;
}
