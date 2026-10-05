"use client";

import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { setUserActiveAction } from "@/server/planning-actions";

// Settings → Users: deactivate (or reactivate) an account. The server checks
// that the caller is an admin and isn't switching off their own account.
export function UserActiveToggle({ userId, active, labels }: { userId: string; active: boolean; labels: { activate: string; deactivate: string } }) {
  const { pending, run } = useAction();
  return (
    <Button
      size="sm"
      variant={active ? "ghost" : "outline"}
      disabled={pending}
      onClick={() => run(() => setUserActiveAction(userId, !active), { success: "saved" })}
    >
      {active ? labels.deactivate : labels.activate}
    </Button>
  );
}
