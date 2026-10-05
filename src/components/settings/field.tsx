import { AlertTriangle, CheckCircle2 } from "lucide-react";

// Small building blocks shared by the Settings and Users forms.

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="text-xs text-status-danger">
          {error}
        </span>
      ) : (
        hint && <span className="text-xs text-muted-foreground">{hint}</span>
      )}
    </label>
  );
}

export const inputClass =
  "h-9 rounded-lg border bg-background px-3 text-sm disabled:opacity-60 aria-invalid:border-status-danger aria-invalid:ring-2 aria-invalid:ring-status-danger/20";

// One line under a form: saved (green) or what went wrong (red).
export function FormStatus({ ok, error }: { ok?: string | null; error?: string | null }) {
  if (error)
    return (
      <p role="alert" className="flex items-center gap-1.5 text-sm text-status-danger">
        <AlertTriangle className="size-4 shrink-0" />
        {error}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="flex items-center gap-1.5 text-sm text-status-ok">
        <CheckCircle2 className="size-4 shrink-0" />
        {ok}
      </p>
    );
  return null;
}
