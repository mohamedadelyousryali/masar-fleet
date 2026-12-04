import { TriangleAlert, CircleCheck } from "lucide-react";
import { inputFieldClass } from "@/components/atoms/input";
import { cn } from "@/lib/utils";

// The one form field (docs/design-system/03-components/molecules/field.md).
// A label over its control, then a hint or the error. The whole field is the
// <label>, so a click on the label focuses the control. Every form in the app
// (sign-in, settings, users, work orders) builds its fields from this.

export function Field({
  label,
  action,
  hint,
  error,
  children,
}: {
  /** What to type, from the dictionary. */
  label: React.ReactNode;
  /** A link at the end of the label row ("Forgot password?"). */
  action?: React.ReactNode;
  /** One line under the control: the format, a limit. Hidden while there is an error. */
  hint?: string;
  /** What is wrong, read at once by screen readers. */
  error?: string | null;
  /** The control: Input, Textarea, SelectMenu… */
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-body">
      <span className={action ? "flex items-center justify-between font-medium" : "font-medium"}>
        {label}
        {action}
      </span>
      {children}
      {error ? (
        <span role="alert" className="text-caption text-danger">
          {error}
        </span>
      ) : (
        hint && <span className="text-caption text-tertiary">{hint}</span>
      )}
    </label>
  );
}

/** A group of controls under one label (chips, radios, a set of buttons): a fieldset with its legend. */
export function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-body-strong">{label}</legend>
      {children}
    </fieldset>
  );
}

// The field look for elements that aren't a text input (a textarea, a picker
// button), at the md size. Text inputs use the Input atom.
export const inputClass = cn(inputFieldClass, "h-(--control-height) rounded-(--control-border-radius) px-(--control-padding-x) text-body");

// One line under a form: saved (green) or what went wrong (red).
export function FormStatus({ ok, error }: { ok?: string | null; error?: string | null }) {
  if (error)
    return (
      <p role="alert" className="flex items-center gap-1.5 text-body text-danger">
        <TriangleAlert className="icon-size-md shrink-0" />
        {error}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="flex items-center gap-1.5 text-body text-success">
        <CircleCheck className="icon-size-md shrink-0" />
        {ok}
      </p>
    );
  return null;
}
